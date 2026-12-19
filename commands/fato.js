/**
 * commands/fato.js - Fato aleatório curioso (API pública: uselessfacts.jsph.pl)
 *
 * Uso: !fato
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'fato',
    descricao: 'Fato curioso aleatório sobre o mundo',
    categoria: 'diversao',
    aliases: ['curiosidade', 'fact'],
    exemplo: '!fato',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://uselessfacts.jsph.pl/api/v2/facts/random');
            await sock.sendMessage(from, {
                text: `🤓 *Fato curioso*\n\n${d?.text || '…'}\n\n(EN) — uselessfacts.jsph.pl${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
