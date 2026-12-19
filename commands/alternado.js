/**
 * commands/alternado.js - Escreve em maiúsculas/minúsculas alternadas (estilo "mocking")
 *
 * Uso: !alternado <texto>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'alternado',
    descricao: 'Texto alternando maiúsculas e minúsculas',
    categoria: 'utilidades',
    aliases: ['mocking', 'intercalado'],
    exemplo: '!alternado bom dia pessoal',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const texto = args.join(' ');
        if (!texto) return sock.sendMessage(from, { text: `🔀 Uso: *!alternado <texto>*${footer()}` }, { quoted: msg });
        const alterado = [...texto].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('');
        await sock.sendMessage(from, {
            text: `🔀 ${alterado}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
