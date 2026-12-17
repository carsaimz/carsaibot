/**
 * commands/roubar.js - "Rouba" uma figurinha criando uma nova com o
 * nome do pacote que você escolher (take/watermark).
 *
 * Uso: !roubar <nome do pacote> (respondendo a uma figurinha)
 *      !roubar                  -> usa "CarsaiBot Stickers" como pacote
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { footer } = require('../lib/utils');
const config = require('../configuration');

module.exports = {
    nome: "roubar",
    descricao: "Cria figurinha com seu nome no pacote (take)",
    categoria: "figurinhas",
    aliases: ["take", "wm", "pack", "robar"],
    exemplo: "!roubar <nome do pacote>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        const ctx = msg.message?.extendedTextMessage?.contextInfo;
        const stikDireto = msg.message.stickerMessage;
        const stikCitado = ctx?.quotedMessage?.stickerMessage;

        if (!stikDireto && !stikCitado) {
            return sock.sendMessage(from, {
                text: `🎭 *Roubar Figurinha*\n\n*Como usar:*\n1. Marque/responda uma figurinha\n2. Envie ${'!'}roubar <nome do pacote>\n\n*Exemplo:*\n!roubar Minhas Figurinhas\n\nSe não enviar nome, uso o pacote padrão do bot.${footer()}`
            }, { quoted: msg });
        }

        const packName = args.length ? args.join(' ') : `${config.botName} • CarsaiDev`;

        try {
            let mediaMsg = msg;
            if (stikCitado) {
                mediaMsg = {
                    key: { remoteJid: from, fromMe: false, id: ctx.stanzaId || msg.key.id, participant: ctx.participant },
                    message: ctx.quotedMessage
                };
            }

            const media = await downloadMediaMessage(mediaMsg, 'buffer', {});
            if (!media) throw new Error('não consegui baixar a figurinha');

            await sock.sendMessage(from, {
                sticker: media,
                mimetype: stikCitado ? ctx.quotedMessage.stickerMessage.mimetype : msg.message.stickerMessage.mimetype,
                packname: packName,
                author: `${config.ownerName} • CarsaiDev`
            }, { quoted: msg });
        } catch (error) {
            console.error('[ROUBAR] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao criar figurinha: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
