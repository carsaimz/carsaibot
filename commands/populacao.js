/**
 * commands/populacao.js - População e dados de um país
 * (API pública: CountriesNow — a mesma usada pelo !pais)
 *
 * Uso: !populacao mocambique | !populacao portugal
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'populacao',
    descricao: 'População de um país (crescimento recente)',
    categoria: 'ciencia',
    aliases: ['population', 'habitantes'],
    exemplo: '!populacao mocambique',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const pais = args.join(' ').trim();
        if (!pais) {
            return sock.sendMessage(from, {
                text: `🌍 *População de um país*\n\nUso: *!populacao <país>*\nEx: !populacao mocambique${footer()}`
            }, { quoted: msg });
        }
        try {
            const d = await getJSON('https://countriesnow.space/api/v0.1/countries/population', {
                method: 'POST',
                data: { country: pais.charAt(0).toUpperCase() + pais.slice(1) },
            });
            const dados = d?.data;
            if (!dados) throw new Error('país não encontrado');
            const historic = (dados.populationCounts || []).filter(p => /^\d{4}$/.test(p.year)).slice(-5);
            const ultimo = historic[historic.length - 1];
            const primeiro = historic[0];
            const fmt = (n) => Number(n).toLocaleString('pt-PT');
            const linhas = historic.map(p => `• ${p.year}: ${fmt(p.value)}`).join('\n');
            const crescimento = primeiro && ultimo && Number(ultimo.value) > Number(primeiro.value)
                ? `📈 Cresceu ${fmt(Number(ultimo.value) - Number(primeiro.value))} pessoas de ${primeiro.year} a ${ultimo.year}.`
                : '📊 Histórico recente acima.';
            await sock.sendMessage(from, {
                text: `🌍 *População — ${dados.country}*\n\n${linhas}\n\n${crescimento}\n\nFonte: CountriesNow${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, {
                text: `❌ Não consegui obter a população de *${pais}*\n💡 Tente em inglês: !populacao mozambique${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
