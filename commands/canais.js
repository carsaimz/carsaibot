/**
 * commands/canais.js - Gestão de Canais (newsletter) do bot (apenas dono)
 *
 * O bot NÃO lê todos os canais — apenas os registados aqui (os seus).
 *
 *   !canais                      -> lista os canais registados
 *   !canais add aqui             -> regista o canal atual (de dentro dele)
 *   !canais add <jid>            -> regista por JID (ex: 1234@newsletter)
 *   !canais add <link>           -> regista pelo link (resolve o convite!)
 *        ex: !canais add https://whatsapp.com/channel/0029VaXXX
 *   !canais add  (respondendo a  -> regista o canal da postagem
 *    uma postagem encaminhada)     encaminhada do canal
 *   !canais del <jid>            -> remove um canal da lista
 *   !canais del aqui             -> remove o canal atual
 *
 * 💡 Alternativas para descobrir o JID: !id ou !canalid <link>
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');
const channels = require('../lib/channels');

/** Extrai código de convite de um link de canal (ou aceita código cru). */
function extrairCodigo(input) {
    const texto = String(input || '').trim();
    const match = texto.match(/(?:whatsapp\.com|wa\.me)\/channel\/([A-Za-z0-9_-]+)/);
    return match ? match[1] : texto.replace(/[^A-Za-z0-9_-]/g, '');
}

/** JID de canal presente numa mensagem citada/encaminhada (proto correto). */
function jidDoCanalCitado(msg) {
    const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
    const info = ctx.forwardedNewsletterMessageInfo || ctx.forwardingNewsletterMessage || null;
    const jid = info?.newsletterJid || ctx.newsletterJid
        || (String(ctx.remoteJid || '').endsWith('@newsletter') ? ctx.remoteJid : '')
        || '';
    return { jid, nome: info?.newsletterName || '' };
}

/** Resolve link/código de convite para JID usando newsletterMetadata. */
async function resolverLink(sock, input) {
    const invite = extrairCodigo(input);
    if (!invite || invite.length < 10) throw new Error('link/código de convite inválido (esperava algo como https://whatsapp.com/channel/0029VaXXX)');
    if (typeof sock.newsletterMetadata !== 'function') {
        throw new Error('este Baileys não suporta resolver convites — atualize para @whiskeysockets/baileys@latest');
    }
    const info = await sock.newsletterMetadata('invite', invite);
    const id = info?.id || info?.jid || info?.result?.id;
    if (!id) throw new Error('o WhatsApp não devolveu o ID deste convite (confirme se o link é de CANAL, não de grupo)');
    return { id: String(id), nome: info?.name?.text || info?.name || '', invite };
}

module.exports = {
    nome: "canais",
    descricao: "Lista/gerencia os canais (newsletter) do dono (apenas dono)",
    categoria: "dono",
    aliases: ["addcanal", "delcanal", "listacanais"],
    exemplo: "!canais add aqui",
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;
        const { sender, altSender } = owners.getSenderIdentifiers(msg);

        // Dono normal (número) ou mensagem enviada pela própria conta do bot
        // (fromMe — ex: dono ligado ao número do bot) conta como dono.
        const ehDono = msg.key.fromMe || owners.isOwner(sender, altSender);

        if (!ehDono) {
            // Post anónimo dentro de um canal NÃO registado: só permite o
            // bootstrap "!canais add aqui" para registar o próprio canal
            // (no canal o WhatsApp não identifica o autor da postagem).
            const ehBootstrapAnonimo = from.endsWith('@newsletter')
                && !channels.isRegistered(from)
                && ['add', 'adicionar'].includes((commandArgs[0] || '').toLowerCase())
                && (commandArgs[1] || '').toLowerCase() === 'aqui';
            if (!ehBootstrapAnonimo) {
                return sock.sendMessage(from, { text: `❌ Comando restrito ao dono do bot.${footer()}` }, { quoted: msg });
            }
        }

        const acao = (commandArgs[0] || '').toLowerCase();
        const alvo = commandArgs.slice(1).join(' ').trim();
        const canais = channels.lerCanais();

        // !canais (ou !listacanais): mostra a lista
        if (!acao || acao === 'lista' || acao === 'listar') {
            let texto = `📢 *Canais registados no bot (só estes são lidos)*\n\n`;
            if (canais.length === 0) {
                texto += `Nenhum canal registado ainda.\n\n`;
            } else {
                canais.forEach((c, i) => { texto += `${i + 1}. \`${c}\`\n`; });
                texto += `\n`;
            }
            texto += `*Como adicionar:*\n`;
            texto += `1. De DENTRO do canal: *!canais add aqui*\n`;
            texto += `2. Por LINK: *!canais add https://whatsapp.com/channel/0029VaXXX*\n`;
            texto += `3. Encaminhe uma postagem do canal e RESPONDA com *!canais add*\n`;
            texto += `4. Por JID: *!canais add 1234@newsletter*\n`;
            texto += `5. Descobrir JID: *!canalid <link>* ou *!id*\n\n`;
            texto += `*Publicar:* !postcanal <texto>\n`;
            texto += `*Remover:* !canais del <JID> (ou !canais del aqui)${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        if (acao === 'add' || acao === 'adicionar') {
            // 1) RESPONDER a uma postagem encaminhada do canal (sem texto extra)
            if (!alvo) {
                const citado = jidDoCanalCitado(msg);
                if (citado.jid) {
                    const r = channels.addCanal(citado.jid);
                    if (!r.ok) {
                        return sock.sendMessage(from, { text: `⚠️ ${r.motivo} (${citado.jid}).${footer()}` }, { quoted: msg });
                    }
                    return sock.sendMessage(from, {
                        text: `✅ *Canal registado (pela postagem encaminhada)!*\n\n📢 ${citado.nome ? `*${citado.nome}*\n` : ''}🆔 \`${citado.jid}\`\n\nTotal: ${r.canais.length} canal(is). O bot agora atua neste canal e pode publicar nele com *!postcanal <texto>*.${footer()}`
                    }, { quoted: msg });
                }
                return sock.sendMessage(from, {
                    text: `❌ Falta o canal. *Formas de usar:*\n\n• !canais add aqui (de dentro do canal)\n• !canais add <link do canal>\n• !canais add <jid@newsletter>\n• RESPONDA a uma postagem encaminhada do canal com *!canais add*${footer()}`
                }, { quoted: msg });
            }

            // 2) LINK do canal (resolve convite -> JID)
            if (/channel\//.test(alvo) || (!alvo.includes('@newsletter') && !alvo.toLowerCase().includes('aqui'))) {
                try {
                    await sock.sendMessage(from, { text: `⏳ Resolvendo o convite do canal...${footer()}` }, { quoted: msg });
                    const r2 = await resolverLink(sock, alvo);
                    const r = channels.addCanal(r2.id);
                    if (!r.ok) {
                        return sock.sendMessage(from, { text: `⚠️ ${r.motivo} (${r2.id}).${footer()}` }, { quoted: msg });
                    }
                    return sock.sendMessage(from, {
                        text: `✅ *Canal registado (via link)!*\n\n📢 ${r2.nome ? `*${r2.nome}*\n` : ''}🆔 \`${r2.id}\`\n🔗 invite: ${r2.invite}\n\nTotal: ${r.canais.length} canal(is). O bot agora atua neste canal e pode publicar nele com *!postcanal <texto>*.${footer()}`
                    }, { quoted: msg });
                } catch (e) {
                    return sock.sendMessage(from, {
                        text: `❌ Não consegui resolver esse link: ${e.message}\n\n*Alternativas:* !id (responder a postagem encaminhada) ou !canais add aqui (de dentro do canal)${footer()}`
                    }, { quoted: msg });
                }
            }

            // 3) "aqui" = o próprio chat atual (só faz sentido em canais)
            if (alvo.toLowerCase() === 'aqui') {
                if (!from.endsWith('@newsletter')) {
                    return sock.sendMessage(from, {
                        text: `❌ "!canais add aqui" deve ser usado DENTRO do canal que quer registar (em chats normais não existe canal "aqui").\n\n*Alternativas:* !canais add <link> ou encaminhe uma postagem do canal e responda com *!canais add*${footer()}`
                    }, { quoted: msg });
                }
                const r = channels.addCanal(from);
                if (!r.ok) {
                    return sock.sendMessage(from, { text: `⚠️ ${r.motivo}.${footer()}` }, { quoted: msg });
                }
                return sock.sendMessage(from, {
                    text: `✅ *Canal registado com sucesso!*\n\n📢 \`${from}\`\n\nTotal: ${r.canais.length} canal(is). O bot agora atua neste canal e pode publicar nele com *!postcanal <texto>*.${footer()}`
                }, { quoted: msg });
            }

            // 4) JID directo
            const r = channels.addCanal(alvo);
            if (!r.ok) {
                const dica = r.motivo.includes('@newsletter')
                    ? `\n\n💡 Aceita também LINK: !canais add https://whatsapp.com/channel/0029VaXXX`
                    : '';
                return sock.sendMessage(from, { text: `⚠️ ${r.motivo}.${dica}${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, {
                text: `✅ *Canal registado com sucesso!*\n\n📢 \`${alvo}\`\n\nTotal: ${r.canais.length} canal(is). O bot agora atua neste canal e pode publicar nele com *!postcanal <texto>*.${footer()}`
            }, { quoted: msg });
        }

        if (acao === 'del' || acao === 'remover' || acao === 'delete') {
            let jid = alvo;
            if (!jid) {
                // responder a postagem encaminhada também funciona no del
                const citado = jidDoCanalCitado(msg);
                if (citado.jid) jid = citado.jid;
            }
            if (!jid) {
                return sock.sendMessage(from, { text: `❌ Indique o JID, LINK ou "aqui". *Exemplo:* !canais del aqui${footer()}` }, { quoted: msg });
            }
            if (jid.toLowerCase() === 'aqui') jid = from;
            else if (/channel\//.test(jid)) {
                try { jid = (await resolverLink(sock, jid)).id; } catch (e) {
                    return sock.sendMessage(from, { text: `❌ ${e.message}${footer()}` }, { quoted: msg });
                }
            }
            const r = channels.removeCanal(jid);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `⚠️ ${r.motivo}. Use *!canais* para ver os registados.${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, { text: `✅ Canal removido: \`${jid}\`\n\nO bot deixou de ler/actuar nele.${footer()}` }, { quoted: msg });
        }

        return sock.sendMessage(from, {
            text: `❌ Ação inválida. *Uso:*\n\n• !canais (lista)\n• !canais add aqui\n• !canais add <link>\n• !canais add <jid@newsletter>\n• !canais del <jid> (ou "aqui")${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
