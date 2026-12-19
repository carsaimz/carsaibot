/**
 * commands/morse.js - Converte texto <-> código Morse (local)
 *
 * Uso:
 *   !morse <texto>                    — texto -> Morse
 *   !morse .-.. --- -.. . / --- .-.. .-  — Morse -> texto
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const TABELA = {
    a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....',
    i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.',
    q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-',
    y: '-.--', z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
    '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.', '-': '-....-',
};

const INVERSO = Object.fromEntries(Object.entries(TABELA).map(([k, v]) => [v, k]));

module.exports = {
    nome: 'morse',
    descricao: 'Converte texto para código Morse e vice-versa',
    categoria: 'utilidades',
    aliases: ['codigo morse'],
    exemplo: '!morse socorro',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const entrada = args.join(' ').trim();
        if (!entrada) {
            return sock.sendMessage(from, {
                text: `📡 *Texto <-> Morse*\n\nUso:\n• *!morse <texto>* — para Morse\n• *!morse .-.. --- .-..* — para texto${footer()}`
            }, { quoted: msg });
        }
        const eMorse = /^[.\-/\s]+$/.test(entrada);
        let resultado;
        if (eMorse) {
            resultado = entrada.split('/').map(palavra =>
                palavra.trim().split(/\s+/).map(c => INVERSO[c] || '?').join('')
            ).join(' ');
        } else {
            resultado = entrada.toLowerCase().split('').map(c => {
                if (c === ' ') return '/';
                return TABELA[c] || '';
            }).filter(Boolean).join(' ');
        }
        if (resultado.length > 1200) {
            return sock.sendMessage(from, { text: `❌ Resultado muito longo.${footer()}` }, { quoted: msg });
        }
        await sock.sendMessage(from, {
            text: `📡 *${eMorse ? 'Morse → Texto' : 'Texto → Morse'}*\n\n\`\`\`\n${resultado}\n\`\`\`\n\nSOS = ... --- ...${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
