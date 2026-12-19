/**
 * commands/nomes.js - Sugestões de nomes (por género e origem)
 *
 * Uso:
 *   !nomes                — um nome aleatório
 *   !nomes menino|menina  — por género
 *   !nomes lista          — 10 nomes de uma vez
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const MENINOS = ['Carimo', 'Ismael', 'Amin', 'Zaino', 'Tauzan', 'Kito', 'Esperança', 'Firmino', 'Jamil', 'Rashid', 'Hilário', 'Nkosi', 'Sunguti', 'Adilson', 'Yusuf', 'Ibrahimo', 'Nelson', 'Cremildo', 'Fadil', 'Sabão'];
const MENINAS = ['Amina', 'Zainabo', 'Safira', 'Nuna', 'Ezília', 'Carlitos', 'Madalena', 'Irina', 'Fatima', 'Roda', 'Esperança', 'Salma', 'Nhola', 'Assa', 'Liliana', 'Yara', 'Kenza', 'Amira', 'Naila', 'Selma'];

module.exports = {
    nome: 'nomes',
    descricao: 'Sugestões de nomes (menino/menina)',
    categoria: 'diversao',
    aliases: ['nome', 'nomes bebe'],
    exemplo: '!nomes menina',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const sub = (args[0] || '').toLowerCase();

        let lista;
        if (sub.startsWith('menino') || sub === 'boy' || sub === 'm') lista = MENINOS;
        else if (sub.startsWith('menina') || sub === 'girl' || sub === 'f') lista = MENINAS;
        else lista = [...MENINOS, ...MENINAS];

        if (sub === 'lista') {
            const dez = [];
            while (dez.length < 10 && dez.length < lista.length) {
                const n = aleatorio(lista);
                if (!dez.includes(n)) dez.push(n);
            }
            return sock.sendMessage(from, {
                text: `👶 *10 sugestões de nomes:*\n\n${dez.map((n, i) => `${i + 1}. ${n}`).join('\n')}${footer()}`
            }, { quoted: msg });
        }

        await sock.sendMessage(from, {
            text: `👶 *Sugestão de nome:*\n\n✨ *${aleatorio(lista)}*\n\n💡 Género: use !nomes menino ou !nomes menina | 10 de uma vez: !nomes lista${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
