/**
 * commands/equipa.js - Divide nomes em equipas equilibradas
 *
 * Uso: !equipa 2 Ana, Carlos, Joao, Zita
 *      (primeiro número = quantas equipas; depois a lista separada por vírgula)
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'equipa',
    descricao: 'Divide uma lista de nomes em equipas aleatórias',
    categoria: 'jogos',
    aliases: ['times', 'grupos'],
    exemplo: '!equipa 2 Ana, Carlos, João, Zita',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const nEquipas = Math.min(Math.max(Number(args[0]) || 2, 2), 8);
        const lista = args.slice(1).join(' ').split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);

        if (lista.length < nEquipas) {
            return sock.sendMessage(from, {
                text: `👥 *Dividir em equipas*\n\nUso: *!equipa <nº de equipas> <nomes separados por vírgula>*\nEx: !equipa 2 Ana, Carlos, João, Zita${footer()}`
            }, { quoted: msg });
        }

        for (let i = lista.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [lista[i], lista[j]] = [lista[j], lista[i]];
        }

        const equipas = Array.from({ length: nEquipas }, () => []);
        lista.forEach((nome, i) => equipas[i % nEquipas].push(nome));

        const texto = equipas
            .map((eq, i) => `🔵 *Equipa ${i + 1}:* ${eq.join(', ')}`)
            .join('\n\n');

        await sock.sendMessage(from, {
            text: `⚖️ *Equipas sorteadas (${nEquipas})*\n\n${texto}\n\nBom jogo!${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
