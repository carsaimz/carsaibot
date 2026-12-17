/**
 * commands/broadcast.js - Broadcast para todos os grupos (apenas dono)
 *
 * Proteção anti-ban: usa broadcastWithDelay (lib/queue.js) com atraso
 * de 3-4s entre cada grupo, simulando envio humano.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const config = require('../configuration');
const { broadcastWithDelay } = require('../lib/queue');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "broadcast",
    descricao: "Envia mensagem para todos os grupos (apenas dono)",
    categoria: "dono",
    aliases: ["bc", "anunciar"],
    exemplo: "!broadcast <mensagem>",
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;
        const sender = msg.key.participant || fromJid;
        const senderNumber = sender.split('@')[0];
        const ownerNumber = String(config.ownerNumber).replace(/[^0-9]/g, '');

        if (senderNumber !== ownerNumber) {
            return sock.sendMessage(fromJid, { text: `❌ Comando restrito ao dono do bot.${footer()}` }, { quoted: msg });
        }

        if (!commandArgs[0]) {
            return sock.sendMessage(fromJid, { text: `❌ Digite a mensagem para broadcast.\n*Exemplo:* !broadcast Manutenção hoje às 22h${footer()}` }, { quoted: msg });
        }

        const mensagem = commandArgs.join(' ');
        const grupos = await sock.groupFetchAllParticipating();
        const total = Object.keys(grupos).length;

        if (total === 0) {
            return sock.sendMessage(fromJid, { text: `❌ O bot não está em nenhum grupo.${footer()}` }, { quoted: msg });
        }

        await sock.sendMessage(fromJid, {
            text: `📢 *Iniciando Broadcast (modo anti-ban)*\n\n📝 *Mensagem:* ${mensagem}\n📊 *Grupos:* ${total}\n⏳ *Atraso:* ~4s entre grupos\n\n💡 Este processo é lento de propósito, para proteger sua conta de banimentos!${footer()}`
        }, { quoted: msg });

        const resultado = await broadcastWithDelay(
            sock,
            Object.keys(grupos),
            {
                text: `📢 *Broadcast do ${config.botName}*\n\n${mensagem}\n\n_Mensagem automática do dono • CarsaiDev_`
            },
            3500
        );

        await sock.sendMessage(fromJid, {
            text: `✅ *Broadcast Concluído*\n\n📊 *Resultado:*\n✅ Sucesso: ${resultado.enviados}\n❌ Falhas: ${resultado.falhas}\n📈 Total: ${total}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
