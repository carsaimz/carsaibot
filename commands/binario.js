/**
 * commands/binario.js - Converte texto <-> binário (local)
 *
 * Uso:
 *   !binario <texto>          — texto -> binário
 *   !binario 01001000 01101001 — binário -> texto
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

function textoParaBinario(t) {
    return [...t].map(c => c.codePointAt(0).toString(2).padStart(8, '0')).join(' ');
}

function binarioParaTexto(t) {
    const grupos = t.trim().split(/\s+/);
    const bytes = grupos.map(g => parseInt(g, 2)).filter(n => !isNaN(n));
    return Buffer.from(bytes).toString('utf8');
}

module.exports = {
    nome: 'binario',
    descricao: 'Converte texto para binário e vice-versa',
    categoria: 'utilidades',
    aliases: ['binary', 'base2'],
    exemplo: '!binario ola',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const entrada = args.join(' ');
        if (!entrada) {
            return sock.sendMessage(from, {
                text: `💾 *Texto <-> Binário*\n\nUso:\n• *!binario <texto>* — para binário\n• *!binario 01001000 01101001* — para texto${footer()}`
            }, { quoted: msg });
        }
        const eBinario = /^[01\s]+$/.test(entrada);
        const resultado = eBinario ? binarioParaTexto(entrada) : textoParaBinario(entrada);
        if (resultado.length > 1500) {
            return sock.sendMessage(from, { text: `❌ Resultado muito longo (máx. ~180 caracteres de texto).${footer()}` }, { quoted: msg });
        }
        await sock.sendMessage(from, {
            text: `💾 *${eBinario ? 'Binário → Texto' : 'Texto → Binário'}*\n\n\`\`\`\n${resultado}\n\`\`\`${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
