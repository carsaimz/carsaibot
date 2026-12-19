/**
 * commands/lancamento.js - Próximos lançamentos espaciais (API: thespacedevs.com)
 *
 * Uso: !lancamento
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'lancamento',
    descricao: 'Próximos lançamentos de foguetões do mundo',
    categoria: 'ciencia',
    aliases: ['foguete', 'launch', 'lançamento'],
    exemplo: '!lancamento',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=3&mode=list', {
                headers: { 'User-Agent': 'CarsaiBot/0.1.0' },
            });
            const itens = (d?.results || []).slice(0, 3);
            if (!itens.length) throw new Error('sem lançamentos na resposta');
            const lista = itens.map(l => {
                const data = l.net ? new Date(l.net).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Maputo' }) : 'data a confirmar';
                return `🚀 *${l.name || 'Foguetão'}*\n📅 ${data} (hora de Maputo)\n📍 ${l.pad?.location?.name || 'local não divulgado'}`;
            }).join('\n\n');
            await sock.sendMessage(from, {
                text: `🌌 *Próximos lançamentos espaciais*\n\n${lista}\n\nFonte: thespacedevs.com${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
