/**
 * commands/fontes.js - Texto com letras estilizadas (unicode) para WhatsApp
 *
 * Uso: !fontes <texto>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const A = '𝐀', Z = '𝐙';
function boldo(texto) {
    const minA = 0x61, maiA = 0x41;
    return [...texto].map(c => {
        const cod = c.codePointAt(0);
        if (cod >= maiA && cod <= 0x5A) return String.fromCodePoint(0x1D5D4 + cod - maiA);
        if (cod >= minA && cod <= 0x7A) return String.fromCodePoint(0x1D5EE + cod - minA);
        return c;
    }).join('');
}

function italico(texto) {
    const minA = 0x61, maiA = 0x41;
    return [...texto].map(c => {
        const cod = c.codePointAt(0);
        if (cod >= maiA && cod <= 0x5A) return String.fromCodePoint(0x1D608 + cod - maiA);
        if (cod >= minA && cod <= 0x7A) return String.fromCodePoint(0x1D622 + cod - minA);
        return c;
    }).join('');
}

function duplo(texto) {
    const minA = 0x61, maiA = 0x41;
    return [...texto].map(c => {
        const cod = c.codePointAt(0);
        if (cod >= maiA && cod <= 0x5A) return String.fromCodePoint(0x1D538 + cod - maiA);
        if (cod >= minA && cod <= 0x7A) return String.fromCodePoint(0x1D552 + cod - minA);
        return c;
    }).join('');
}

function quadrado(texto) {
    const maiA = 0x41;
    return [...texto].map(c => {
        const cod = c.codePointAt(0);
        if (cod >= maiA && cod <= 0x5A) return String.fromCodePoint(0x1F170 + cod - maiA);
        return c;
    }).join('');
}

module.exports = {
    nome: 'fontes',
    descricao: 'Texto estilizado (negrito unicode, itálico, duplo, caixas)',
    categoria: 'utilidades',
    aliases: ['estilizado', 'tipografia'],
    exemplo: '!fontes CarsaiBot',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const texto = args.join(' ').slice(0, 120);
        if (!texto) return sock.sendMessage(from, { text: `🅰️ Uso: *!fontes <texto>*${footer()}` }, { quoted: msg });
        await sock.sendMessage(from, {
            text: `🅰️ *Texto estilizado:*\n\n${boldo(texto)}\n${italico(texto)}\n${duplo(texto)}\n${quadrado(texto)}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
