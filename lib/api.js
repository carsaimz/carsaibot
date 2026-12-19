/**
 * lib/api.js — Helpers para comandos que usam APIs públicas (CarsaiBot)
 *
 * Vantagens sobre axios puro nos comandos:
 *   • User-Agent próprio (várias APIs respondem 403 sem UA);
 *   • Fallback entre várias URLs (se uma fonte cair, tenta a próxima);
 *   • Timeout curto para o bot nunca ficar preso esperando.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');

const PADRAO = {
    timeout: 15000,
    headers: {
        'User-Agent': 'CarsaiBot/0.1.0 (+https://carsaidev.vercel.app)',
        Accept: 'application/json, text/json, */*',
    },
};

/** Um GET simples que devolve o corpo (JSON ou texto). Lança em erro. */
async function buscar(url, opcoes = {}) {
    const r = await axios.get(url, { ...PADRAO, ...opcoes });
    return r.data;
}

/**
 * Tenta várias URLs em ordem e devolve o PRIMEIRO corpo válido.
 * `urls` pode ser uma string ou uma lista de strings.
 */
async function getJSON(urls, opcoes = {}) {
    const lista = Array.isArray(urls) ? urls : [urls];
    let ultimoErro;
    for (const url of lista) {
        try {
            const data = await buscar(url, opcoes);
            if (data !== undefined && data !== null) return data;
        } catch (e) {
            ultimoErro = e;
        }
    }
    throw ultimoErro || new Error('Nenhuma fonte respondeu');
}

/** Item aleatório de uma lista. */
function aleatorio(lista) {
    return lista[Math.floor(Math.random() * lista.length)];
}

/** Baixa uma imagem e devolve o Buffer (para sock.sendMessage({ image })). */
async function baixarImagem(url) {
    const r = await axios.get(url, {
        timeout: 20000,
        responseType: 'arraybuffer',
        headers: { 'User-Agent': PADRAO.headers['User-Agent'] },
    });
    return Buffer.from(r.data);
}

module.exports = { buscar, getJSON, aleatorio, baixarImagem };
