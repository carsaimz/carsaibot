/**
 * commands/encurtar.js - Encurtador de links (TinyURL, público)
 *
 * Uso: !encurtar <link>
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "encurtar",
    descricao: "Encurta links longos",
    categoria: "pesquisa",
    aliases: ["short", "linkcurto", "tinyurl"],
    exemplo: "!encurtar <link>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args[0]) {
            return sock.sendMessage(from, {
                text: `🔗 *Encurtador de Links*\n\n*Uso:* ${'!'}encurtar <link>\n\n*Exemplo:*\n!encurtar https://github.com/carsaimz/carsaibot${footer()}`
            }, { quoted: msg });
        }

        let url = args[0];
        if (!url.startsWith('http')) url = 'https://' + url;

        try {
            const resp = await axios.get(
                `https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`,
                { timeout: 20000, responseType: 'text' }
            );

            const curto = String(resp.data).trim();
            if (!curto.startsWith('http')) {
                throw new Error('resposta inválida do encurtador');
            }

            await sock.sendMessage(from, {
                text: `🔗 *Link Encurtado!*

📎 *Original:* ${url.substring(0, 80)}${url.length > 80 ? '...' : ''}
✂️ *Curto:* ${curto}${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[ENCURTAR] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao encurtar: ${error.message}\nVerifique se o link está correto.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
