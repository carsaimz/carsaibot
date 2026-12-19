/**
 * commands/jokenpo.js - Pedra, papel ou tesoura
 *
 * Uso: !jokenpo pedra|papel|tesoura
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const OPCOES = ['pedra', 'papel', 'tesoura'];
const EMOJI = { pedra: '🪨', papel: '📄', tesoura: '✂️' };

function vencedor(jogador, bot) {
    if (jogador === bot) return 'empate';
    if ((jogador === 'pedra' && bot === 'tesoura') ||
        (jogador === 'papel' && bot === 'pedra') ||
        (jogador === 'tesoura' && bot === 'papel')) return 'jogador';
    return 'bot';
}

module.exports = {
    nome: 'jokenpo',
    descricao: 'Pedra, papel ou tesoura contra o bot',
    categoria: 'jogos',
    aliases: ['rps', 'ppt', 'pedrapapel'],
    exemplo: '!jokenpo pedra',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const jogador = (args[0] || '').toLowerCase();
        if (!OPCOES.includes(jogador)) {
            return sock.sendMessage(from, {
                text: `🎮 *Pedra, papel ou tesoura*\n\nUso: *!jokenpo pedra|papel|tesoura*\nEx: !jokenpo tesoura${footer()}`
            }, { quoted: msg });
        }
        const bot = aleatorio(OPCOES);
        const r = vencedor(jogador, bot);
        const frase = r === 'empate' ? '🤝 Empate!' : r === 'jogador' ? '🎉 Ganhou!' : '🤖 O bot ganhou!';
        await sock.sendMessage(from, {
            text: `🎮 *Jo-ken-pô!*\n\nTu: ${EMOJI[jogador]} ${jogador}\nBot: ${EMOJI[bot]} ${bot}\n\n${frase}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
