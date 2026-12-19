/**
 * commands/apagar.js - Apaga a mensagem respondida (se for do bot ou o autor permitir)
 *
 * Uso: responda uma mensagem do bot com !apagar
 *
 * 🔧 CarsaiBot - CarsaiDev
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');

module.exports = {
    nome: 'apagar',
    descricao: 'Apaga a mensagem respondida (do bot, ou de qualquer um se for dono)',
    categoria: 'grupos',
    aliases: ['delete', 'del'],
    exemplo: 'responder uma mensagem com !apagar',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const alvo = msg.message?.extendedTextMessage?.contextInfo?.stanzaId;
        const autorAlvo = msg.message?.extendedTextMessage?.contextInfo?.participant;
        if (!alvo) {
            return sock.sendMessage(from, {
                text: `🗑️ *Apagar mensagem*\n\nResponda (cite) uma mensagem do bot com *!apagar*.\nDonos podem apagar mensagens de qualquer pessoa.${footer()}`
            }, { quoted: msg });
        }
        const sender = msg.key.participant || from;
        const eMensagemDoBot = autorAlvo && sock.user && autorAlvo.startsWith(sock.user.id.split(':')[0]);
        if (!eMensagemDoBot && !owners.isOwner(sender)) {
            return sock.sendMessage(from, {
                text: '❌ Só posso apagar mensagens minhas — ou mensagens de outros se você for dono do bot.'
            }, { quoted: msg });
        }
        try {
            await sock.sendMessage(from, { delete: { remoteJid: from, fromMe: eMensagemDoBot, id: alvo, participant: autorAlvo } });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Não consegui apagar: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
