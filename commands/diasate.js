/**
 * commands/diasate.js - Dias que faltam até uma data
 *
 * Uso: !diasate 2026-12-25
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'diasate',
    descricao: 'Conta os dias que faltam até uma data',
    categoria: 'utilidades',
    aliases: ['dias até', 'faltam', 'countdown'],
    exemplo: '!diasate 2026-12-25',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const alvo = new Date(args[0] || '');
        if (isNaN(alvo.getTime())) {
            return sock.sendMessage(from, {
                text: `📅 *Contagem de dias*\n\nUso: *!diasate AAAA-MM-DD*\nEx: !diasate 2026-12-25${footer()}`
            }, { quoted: msg });
        }
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        alvo.setHours(0, 0, 0, 0);
        const dias = Math.round((alvo - hoje) / 86400000);
        const frase = dias === 0 ? 'É HOJE! 🎉'
            : dias > 0 ? `Faltam *${dias} dias* (${Math.floor(dias / 7)} semanas).`
            : `Passaram *${Math.abs(dias)} dias* desde essa data.`;
        const nome = alvo.toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' });
        await sock.sendMessage(from, {
            text: `📅 *${nome}*\n\n${frase}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
