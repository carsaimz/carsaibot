/**
 * commands/fusos.js - Hora em várias cidades do mundo
 *
 * Uso: !fusos
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const config = require('../configuration');

const CIDADES = [
    ['Maputo', 'Africa/Maputo'], ['Lisboa', 'Europe/Lisbon'], ['Luanda', 'Africa/Luanda'],
    ['Brasília', 'America/Sao_Paulo'], ['Nova Iorque', 'America/New_York'],
    ['Londres', 'Europe/London'], ['Dubai', 'Asia/Dubai'], ['Tóquio', 'Asia/Tokyo'],
    ['Sydney', 'Australia/Sydney'], ['Paris', 'Europe/Paris'],
];

module.exports = {
    nome: 'fusos',
    descricao: 'Hora atual em 10 cidades do mundo',
    categoria: 'utilidades',
    aliases: ['horariomundo', 'worldclock'],
    exemplo: '!fusos',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const agora = new Date();
        const linhas = CIDADES.map(([nome, tz]) => {
            const hora = agora.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: tz });
            const dia = agora.toLocaleDateString('pt-PT', { weekday: 'short', timeZone: tz });
            return `🌍 *${nome}:* ${hora} (${dia})`;
        }).join('\n');
        await sock.sendMessage(from, {
            text: `🕐 *Hora no mundo* (agora)\n\n${linhas}\n\nFuso do bot: *${config.timezone}* — use !horario${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
