/**
 * commands/loteria.js - Números da sorte estilo "totoloto"
 *
 * Uso:
 *   !loteria          — 6 números de 1-49
 *   !loteria 10       — 10 números de 1-60 (ex: "loteria americana")
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

function sortear(qtd, max) {
    const bolas = Array.from({ length: max }, (_, i) => i + 1);
    for (let i = bolas.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bolas[i], bolas[j]] = [bolas[j], bolas[i]];
    }
    return bolas.slice(0, qtd).sort((a, b) => a - b);
}

module.exports = {
    nome: 'loteria',
    descricao: 'Gera números da sorte para lotaria',
    categoria: 'jogos',
    aliases: ['lotaria', 'totoloto', 'bingo'],
    exemplo: '!loteria',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const qtd = Math.min(Math.max(Number(args[0]) || 6, 4), 10);
        const max = qtd > 6 ? 60 : 49;
        const nums = sortear(qtd, max);
        await sock.sendMessage(from, {
            text: `🎰 *Números da sorte (${qtd}/${max})*\n\n🍀 ${nums.join(' • ')}\n\n⚠️ Joga por diversão — jogo de azar nunca é renda.${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
