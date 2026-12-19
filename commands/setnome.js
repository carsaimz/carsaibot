/**
 * commands/setnome.js - Muda o nome do grupo (admin)
 *
 * Uso: !setnome <novo nome>
 *
 * 🔧 CarsaiBot - CarsaiDev
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');

module.exports = {
    nome: 'setnome',
    descricao: 'Altera o nome do grupo (admin)',
    categoria: 'grupos',
    aliases: ['setgroupname', 'nomegrupo'],
    exemplo: '!setnome Família Carsai 🎉',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        if (!from.endsWith('@g.us')) return;
        const novoNome = args.join(' ').trim();
        if (!novoNome) {
            return sock.sendMessage(from, { text: `❌ Uso: *!setnome <novo nome>*${footer()}` }, { quoted: msg });
        }
        if (novoNome.length > 60) {
            return sock.sendMessage(from, { text: `❌ Nome muito longo (máx. 60 caracteres).${footer()}` }, { quoted: msg });
        }
        try {
            const g = await sock.groupMetadata(from);
            const sender = msg.key.participant || from;
            const isAdmin = g.participants.some(p => p.id === sender && p.admin);
            if (!isAdmin && !owners.isOwner(sender)) {
                return sock.sendMessage(from, { text: '❌ Apenas administradores podem mudar o nome do grupo.' }, { quoted: msg });
            }
            await sock.groupUpdateSubject(from, novoNome);
            await sock.sendMessage(from, { text: `✅ Nome do grupo alterado para:\n*${novoNome}*${footer()}` }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro ao mudar o nome: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
