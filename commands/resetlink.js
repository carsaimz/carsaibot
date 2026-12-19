/**
 * commands/resetlink.js - Reinicia o link de convite do grupo (admin)
 *
 * Uso: !resetlink
 *
 * 🔧 CarsaiBot - CarsaiDev
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');

module.exports = {
    nome: 'resetlink',
    descricao: 'Gera novo link de convite (invalida o antigo) — admin',
    categoria: 'grupos',
    aliases: ['resetinvite', 'novolink'],
    exemplo: '!resetlink',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        if (!from.endsWith('@g.us')) return;
        try {
            const g = await sock.groupMetadata(from);
            const sender = msg.key.participant || from;
            const isAdmin = g.participants.some(p => p.id === sender && p.admin);
            if (!isAdmin && !owners.isOwner(sender)) {
                return sock.sendMessage(from, { text: '❌ Apenas administradores podem reiniciar o link.' }, { quoted: msg });
            }
            const novo = await sock.groupRevokeInvite(from);
            await sock.sendMessage(from, {
                text: `🔄 *Link de convite reiniciado!*\n\nO link antigo deixou de funcionar.\n\nNovo link:\nhttps://chat.whatsapp.com/${novo}${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
