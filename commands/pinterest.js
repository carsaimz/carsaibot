/**
 * commands/pinterest.js - Download de imagens do Pinterest
 *
 * Extrai a imagem original (og:image) da página do pin.
 *
 * Uso: !pinterest <link do pin> | !pinterest <termo de busca>
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "pinterest",
    descricao: "Baixa imagens do Pinterest",
    categoria: "download",
    aliases: ["pin"],
    exemplo: "!pinterest <link ou busca>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args.length) {
            return sock.sendMessage(from, {
                text: `📌 *Pinterest Download*\n\n*Uso:*\n├ ${'!'}pinterest <link do pin>\n└ ${'!'}pinterest <termo de busca>\n\n*Exemplos:*\n├ !pinterest https://pin.it/xxxxx\n└ !pinterest anime wallpaper 4k${footer()}`
            }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: "📌 Buscando no Pinterest... aguarde!" }, { quoted: msg });

        try {
            let imageUrl = null;

            // Caso 1: link direto de pin
            if (args[0].startsWith('http') && (args[0].includes('pin.it') || args[0].includes('pinterest.'))) {
                let url = args[0];
                if (url.includes('pin.it')) {
                    const redirect = await axios.get(url, { maxRedirects: 5, timeout: 15000 });
                    url = redirect.request?.res?.responseUrl || redirect.config?.url || url;
                }
                const resp = await axios.get(url, {
                    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36' },
                    timeout: 20000
                });
                const match = resp.data.match(/property="og:image" content="([^"]+)"/);
                imageUrl = match ? match[1].replace(/&amp;/g, '&') : null;
            }

            // Caso 2: busca por termo
            if (!imageUrl) {
                const termo = args.join(' ');
                const resp = await axios.get(
                    `https://www.pinterest.com/resource/BaseSearchResource/get/?source_url=/search/pins/&data={"options":{"query":"${encodeURIComponent(termo)}","page_size":10}}`,
                    {
                        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36' },
                        timeout: 20000
                    }
                );
                const pins = resp.data?.resource_response?.data?.results || [];
                if (!pins.length) {
                    return sock.sendMessage(from, { text: `❌ Nenhuma imagem encontrada para "${termo}".${footer()}` }, { quoted: msg });
                }
                imageUrl = pins[0].images?.orig?.url || pins[0].images?.['736x']?.url;
            }

            if (!imageUrl) {
                throw new Error('não encontrei a imagem no pin');
            }

            await sock.sendMessage(from, {
                image: { url: imageUrl },
                caption: `✅ *Pinterest Download*${args[0].startsWith('http') ? '' : `\n🔎 Busca: "${args.join(' ')}"`}${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[PINTEREST] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro no Pinterest: ${error.message}\nTente outro link ou termo.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
