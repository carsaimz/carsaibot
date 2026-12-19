/**
 * commands/hash.js - Hash MD5/SHA-1/SHA-256 de um texto (local)
 *
 * Uso: !hash <texto>          — SHA-256
 *      !hash md5 <texto>      — MD5
 *      !hash sha1 <texto>     — SHA-1
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const crypto = require('crypto');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'hash',
    descricao: 'Gera hash (SHA-256/MD5/SHA-1) de um texto',
    categoria: 'utilidades',
    aliases: ['sha256', 'md5'],
    exemplo: '!hash ola mundo',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        let algoritmo = 'sha256';
        let texto = args.join(' ');
        const sub = (args[0] || '').toLowerCase();
        if (['md5', 'sha1', 'sha256'].includes(sub)) {
            algoritmo = sub;
            texto = args.slice(1).join(' ');
        }
        if (!texto) {
            return sock.sendMessage(from, {
                text: `🔒 *Gerador de hash*\n\nUso: *!hash <texto>* (SHA-256)\n*!hash md5 <texto>*\n*!hash sha1 <texto>*${footer()}`
            }, { quoted: msg });
        }
        const h = crypto.createHash(algoritmo).update(texto, 'utf8').digest('hex');
        await sock.sendMessage(from, {
            text: `🔒 *Hash ${algoritmo.toUpperCase()}*\n\nEntrada: "${texto.slice(0, 60)}"\n\n\`\`\`\n${h}\n\`\`\`${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
