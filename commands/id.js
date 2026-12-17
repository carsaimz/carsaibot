/**
 * commands/id.js - Mostra o JID/ID do chat atual
 *
 * Útil para registar Canais e Comunidades no bot (ex: !addcanal <jid>).
 * Se o utilizador encaminhar uma mensagem de um Canal e responder com !id,
 * o JID do canal também aparece.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: "id",
    descricao: "Mostra o ID/JID deste chat (útil para canais e comunidades)",
    categoria: "utilidades",
    aliases: ["jid", "chatid"],
    exemplo: "!id",
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;

        // Mensagem de canal encaminhada carrega o JID da newsletter no contexto
        const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
        const newsletterJid = ctx.newsletterJid || null;

        const tipo = from.endsWith('@g.us')
            ? (from.includes('-') && from.length > 40 ? 'grupo/comunidade' : 'grupo')
            : from.endsWith('@newsletter') ? 'canal (newsletter)' : 'chat privado';

        let texto = `🆔 *ID deste chat*\n\n` +
            `📌 *JID:* \`${from}\`\n` +
            `📌 *Tipo:* ${tipo}`;

        if (newsletterJid) {
            texto += `\n\n📢 *JID do canal (mensagem encaminhada):*\n\`${newsletterJid}\`\n\n💡 Use este JID em *!canais add* para ligar o bot ao canal.`;
        } else {
            texto += `\n\n💡 Dica: encaminhe uma postagem do canal e responda com *!id* para obter o JID dele.`;
        }

        texto += footer();
        await sock.sendMessage(from, { text: texto }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
