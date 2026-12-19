/**
 * commands/astronautas.js - Quem está agora no espaço (API: open-notify.org)
 *
 * Uso: !astronautas
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'astronautas',
    descricao: 'Astronautas que estão neste momento no espaço',
    categoria: 'ciencia',
    aliases: ['noespaco', 'cosmonautas'],
    exemplo: '!astronautas',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('http://api.open-notify.org/astros.json');
            const pessoas = Array.isArray(d?.people) ? d.people : [];
            const porCraft = {};
            pessoas.forEach(p => { (porCraft[p.craft] = porCraft[p.craft] || []).push(p.name); });
            const lista = Object.entries(porCraft)
                .map(([craft, nomes]) => `🚀 *${craft}* (${nomes.length}):\n${nomes.map(n => `• ${n}`).join('\n')}`)
                .join('\n\n');
            await sock.sendMessage(from, {
                text: `👨‍🚀 *${d?.number ?? pessoas.length} pessoas no espaço agora*\n\n${lista || '(sem dados)'}\n\n💡 Desde 2000, a ISS está sempre habitada!${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
