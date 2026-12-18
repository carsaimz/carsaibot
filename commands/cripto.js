/**
 * commands/cripto.js - Preço de criptomoedas (CoinGecko público + fallback Binance)
 *
 * Uso: !cripto [moeda]   ex: !cripto bitcoin | !cripto eth
 *
 * Fonte primária: CoinGecko (USD/BRL/MZN + variação 24h).
 * Se a CoinGecko estiver com limite/indisponível, cai para a API pública
 * da Binance (par USDT) — resposta instantânea e sem chave.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

// id CoinGecko <-> símbolo Binance (par contra USDT)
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

const binancePar = {
    bitcoin: 'BTCUSDT', ethereum: 'ETHUSDT', binancecoin: 'BNBUSDT',
    cardano: 'ADAUSDT', solana: 'SOLUSDT', dogecoin: 'DOGEUSDT',
    ripple: 'XRPUSDT', polkadot: 'DOTUSDT', 'shiba-inu': 'SHIBUSDT'
};

function titulo(id) {
    return id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

async function viaCoinGecko(id) {
    const resp = await axios.get(
        `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd,brl,mzn&include_24hr_change=true`,
        { timeout: 20000 }
    );
    const d = resp.data[id];
    if (!d || d.usd == null) throw new Error('moeda não encontrada');
    const mudanca = d.usd_24h_change ?? 0;
    const seta = mudanca >= 0 ? '📈' : '📉';
    return `🪙 *${titulo(id)}*

💵 *USD:* $${d.usd?.toLocaleString('en-US', { maximumFractionDigits: 6 })}
🇧🇷 *BRL:* R$ ${d.brl?.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
🇲🇿 *MZN:* MT ${d.mzn?.toLocaleString('pt-MZ', { maximumFractionDigits: 2 }) || 'n/d'}

${seta} *24h:* ${mudanca >= 0 ? '+' : ''}${Number(mudanca).toFixed(2)}%
🕐 Atualizado: ${new Date().toLocaleTimeString('pt-BR')} (CoinGecko)`;
}

async function viaBinance(id) {
    const par = binancePar[id];
    if (!par) throw new Error('fallback indisponível para esta moeda');
    const resp = await axios.get(`https://api.binance.com/api/v3/ticker/24hr?symbol=${par}`, { timeout: 15000 });
    const d = resp.data;
    const preco = parseFloat(d.lastPrice);
    const mudanca = parseFloat(d.priceChangePercent);
    const seta = mudanca >= 0 ? '📈' : '📉';

    // Taxa USD->BRL real via API pública gratuita (sem chave); se falhar, n/d.
    let brl = 'n/d';
    try {
        const fx = await axios.get('https://open.er-api.com/v6/latest/USD', { timeout: 10000 });
        const taxa = fx.data?.rates?.BRL;
        if (taxa) brl = `R$ ${(preco * taxa).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`;
    } catch (_) { /* segue com n/d */ }

    return `🪙 *${titulo(id)}*

💵 *USD (≈USDT):* $${preco.toLocaleString('en-US', { maximumFractionDigits: 8 })}
🇧🇷 *BRL (≈):* ${brl}

${seta} *24h:* ${mudanca >= 0 ? '+' : ''}${mudanca.toFixed(2)}%
📊 *Volume 24h:* ${parseFloat(d.quoteVolume).toLocaleString('en-US', { maximumFractionDigits: 0 })} USDT
🕐 Atualizado: ${new Date().toLocaleTimeString('pt-BR')} (Binance)`;
}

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

        let texto;
        try {
            texto = await viaCoinGecko(id);
        } catch (e1) {
            console.error('[CRIPTO] CoinGecko falhou, tentando Binance:', e1.message);
            try {
                texto = await viaBinance(id);
            } catch (e2) {
                console.error('[CRIPTO] Binance também falhou:', e2.message);
                return sock.sendMessage(from, {
                    text: `❌ Erro ao consultar ${id}.\nA CoinGecko e a Binance estão indisponíveis/limitadas agora. Tente em 1 minuto.${footer()}`
                }, { quoted: msg });
            }
        }
        await sock.sendMessage(from, { text: texto + footer() }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
