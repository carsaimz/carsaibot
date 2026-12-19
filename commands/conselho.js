/**
 * commands/conselho.js - Conselho aleatório (API pública: adviceslip.com)
 *
 * Uso: !conselho
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'conselho',
    descricao: 'Recebe um conselho de sabedoria (sorteio)',
    categoria: 'diversao',
    aliases: ['advice', 'sabedoria'],
    exemplo: '!conselho',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://api.adviceslip.com/advice', { headers: { 'Cache-Control': 'no-cache' } });
            const conselho = d?.slip?.advice;
            if (!conselho) throw new Error('resposta vazia da API');
            await sock.sendMessage(from, {
                text: `🦉 *Conselho do dia*\n\n"${conselho}"\n\n(EN) — via adviceslip.com${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao buscar conselho: ${e.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
