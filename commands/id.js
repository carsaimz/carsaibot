/**
 * commands/id.js - Mostra o JID/ID do chat atual
 *
 * Útil para registar Canais e Comunidades no bot (ex: !canais add <jid>).
 * Se o utilizador encaminhar uma postagem de um Canal e responder com !id,
 * o JID do canal também aparece (forwardedNewsletterMessageInfo).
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

        // Mensagem de canal encaminhada/encadeada carrega o JID da newsletter
        // no contexto (campo correto do proto: forwardedNewsletterMessageInfo)
        const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
        const newsletterInfo = ctx.forwardedNewsletterMessageInfo
            || ctx.forwardingNewsletterMessage
            || null;
        const newsletterJid = newsletterInfo?.newsletterJid
            || ctx.newsletterJid
            || (String(ctx.remoteJid || '').endsWith('@newsletter') ? ctx.remoteJid : null)
            || null;
        const newsletterNome = newsletterInfo?.newsletterName || '';

        const tipo = from.endsWith('@g.us')
            ? (from.includes('-') && from.length > 40 ? 'grupo/comunidade' : 'grupo')
            : from.endsWith('@newsletter') ? 'canal (newsletter)' : 'chat privado';

        let texto = `🆔 *ID deste chat*\n\n` +
            `📌 *JID:* \`${from}\`\n` +
            `📌 *Tipo:* ${tipo}`;

        if (newsletterJid) {
            texto += `\n\n📢 *JID do canal (${newsletterNome || 'mensagem encaminhada'}):*\n\`${newsletterJid}\`\n\n💡 Registe-o com: *!canais add ${newsletterJid}*`;
        } else {
            texto += `\n\n💡 Dicas:\n• Encaminhe uma postagem do canal e responda com *!id* para obter o JID dele\n• Ou use *!canalid <link do canal>*\n• Ou dentro do canal: *!canais add aqui*`;
        }

        texto += footer();
        await sock.sendMessage(from, { text: texto }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
