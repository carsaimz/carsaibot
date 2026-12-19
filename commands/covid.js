/**
 * commands/covid.js - Estatísticas COVID-19 por país (API pública: disease.sh)
 *
 * Uso: !covid [país]   (padrão: Moçambique)
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'covid',
    descricao: 'Estatísticas COVID-19 por país',
    categoria: 'ciencia',
    aliases: ['covid19', 'pandemia'],
    exemplo: '!covid mocambique',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const pais = args.length ? args.join(' ') : 'mozambique';
        try {
            const d = await getJSON(`https://disease.sh/v3/covid-19/countries/${encodeURIComponent(pais)}`);
            const fmt = (n) => Number(n).toLocaleString('pt-PT');
            await sock.sendMessage(from, {
                text: `🦠 *COVID-19 — ${d.country}*\n\n• Casos: *${fmt(d.cases)}*\n• Ativos: ${fmt(d.active)}\n• Recuperados: ${fmt(d.recovered)}\n• Óbitos: ${fmt(d.deaths)}\n• Testes: ${fmt(d.tests)}\n\n📅 Atualizado: ${new Date(d.updated).toLocaleDateString('pt-PT')}\n\nFonte: disease.sh${footer()}`
            }, { quoted: msg });
        } catch (e) {
            const nf = e.response?.status === 404;
            await sock.sendMessage(from, {
                text: nf
                    ? `❌ País não encontrado.\n💡 Use o nome em inglês: !covid mozambique${footer()}`
                    : `❌ Erro: ${e.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
