/**
 * commands/sorte.js - Sorte do dia (número da sorte, cor, hora boa)
 *
 * Uso: !sorte [@membro opcional]
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const CORES = ['Verde', 'Azul', 'Vermelho', 'Amarelo', 'Laranja', 'Roxo', 'Branco', 'Preto', 'Rosa', 'Ciano'];

module.exports = {
    nome: 'sorte',
    descricao: 'Sorte do dia: número, cor e hora de sorte',
    categoria: 'diversao',
    aliases: ['luck', 'horoscopo do dia'],
    exemplo: '!sorte',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const seed = Math.floor(Date.now() / 86400000) + from.length;
        const rnd = (n) => Math.abs(Math.floor(Math.sin(seed * n) * 10000)) % n;
        const nivel = 1 + rnd(100);
        await sock.sendMessage(from, {
            text: `🍀 *Sorte de hoje*\n\n• Número da sorte: *${1 + rnd(99)}*\n• Cor da sorte: *${CORES[rnd(CORES.length)]}*\n• Hora boa: *${rnd(24)}h${rnd(2) ? '30' : '00'}*\n• Nível de sorte: *${nivel}/100* ${nivel > 70 ? '🌟' : nivel > 40 ? '🙂' : '🌱'}\n\n💡 Dica: partilha com alguém que precise de ânimo.${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
