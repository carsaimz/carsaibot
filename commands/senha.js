/**
 * commands/senha.js - Gerador de senhas seguras
 *
 * Uso: !senha [comprimento]
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const crypto = require('crypto');
const { footer } = require('../lib/utils');

const maiusculas = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const minusculas = 'abcdefghijkmnpqrstuvwxyz';
const numeros = '23456789';
const especiais = '!@#$%&*+-_';

module.exports = {
    nome: "senha",
    descricao: "Gera senhas seguras aleatórias",
    categoria: "utilidades",
    aliases: ["password", "gerarsenha"],
    exemplo: "!senha [comprimento]",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        let comprimento = parseInt(args[0], 10) || 16;

        if (comprimento < 6) comprimento = 6;
        if (comprimento > 64) comprimento = 64;

        const todas = maiusculas + minusculas + numeros + especiais;

        // crypto.randomInt é seguro criptograficamente
        function gerar() {
            let senha = '';
            // Garante ao menos 1 de cada tipo
            senha += maiusculas[crypto.randomInt(maiusculas.length)];
            senha += minusculas[crypto.randomInt(minusculas.length)];
            senha += numeros[crypto.randomInt(numeros.length)];
            senha += especiais[crypto.randomInt(especiais.length)];
            for (let i = senha.length; i < comprimento; i++) {
                senha += todas[crypto.randomInt(todas.length)];
            }
            // Embaralha
            return senha.split('').sort(() => crypto.randomInt(3) - 1).join('');
        }

        const senhas = [gerar(), gerar(), gerar()];

        const forca = comprimento >= 20 ? '🛡️ Muito forte' : comprimento >= 12 ? '🔒 Forte' : '🔓 Razoável';

        await sock.sendMessage(from, {
            text: `🔐 *Gerador de Senhas*\n\n*Senhas geradas (${comprimento} caracteres):*\n├ ${senhas[0]}\n├ ${senhas[1]}\n└ ${senhas[2]}\n\n💪 *Força:* ${forca}\n\n⚠️ Guarde em local seguro. Ninguém (nem o bot) guarda estas senhas!${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
