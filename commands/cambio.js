/**
 * commands/cambio.js - Câmbio de moedas via open.er-api.com (público)
 *
 * Uso: !cambio 100 USD MZN  |  !cambio USD MZN
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

const moedasFamosas = ['USD', 'MZN', 'EUR', 'BRL', 'ZAR', 'GBP', 'JPY', 'CNY', 'AED', 'INR'];

module.exports = {
    nome: "cambio",
    descricao: "Conversor de câmbio entre moedas",
    categoria: "pesquisa",
    aliases: ["conversor", "exchange", "cotacao"],
    exemplo: "!cambio <valor> <de> <para>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        // Formatos aceitos: !cambio 100 USD MZN | !cambio USD MZN
        let valor = 1, de = null, para = null;

        if (args.length >= 3 && !isNaN(parseFloat(args[0]))) {
            valor = parseFloat(args[0]); de = args[1]; para = args[2];
        } else if (args.length >= 2) {
            de = args[0]; para = args[1];
        } else {
            return sock.sendMessage(from, {
                text: `💱 *Conversor de Câmbio*\n\n*Uso:*\n├ ${'!'}cambio <valor> <de> <para>\n└ ${'!'}cambio <de> <para>\n\n*Exemplos:*\n├ !cambio 100 USD MZN\n├ !cambio 50 EUR BRL\n└ !cambio MZN ZAR\n\n*Moedas populares:* ${moedasFamosas.join(', ')}${footer()}`
            }, { quoted: msg });
        }

        de = de.toUpperCase(); para = para.toUpperCase();

        await sock.sendMessage(from, { text: `💱 Consultando câmbio *${de} → ${para}*...` }, { quoted: msg });

        try {
            const resp = await axios.get(`https://open.er-api.com/v6/latest/${de}`, { timeout: 20000 });
            const d = resp.data;
            if (d.result !== 'success' || !d.rates?.[para]) {
                return sock.sendMessage(from, { text: `❌ Moeda inválida ou sem taxa para "${para}".\nMoedas populares: ${moedasFamosas.join(', ')}${footer()}` }, { quoted: msg });
            }

            const taxa = d.rates[para];
            const convertido = valor * taxa;

            // Mostra também a conversão para MZN como referência
            const taxaMzn = d.rates?.MZN;

            await sock.sendMessage(from, {
                text: `💱 *Câmbio de Hoje*

💰 *${valor.toLocaleString('pt-BR')} ${de}* = *${convertido.toLocaleString('pt-BR', { maximumFractionDigits: 4 })} ${para}*

📊 *Taxa:* 1 ${de} = ${taxa.toFixed(4)} ${para}
🇲🇿 1 ${de} = ${taxaMzn ? taxaMzn.toFixed(2) + ' MZN' : 'n/d'}
🕐 *Atualizado:* ${new Date(d.time_last_update_utc || Date.now()).toLocaleString('pt-BR')}
🌐 Fonte: open.er-api.com${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[CAMBIO] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao consultar câmbio: ${error.message}\nVerifique o código da moeda (ex: USD, MZN, EUR).${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
