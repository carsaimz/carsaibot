/**
 * commands/gato.js - Fotos de gatos (API pública: TheCatAPI - thecatapi.com)
 *
 * Uso: !gato  → envia uma foto aleatória de gatinho
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "gato",
    descricao: "Recebe uma foto aleatória de gatinho",
    categoria: "diversao",
    aliases: ["cat", "gatinho", "kitten"],
    exemplo: "!gato",
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const resp = await axios.get('https://api.thecatapi.com/v1/images/search', { timeout: 15000 });
            const url = resp.data?.[0]?.url;
            if (!url) throw new Error('sem resposta da API');

            const img = await axios.get(url, { responseType: 'arraybuffer', timeout: 20000 });
            await sock.sendMessage(from, {
                image: Buffer.from(img.data),
                caption: `🐱 *Miau!* Um gatinho para alegrar o seu dia.\n\n🛰️ Fonte: TheCatAPI${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[GATO] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Não consegui buscar um gatinho agora: ${error.message}\n💡 Tente de novo em alguns segundos.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
