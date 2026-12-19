/**
 * commands/citacao.js - Citações célebres (API pública: dummyjson.com/quotes)
 *
 * Uso:
 *   !citacao          — citação aleatória (EN + PT aproximado se possível)
 *   !citacao <autor>  — procura por autor (dummyjson: limitado; aleatória se falhar)
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'citacao',
    descricao: 'Citação célebre aleatória',
    categoria: 'diversao',
    aliases: ['quote', 'citacoes', 'citação'],
    exemplo: '!citacao',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://dummyjson.com/quotes/random');
            await sock.sendMessage(from, {
                text: `💬 *Citação*\n\n"${d?.quote || '…'}"\n\n— *${d?.author || 'Desconhecido'}*${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao buscar citação: ${e.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
