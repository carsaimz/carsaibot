/**
 * commands/base64.js - Codifica/decodifica Base64
 *
 * Uso: !base64 <texto>            -> codifica
 *      !base64 decod <b64>       -> decodifica
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: "base64",
    descricao: "Codifica ou decodifica Base64",
    categoria: "conversao",
    aliases: ["b64"],
    exemplo: "!base64 <texto> | !base64 decod <código>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args.length) {
            return sock.sendMessage(from, {
                text: `🔐 *Base64 Encoder/Decoder*\n\n*Uso:*\n├ ${'!'}base64 <texto> → codificar\n└ ${'!'}base64 decod <código> → decodificar\n\n*Exemplos:*\n├ !base64 Olá CarsaiBot\n└ !base64 decod T2zDoSBDYXJzYWlCb3Q=${footer()}`
            }, { quoted: msg });
        }

        try {
            if (args[0].toLowerCase() === 'decod' || args[0].toLowerCase() === 'decode') {
                const codigo = args.slice(1).join(' ');
                if (!codigo) {
                    return sock.sendMessage(from, { text: `❌ Forneça o código Base64 para decodificar.${footer()}` }, { quoted: msg });
                }
                const decodificado = Buffer.from(codigo, 'base64').toString('utf-8');
                if (!decodificado || /[\uFFFD]/.test(decodificado)) {
                    throw new Error('o código não parece ser Base64 de texto válido');
                }
                await sock.sendMessage(from, {
                    text: `🔓 *Decodificado:*\n\n${decodificado}${footer()}`
                }, { quoted: msg });
            } else {
                const texto = args.join(' ');
                const codificado = Buffer.from(texto, 'utf-8').toString('base64');
                await sock.sendMessage(from, {
                    text: `🔒 *Codificado em Base64:*\n\n${codificado}${footer()}`
                }, { quoted: msg });
            }
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
