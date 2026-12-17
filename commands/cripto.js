/**
 * commands/cripto.js - Preço de criptomoedas via CoinGecko (público)
 *
 * Uso: !cripto [moeda]   ex: !cripto bitcoin | !cripto eth
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

const mapa = {
    bitcoin: 'bitcoin', btc: 'bitcoin',
    ethereum: 'ethereum', eth: 'ethereum',
    binancecoin: 'binancecoin', bnb: 'binancecoin',
    cardano: 'cardano', ada: 'cardano',
    solana: 'solana', sol: 'solana',
    dogecoin: 'dogecoin', doge: 'dogecoin',
    ripple: 'ripple', xrp: 'ripple',
    polkadot: 'polkadot', dot: 'polkadot',
    tether: 'tether', usdt: 'tether',
    shiba: 'shiba-inu', shib: 'shiba-inu'
};

module.exports = {
    nome: "cripto",
    descricao: "Preço de criptomoedas em USD/BRL",
    categoria: "pesquisa",
    aliases: ["crypto", "moeda"],
    exemplo: "!cripto <btc/eth/doge...>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const entrada = (args[0] || 'bitcoin').toLowerCase();
        const id = mapa[entrada];

        if (!id) {
            return sock.sendMessage(from, {
                text: `🪙 *Consulta de Criptomoedas*\n\n*Moedas suportadas:*\n${Object.entries(mapa).filter(([k, v]) => k !== v && k.length > 3).map(([k, v]) => `├ !cripto ${k}`).join('\n')}\n└ ...e mais\n\n*Exemplos:*\n├ !cripto btc\n└ !cripto ethereum${footer()}`
            }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: `🪙 Buscando preço de *${id}*...` }, { quoted: msg });

        try {
            const resp = await axios.get(
                `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd,brl,mzn&include_24hr_change=true`,
                { timeout: 20000 }
            );
            const d = resp.data[id];
            if (!d) throw new Error('moeda não encontrada');

            const mudanca = d.usd_24h_change ?? 0;
            const seta = mudanca >= 0 ? '📈' : '📉';
            const nome = id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

            await sock.sendMessage(from, {
                text: `🪙 *${nome}*

💵 *USD:* $${d.usd?.toLocaleString('en-US', { maximumFractionDigits: 6 })}
🇧🇷 *BRL:* R$ ${d.brl?.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
🇲🇿 *MZN:* MT ${d.mzn?.toLocaleString('pt-MZ', { maximumFractionDigits: 2 }) || 'n/d'}

${seta} *24h:* ${mudanca >= 0 ? '+' : ''}${mudanca.toFixed(2)}%
🕐 Atualizado: ${new Date().toLocaleTimeString('pt-BR')}${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[CRIPTO] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao consultar ${id}: ${error.message}\nA CoinGecko pode estar com limite. Tente em 1 minuto.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
