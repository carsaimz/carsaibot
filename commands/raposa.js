/**
 * commands/raposa.js - Foto de raposa aleatória (API pública: randomfox.ca)
 *
 * Uso: !raposa
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON, baixarImagem } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'raposa',
    descricao: 'Foto aleatória de uma raposa',
    categoria: 'diversao',
    aliases: ['fox', 'raposas'],
    exemplo: '!raposa',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://randomfox.ca/floof/');
            const url = d?.image;
            if (!url) throw new Error('sem foto na resposta');
            const img = await baixarImagem(url);
            await sock.sendMessage(from, {
                image: img,
                caption: `🦊 *Raposa do dia!*\n\nFonte: randomfox.ca${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
