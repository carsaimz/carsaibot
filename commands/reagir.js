/**
 * commands/reagir.js - Adiciona uma reação (emoji) à mensagem respondida
 *
 * Uso: responda uma mensagem com !reagir ❤️
 *
 * 🔧 CarsaiBot - CarsaiDev
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'reagir',
    descricao: 'Reage à mensagem respondida com um emoji',
    categoria: 'grupos',
    aliases: ['react', 'reacao'],
    exemplo: 'responder com !reagir 🔥',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const alvo = msg.message?.extendedTextMessage?.contextInfo?.stanzaId;
        const emoji = args[0];
        if (!alvo || !emoji) {
            return sock.sendMessage(from, {
                text: `⚡ *Reagir*\n\nResponda (cite) uma mensagem e escreva:\n*!reagir ❤️*\n\nExemplos: ❤️ 🔥 👍 😂 🎉${footer()}`
            }, { quoted: msg });
        }
        if ([...emoji].length > 8) {
            return sock.sendMessage(from, { text: '❌ Emoji muito grande (use um único emoji).' }, { quoted: msg });
        }
        try {
            await sock.sendMessage(from, { react: { text: emoji, key: { remoteJid: from, id: alvo, participant: msg.message.extendedTextMessage.contextInfo.participant } } });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Não consegui reagir: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
