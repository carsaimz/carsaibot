/**
 * commands/fatogato.js - Fato sobre gatos (API pública: catfact.ninja)
 *
 * Uso: !fatogato
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'fatogato',
    descricao: 'Curiosidade sobre gatos',
    categoria: 'diversao',
    aliases: ['catfact', 'gatos'],
    exemplo: '!fatogato',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://catfact.ninja/fact');
            await sock.sendMessage(from, {
                text: `🐱 *Curiosidade felina*\n\n${d?.fact || '…'}\n\n(EN) — catfact.ninja${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
