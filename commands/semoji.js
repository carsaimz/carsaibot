/**
 * commands/semoji.js - Emoji em figurinha (sticker)
 *
 * Converte emojis em figurinhas usando a CDN do Twemoji (pública,
 * estável e sem limite). Suporta emojis simples e compostos.
 *
 * Uso: !semoji 😀 (ou vários: !semoji 😀 🎉 🔥)
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

// Converte emoji para o código do Twemoji (ex: 😀 -> "1f600")
function emojiParaCodigoTwemoji(emoji) {
    const pontos = Array.from(emoji).map(c => c.codePointAt(0).toString(16));
    // Twemoji remove "fe0f" de sequências com vários codepoints
    const filtrados = pontos.length > 1 ? pontos.filter(p => p !== 'fe0f') : pontos;
    return filtrados.join('-');
}

module.exports = {
    nome: "semoji",
    descricao: "Converte emoji em figurinha",
    categoria: "figurinhas",
    aliases: ["emoji", "emojisticker", "emojis"],
    exemplo: "!semoji 😀",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args.length) {
            return sock.sendMessage(from, {
                text: `😀 *Emoji para Figurinha*\n\n*Uso:* ${'!'}semoji <emoji(s)>\n\n*Exemplos:*\n├ !semoji 😀\n└ !semoji 🥳 🚀 🔥${footer()}`
            }, { quoted: msg });
        }

        const emojis = Array.from(args.join(' ').trim()).filter(c => c.codePointAt(0) > 0x2000);
        if (!emojis.length) {
            return sock.sendMessage(from, { text: `❌ Envie pelo menos um emoji válido.${footer()}` }, { quoted: msg });
        }
        if (emojis.length > 6) {
            return sock.sendMessage(from, { text: `❌ Máximo de 6 emojis por vez (recebi ${emojis.length}).${footer()}` }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: "😀 Criando figurinhas de emoji... aguarde!" }, { quoted: msg });

        let ok = 0;
        for (const emoji of emojis) {
            try {
                const codigo = emojiParaCodigoTwemoji(emoji);
                const url = `https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/${codigo}.png`;
                const resp = await axios.get(url, {
                    responseType: 'arraybuffer',
                    timeout: 15000
                });
                const buffer = Buffer.from(resp.data);
                await sock.sendMessage(from, {
                    sticker: buffer,
                    mimetype: 'image/png'
                }, { quoted: msg });
                ok += 1;
            } catch (error) {
                console.error('[SEMOJI] Erro com', emoji, error.message);
            }
        }

        if (ok === 0) {
            await sock.sendMessage(from, {
                text: `❌ Não consegui criar figurinhas destes emojis. Tente outros emojis mais comuns.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
