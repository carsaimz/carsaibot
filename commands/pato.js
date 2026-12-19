/**
 * commands/pato.js - Foto de pato aleatória (API pública: random-d.uk)
 *
 * Uso: !pato
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON, baixarImagem } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'pato',
    descricao: 'Foto aleatória de um pato',
    categoria: 'diversao',
    aliases: ['duck', 'quack'],
    exemplo: '!pato',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://random-d.uk/api/random');
            const url = d?.url;
            if (!url) throw new Error('sem foto na resposta');
            const img = await baixarImagem(url);
            await sock.sendMessage(from, {
                image: img,
                caption: `🦆 *Quack!*${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
