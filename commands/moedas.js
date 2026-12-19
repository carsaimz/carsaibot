/**
 * commands/moedas.js - Taxas de câmbio oficiais do dia (API pública: Frankfurter)
 *
 * Uso:
 *   !moedas                    — principais moedas vs USD
 *   !moedas 100 USD MZN BRL ZAR — converte 100 USD para MZN/BRL/ZAR
 *
 * Nota: Frankfurter usa dados do BCE. MZN (metical) não está na base do BCE;
 * nesses casos o comando sugere usar !cambio (outros provedores).
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

const PRINCIPAIS = ['EUR', 'MZN', 'BRL', 'ZAR', 'GBP', 'JPY', 'CNY', 'AUD', 'CHF', 'INR'];

module.exports = {
    nome: 'moedas',
    descricao: 'Câmbio oficial do dia (BCE via Frankfurter)',
    categoria: 'utilidades',
    aliases: ['forex', 'cambiodia'],
    exemplo: '!moedas 100 USD BRL',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        try {
            if (args.length >= 3) {
                const [quantia, de, para] = args;
                const d = await getJSON(`https://api.frankfurter.app/latest?amount=${Number(quantia) || 1}&from=${de.toUpperCase()}&to=${para.toUpperCase()}`);
                const taxas = d?.rates || {};
                const linha = Object.entries(taxas)
                    .map(([moeda, v]) => `• ${quantia} ${de.toUpperCase()} = *${v} ${moeda}*`)
                    .join('\n');
                if (!linha) throw new Error('moeda não suportada nesta API — use !cambio');
                return sock.sendMessage(from, { text: `💱 *Conversão (${d.date})*\n\n${linha}${footer()}` }, { quoted: msg });
            }
            const d = await getJSON('https://api.frankfurter.app/latest?from=USD');
            const taxas = d?.rates || {};
            const linha = PRINCIPAIS
                .filter(m => taxas[m] != null)
                .map(m => `• 1 USD = *${taxas[m]} ${m}*`)
                .join('\n');
            await sock.sendMessage(from, {
                text: `💱 *Câmbio do dia (${d.date}) — base USD*\n\n${linha}\n\nPara converter: *!moedas 100 USD BRL*${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, {
                text: `❌ ${e.message}\n💡 Para metical e outras: use *!cambio*.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
