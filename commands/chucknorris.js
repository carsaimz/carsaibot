/**
 * commands/chucknorris.js - Piadas do Chuck Norris (API pública: chucknorris.io)
 *
 * Uso: !chucknorris
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'chucknorris',
    descricao: 'Piada aleatória do Chuck Norris',
    categoria: 'diversao',
    aliases: ['chuck', 'norris'],
    exemplo: '!chucknorris',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://api.chucknorris.io/jokes/random');
            await sock.sendMessage(from, {
                text: `🥋 *Chuck Norris*\n\n${d?.value || '…'}\n\n(EN) — via chucknorris.io${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, {
                text: `❌ Erro: ${e.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
