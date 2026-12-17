/**
 * commands/canais.js - Gestão de Canais (newsletter) do bot (apenas dono)
 *
 * O bot NÃO lê todos os canais — apenas os registados aqui (os seus).
 * Dentro de um canal em que o dono tem acesso, pode registá-lo diretamente:
 *
 *   !canais              -> lista os canais registados
 *   !canais add aqui     -> regista o canal atual (a partir de dentro dele)
 *   !canais add <jid>    -> regista um canal (ex: !canais add 123@newsletter)
 *   !canais del <jid>    -> remove um canal da lista
 *   !canais del aqui     -> remove o canal atual
 *
 * 💡 Alternativa para descobrir o JID: encaminhe uma postagem do canal e
 *    responda com !id — o JID aparece automaticamente.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');
const channels = require('../lib/channels');

module.exports = {
    nome: "canais",
    descricao: "Lista/gerencia os canais (newsletter) do dono (apenas dono)",
    categoria: "dono",
    aliases: ["addcanal", "delcanal", "listacanais"],
    exemplo: "!canais add aqui",
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const altSender = msg.senderPn || '';

        if (!owners.isOwner(sender, altSender)) {
            return sock.sendMessage(from, { text: `❌ Comando restrito ao dono do bot.${footer()}` }, { quoted: msg });
        }

        const acao = (commandArgs[0] || '').toLowerCase();
        const alvo = (commandArgs[1] || '').trim();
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
            texto += `1. A partir de DENTRO do canal: *!canais add aqui*\n`;
            texto += `2. Ou: encaminhe uma postagem do canal e responda com *!id*\n`;
            texto += `3. Depois use *!canais add <JID>*\n\n`;
            texto += `*Publicar:* !postcanal <texto>\n`;
            texto += `*Remover:* !canais del <JID> (ou !canais del aqui)${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        // "aqui" = o próprio chat atual (só faz sentido em canais)
        const jid = alvo.toLowerCase() === 'aqui' ? from : alvo;

        if (acao === 'add' || acao === 'adicionar') {
            if (jid.toLowerCase() === 'aqui') {
                return sock.sendMessage(from, {
                    text: `❌ "!canais add aqui" deve ser usado DENTRO do canal que quer registar (em chats normais não existe canal "aqui").\n\n*Alternativa:* encaminhe uma postagem do canal e responda com *!id* para obter o JID.${footer()}`
                }, { quoted: msg });
            }
            const r = channels.addCanal(jid);
            if (!r.ok) {
                const dica = r.motivo.includes('@newsletter')
                    ? `\n\n💡 Use *!canais add aqui* dentro do canal, ou *!id* numa postagem encaminhada.`
                    : '';
                return sock.sendMessage(from, { text: `⚠️ ${r.motivo}.${dica}${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, {
                text: `✅ *Canal registado com sucesso!*\n\n📢 \`${jid}\`\n\nTotal: ${r.canais.length} canal(is). O bot agora atua neste canal e pode publicar nele com *!postcanal <texto>*.${footer()}`
            }, { quoted: msg });
        }

        if (acao === 'del' || acao === 'remover' || acao === 'delete') {
            if (!jid) {
                return sock.sendMessage(from, { text: `❌ Indique o JID ou "aqui". *Exemplo:* !canais del aqui${footer()}` }, { quoted: msg });
            }
            const r = channels.removeCanal(jid);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `⚠️ ${r.motivo}. Use *!canais* para ver os registados.${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, { text: `✅ Canal removido: \`${jid}\`\n\nO bot deixou de ler/actuar nele.${footer()}` }, { quoted: msg });
        }

        return sock.sendMessage(from, {
            text: `❌ Ação inválida. *Uso:*\n\n• !canais (lista)\n• !canais add aqui\n• !canais add <jid@newsletter>\n• !canais del <jid> (ou "aqui")${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
