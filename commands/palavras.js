/**
 * commands/palavras.js - Conta caracteres, palavras e linhas de um texto
 *
 * Uso: !contar <texto>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'palavras',
    descricao: 'Conta caracteres, palavras e linhas de um texto',
    categoria: 'utilidades',
    aliases: ['contar texto', 'count'],
    exemplo: '!palavras o rato roeu a roupa',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const texto = args.join(' ');
        if (!texto) {
            return sock.sendMessage(from, {
                text: `🔢 *Contador de texto*\n\nUso: *!palavras <texto>*\nEx: !palavras o rato roeu a roupa${footer()}`
            }, { quoted: msg });
        }
        const palavras = texto.trim().split(/\s+/).filter(Boolean).length;
        const linhas = texto.split('\n').length;
        const semEspaco = texto.replace(/\s/g, '').length;
        await sock.sendMessage(from, {
            text: `🔢 *Análise do texto*\n\n• Caracteres (com espaços): ${texto.length}\n• Caracteres (sem espaços): ${semEspaco}\n• Palavras: *${palavras}*\n• Linhas: ${linhas}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
