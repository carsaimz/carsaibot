/**
 * commands/canalid.js - Extrai o ID (JID) de um canal a partir do link
 *
 * Aceita:
 *   • !canalid https://whatsapp.com/channel/0029VaXXXXXXXXXX
 *   • !canalid 0029VaXXXXXXXXXX            (só o código do convite)
 *
 * Resolve o código de convite para o JID @newsletter usando
 * sock.newsletterMetadata('invite', code) do Baileys 7.2.3 — o mesmo
 * método que o WhatsApp Web usa ("Fetch newsletter metadata by invite").
 *
 * Depois basta: !canais add <JID>   (ou !canais add <link> — aceita link!)
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');

/** Extrai o código de convite de um link do canal (ou aceita o código cru). */
function extrairCodigo(input) {
    const texto = String(input || '').trim();
    const match = texto.match(/(?:whatsapp\.com|wa\.me)\/channel\/([A-Za-z0-9_-]+)/);
    return match ? match[1] : texto.replace(/[^A-Za-z0-9_-]/g, '');
}

/** Resolve o código de convite para { id, nome } — compatível com Baileys 7.x. */
async function resolverPorConvite(sock, invite) {
    // Baileys 7.2.3+: newsletterMetadata('invite', code)
    if (typeof sock.newsletterMetadata === 'function') {
        let info = null;
        try {
            info = await sock.newsletterMetadata('invite', invite);
        } catch (e1) {
            // algumas versões usam minúsculas ou assinatura diferente
            try { info = await sock.newsletterMetadata('INVITE', invite); } catch (_) { /* ignora */ }
            if (!info) throw e1;
        }
        if (info) {
            const id = info.id || info.jid || info.newsletter_id || info.result?.id;
            if (id) return { id: String(id), nome: info.name?.text || info.name || info.thread?.name?.text || '' };
        }
        throw new Error('A API do WhatsApp devolveu metadados vazios para este convite.');
    }
    // Versões muito antigas: newsletterFetchByInvite
    if (typeof sock.newsletterFetchByInvite === 'function') {
        const info = await sock.newsletterFetchByInvite(invite);
        const id = info?.id || info?.jid || info?.newsletter?.id;
        if (id) return { id: String(id), nome: info.name || info.title || '' };
    }
    throw new Error('Este Baileys não suporta resolver convites de canal. Atualize: npm install @whiskeysockets/baileys@latest');
}

module.exports = {
    nome: "canalid",
    descricao: "Extrai o ID (JID) de um canal do WhatsApp a partir do link do convite",
    categoria: "utilidades",
    aliases: ["idcanal", "channelid", "canalidconvite"],
    exemplo: "!canalid https://whatsapp.com/channel/0029VaXXXXXXXXXX",

    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        // Sem argumentos: se a mensagem citada veio de um canal, usa esse JID
        if (!args.length) {
            const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
            const jidCited = ctx.forwardedNewsletterMessageInfo?.newsletterJid
                || ctx.forwardingNewsletterMessage?.newsletterJid
                || ctx.newsletterJid
                || (String(ctx.remoteJid || '').endsWith('@newsletter') ? ctx.remoteJid : '');
            if (jidCited) {
                const nome = ctx.forwardedNewsletterMessageInfo?.newsletterName || ctx.forwardingNewsletterMessage?.newsletterName || '';
                return sock.sendMessage(from, {
                    text: `✅ *ID do canal (mensagem citada):*\n\n📢 ${nome ? `*${nome}*\n` : ''}🆔 \`${jidCited}\`\n\n💡 Registe com: *!canais add ${jidCited}*${footer()}`
                }, { quoted: msg });
            }
            return sock.sendMessage(from, {
                text: `❓ *Como usar:*\n\n• !canalid <link do canal>\n  Ex: !canalid https://whatsapp.com/channel/0029VaXXX\n• !canalid <código> (ex: 0029VaXXX)\n• Ou RESPONDA a uma postagem encaminhada do canal com !canalid\n\nDepois registe o canal: *!canais add <JID>*${footer()}`
            }, { quoted: msg });
        }

        const input = args.join(' ').trim();
        const invite = extrairCodigo(input);

        if (!invite || invite.length < 10) {
            return sock.sendMessage(from, {
                text: `❌ Não consegui extrair o código de convite.\n\nConfirme o formato: https://whatsapp.com/channel/XXXXXXXXXX${footer()}`
            }, { quoted: msg });
        }

        try {
            const r = await resolverPorConvite(sock, invite);
            let texto = `✅ *Canal encontrado!*\n\n`;
            if (r.nome) texto += `📢 *Nome:* ${r.nome}\n`;
            texto += `🆔 *ID para API:*\n\`${r.id}\`\n\n`;
            texto += `🔗 *Invite:* ${invite}\n🔗 *Link:* https://whatsapp.com/channel/${invite}\n\n`;
            texto += `💡 *Registe no bot:* !canais add ${r.id}\n💡 Ou directamente pelo link: !canais add https://whatsapp.com/channel/${invite}`;
            texto += footer();
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (e) {
            return sock.sendMessage(from, {
                text: `❌ Não consegui resolver este convite de canal.\n\n*Motivo:* ${e.message}\n\n*Alternativas:*\n• Encaminhe uma postagem do canal para um chat e responda com *!id* ou *!canalid*\n• Dentro do canal: *!canais add aqui*\n• Verifique se o link é de CANAL (não de grupo)${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
