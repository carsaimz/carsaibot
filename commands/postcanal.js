/**
 * commands/postcanal.js - Publica nos Canais (newsletter) registados (dono)
 *
 * O bot só publica em canais em que é ADMIN. Envio anti-ban: atraso de
 * 5-10s entre cada canal (usa a fila global de envio).
 *
 * Uso: !postcanal <texto>
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const config = require('../configuration');
const { broadcastWithDelay } = require('../lib/queue');
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');
const channels = require('../lib/channels');

module.exports = {
    nome: "postcanal",
    descricao: "Publica mensagem nos canais registados (apenas dono)",
    categoria: "dono",
    aliases: ["publicarcanal", "postarcanal"],
    exemplo: "!postcanal Novo video no canal! Confira já.",
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const altSender = msg.senderPn || '';

        if (!owners.isOwner(sender, altSender)) {
            return sock.sendMessage(from, { text: `❌ Comando restrito ao dono do bot.${footer()}` }, { quoted: msg });
        }

        if (!commandArgs[0]) {
            return sock.sendMessage(from, {
                text: `❌ Digite a mensagem para publicar.\n\n*Exemplo:* !postcanal Novidades do CarsaiBot!${footer()}`
            }, { quoted: msg });
        }

        const canais = channels.lerCanais();
        if (canais.length === 0) {
            return sock.sendMessage(from, {
                text: `❌ Nenhum canal registado.\n\nUse *!canais add <JID>* primeiro (veja *!id* para descobrir o JID).${footer()}`
            }, { quoted: msg });
        }

        const mensagem = commandArgs.join(' ');

        await sock.sendMessage(from, {
            text: `📢 *Publicando em ${canais.length} canal(is)...*\n\n⏳ Atraso anti-ban entre canais. Aguarde o relatório final.${footer()}`
        }, { quoted: msg });

        const resultado = await broadcastWithDelay(
            sock,
            canais,
            { text: `📢 ${mensagem}\n\n_${config.botName} • CarsaiDev_` },
            6000
        );

        await sock.sendMessage(from, {
            text: `✅ *Publicação concluída*\n\n✅ Sucesso: ${resultado.enviados}\n❌ Falhas: ${resultado.falhas}\n📊 Total: ${canais.length}\n\n⚠️ Falhas normalmente indicam que o bot não é admin naquele canal.${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
