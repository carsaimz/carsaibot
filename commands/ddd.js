/**
 * commands/ddd.js - Consulta DDD brasileiro (API pública: BrasilAPI)
 *
 * Uso: !ddd 11
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'ddd',
    descricao: 'Estado e cidades de um DDD do Brasil',
    categoria: 'utilidades',
    aliases: ['areacode'],
    exemplo: '!ddd 11',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const ddd = (args[0] || '').replace(/\D/g, '');
        if (ddd.length !== 2) {
            return sock.sendMessage(from, {
                text: `📞 *Consulta de DDD (Brasil)*\n\nUso: *!ddd 11* (2 dígitos)${footer()}`
            }, { quoted: msg });
        }
        try {
            const d = await getJSON(`https://brasilapi.com.br/api/ddd/v1/${ddd}`);
            const cidades = Array.isArray(d.cities) ? d.cities.slice(0, 20).join(', ') : '—';
            const mais = Array.isArray(d.cities) && d.cities.length > 20 ? `\n…e mais ${d.cities.length - 20} cidades.` : '';
            await sock.sendMessage(from, {
                text: `📞 *DDD ${ddd}*\n\n• Estado: *${d.state}*\n• Cidades (amostra): ${cidades}${mais}${footer()}`
            }, { quoted: msg });
        } catch (e) {
            const nf = e.response?.status === 404;
            await sock.sendMessage(from, {
                text: nf ? `❌ DDD ${ddd} não existe.` : `❌ Erro: ${e.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
