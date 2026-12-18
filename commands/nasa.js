/**
 * commands/nasa.js - Foto astronómica do dia (API pública da NASA: APOD)
 *
 * Uso: !nasa → imagem astronómica do dia com explicação
 *      !nasa aleatoria → uma imagem do arquivo
 *
 * Usa a chave DEMO_KEY pública da NASA (sem registo). Se a NASA estiver
 * sobrecarregada (limite diário), avisa com clareza.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "nasa",
    descricao: "Foto astronómica do dia (NASA APOD)",
    categoria: "pesquisa",
    aliases: ["apod", "espaco", "espaço", "astronomia"],
    exemplo: "!nasa",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        // Chave pública DEMO_KEY; pode sobrescrever com env NASA_KEY
        const chave = process.env.NASA_KEY || 'DEMO_KEY';
        const aleatoria = (args[0] || '').toLowerCase().startsWith('aleat');

        const params = { api_key: chave };
        if (aleatoria) params.count = 1;

        try {
            const resp = await axios.get('https://api.nasa.gov/planetary/apod', { params, timeout: 25000 });
            const itens = Array.isArray(resp.data) ? resp.data : [resp.data];
            const d = itens[0];
            if (!d) throw new Error('sem resposta da NASA');

            const texto = `🔭 *${d.title}*\n📅 ${d.date}\n\n` +
                `${(d.explanation || '').slice(0, 900)}\n\n` +
                `🛰️ Fonte: NASA APOD (apod.nasa.gov)${footer()}`;

            if (d.media_type === 'image' && d.url) {
                try {
                    const img = await axios.get(d.url, { responseType: 'arraybuffer', timeout: 30000 });
                    return await sock.sendMessage(from, { image: Buffer.from(img.data), caption: texto }, { quoted: msg });
                } catch (_) { /* imagem falhou: envia link */ }
            }
            await sock.sendMessage(from, {
                text: `${texto}\n🖼️ ${d.media_type === 'video' ? `🎬 Vídeo: ${d.url}` : d.hdurl || d.url || ''}`
            }, { quoted: msg });
        } catch (error) {
            const limite = error.response?.status === 429 || error.response?.status === 503;
            console.error('[NASA] Erro:', error.message);
            await sock.sendMessage(from, {
                text: limite
                    ? `⏳ A API da NASA atingiu o limite público de hoje (DEMO_KEY é partilhada).\n💡 Tente mais tarde ou defina NASA_KEY com a sua chave gratuita: api.nasa.gov${footer()}`
                    : `❌ Erro ao consultar a NASA: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
