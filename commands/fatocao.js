/**
 * commands/fatocao.js - Fato sobre cães (API pública: dogapi.dog)
 *
 * Uso: !fatocao
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'fatocao',
    descricao: 'Curiosidade sobre cães',
    categoria: 'diversao',
    aliases: ['dogfact', 'caes'],
    exemplo: '!fatocao',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://dogapi.dog/api/v2/facts');
            const fato = d?.data?.[0]?.attributes?.body;
            await sock.sendMessage(from, {
                text: `🐕 *Curiosidade canina*\n\n${fato || '…'}\n\n(EN) — dogapi.dog${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
