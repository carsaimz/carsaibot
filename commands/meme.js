/**
 * commands/meme.js - Memes aleatórios (API pública: meme-api.com/gimme)
 *
 * Uso: !meme → envia um meme aleatório do Reddit com título e fonte
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "meme",
    descricao: "Envia um meme aleatório (Reddit)",
    categoria: "diversao",
    aliases: ["memes", "mim"],
    exemplo: "!meme",
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const resp = await axios.get('https://meme-api.com/gimme', { timeout: 20000 });
            const m = resp.data;
            if (!m?.url) throw new Error('meme vazio da API');

            const legenda = `😂 *${m.title || 'Meme do dia'}*\n` +
                `📎 r/${m.subreddit || 'memes'} • ⬆️ ${m.ups ?? '?'} upvotes\n\n` +
                `🛰️ Fonte: meme-api.com${footer()}`;

            try {
                const img = await axios.get(m.url, { responseType: 'arraybuffer', timeout: 25000 });
                return await sock.sendMessage(from, {
                    image: Buffer.from(img.data),
                    caption: legenda
                }, { quoted: msg });
            } catch (_) {
                // Download falhou: envia o link direto
                await sock.sendMessage(from, {
                    text: `😂 *${m.title || 'Meme do dia'}*\n🖼️ ${m.url}${footer()}`
                }, { quoted: msg });
            }
        } catch (error) {
            console.error('[MEME] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Não consegui buscar um meme agora: ${error.message}\n💡 Tente de novo em alguns segundos.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
