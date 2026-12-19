/**
 * commands/numerofato.js - Fato matemático sobre um número (local + cálculo)
 *
 * Uso: !numerofato <n>    (sem número: sorteia 1-1000)
 *
 * Analisa o número localmente: primo, quadrado perfeito, par/ímpar,
 * binário/hexadecimal, romano e divisores.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

function primo(n) {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
    return true;
}

function romano(n) {
    if (n <= 0 || n > 3999) return null;
    const mapa = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
        [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let r = '';
    for (const [v, s] of mapa) while (n >= v) { r += s; n -= v; }
    return r;
}

function quadradoPerfeito(n) {
    const raiz = Math.round(Math.sqrt(n));
    return raiz * raiz === n ? raiz : null;
}

function divisores(n) {
    const d = [];
    for (let i = 1; i * i <= n; i++) {
        if (n % i === 0) { d.push(i); if (i !== n / i) d.push(n / i); }
    }
    return d.sort((a, b) => a - b);
}

module.exports = {
    nome: 'numerofato',
    descricao: 'Propriedades curiosas de um número (análise local)',
    categoria: 'ciencia',
    aliases: ['numero fato', 'numfacts'],
    exemplo: '!numerofato 144',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        let n = Number(args[0]);
        if (!Number.isInteger(n) || n < 0 || n > 100000) n = 1 + Math.floor(Math.random() * 1000);

        const linhas = [`• Paridade: ${n % 2 === 0 ? 'par' : 'ímpar'}`];
        if (primo(n)) linhas.push('• É número primo ✅');
        const q = quadradoPerfeito(n);
        if (q) linhas.push(`• Quadrado perfeito: ${q}² = ${n}`);
        if (n >= 1) linhas.push(`• Binário: ${n.toString(2)} | Hex: 0x${n.toString(16).toUpperCase()}`);
        const r = romano(n);
        if (r) linhas.push(`• Romano: ${r}`);
        if (n > 1 && n <= 10000) {
            const d = divisores(n);
            linhas.push(`• Divisores (${d.length}): ${d.slice(0, 12).join(', ')}${d.length > 12 ? '…' : ''}`);
            const soma = d.reduce((s, x) => s + x, 0) - n;
            if (soma === n) linhas.push('• Número perfeito! (soma dos divisores = ele mesmo) 🌟');
        }
        const curiosidades = {
            7: 'Considerado o número da sorte em várias culturas.',
            42: 'A resposta para a vida, o universo e tudo mais (H2G2).',
            258: 'O código de país de Moçambique!',
            100: 'Um século tem 100 anos.',
            144: 'Uma "grossa" — 12 dúzias.',
        };
        if (curiosidades[n]) linhas.push(`💡 ${curiosidades[n]}`);

        await sock.sendMessage(from, {
            text: `🔢 *Fato sobre o número ${n}*\n\n${linhas.join('\n')}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
