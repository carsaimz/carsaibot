/**
 * commands/grupoinfo.js - Informações do grupo atual
 *
 * Uso: !grupoinfo (apenas dentro de grupos)
 *
 * 🔧 CarsaiBot - CarsaiDev
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'grupoinfo',
    descricao: 'Mostra nome, descrição e membros do grupo',
    categoria: 'grupos',
    aliases: ['groupinfo', 'info grupo'],
    exemplo: '!grupoinfo',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        if (!from.endsWith('@g.us')) {
            return sock.sendMessage(from, {
                text: `❌ Este comando funciona apenas dentro de grupos.${footer()}`
            }, { quoted: msg });
        }
        try {
            const g = await sock.groupMetadata(from);
            const admins = g.participants.filter(p => p.admin).map(p => '@' + p.id.split('@')[0]);
            const dono = g.owner ? '@' + g.owner.split('@')[0] : '—';
            await sock.sendMessage(from, {
                text: `👥 *Informações do grupo*\n\n• Nome: *${g.subject}*\n• Descrição: ${g.desc ? g.desc.slice(0, 200) : '—'}\n• Criado em: ${g.creation ? new Date(g.creation * 1000).toLocaleDateString('pt-PT') : '—'}\n• Dono: ${dono}\n• Membros: *${g.participants.length}*\n• Admins (${admins.length}): ${admins.join(' ') || '—'}\n\nID do grupo:\n\`\`\`\n${from}\n\`\`\`${footer()}`,
                mentions: [...(g.owner ? [g.owner] : []), ...g.participants.filter(p => p.admin).map(p => p.id)],
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
