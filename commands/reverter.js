/**
 * commands/reverter.js - Inverte o texto
 *
 * Uso: !reverter <texto>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'reverter',
    descricao: 'Escreve o texto ao contrário',
    categoria: 'utilidades',
    aliases: ['reverse', 'contrario'],
    exemplo: '!reverter Olá mundo',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const texto = args.join(' ');
        if (!texto) return sock.sendMessage(from, { text: `🔁 Uso: *!reverter <texto>*${footer()}` }, { quoted: msg });
        await sock.sendMessage(from, {
            text: `🔁 *Invertido:*\n\n${[...texto].reverse().join('')}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
