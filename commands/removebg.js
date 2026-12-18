/**
 * Remove o fundo de uma imagem enviada ou citada.
 */
const axios = require('axios');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const config = require('../configuration');
const { footer } = require('../lib/utils');

function formatCommand(command) {
    return `\`${config.prefix}${command}\``;
}

module.exports = {
    nome: 'removebg',
    descricao: 'Remove o fundo de uma imagem',
    categoria: 'multimidia',
    aliases: ['removerfundo'],
    exemplo: `${config.prefix}removebg (respondendo a uma imagem)`,
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const context = msg.message?.extendedTextMessage?.contextInfo;
        const quotedImage = context?.quotedMessage?.imageMessage;
        const image = msg.message?.imageMessage || quotedImage;

        if (!image) {
            return sock.sendMessage(from, {
                text: `🪄 *Remover fundo*\n\nEnvie uma imagem com a legenda ${formatCommand('removebg')} ou responda a uma imagem com esse comando.${footer()}`
            }, { quoted: msg });
        }

        if (image.fileLength && Number(image.fileLength) > 20 * 1024 * 1024) {
            return sock.sendMessage(from, {
                text: `❌ A imagem deve ter no máximo 20 MB.${footer()}`
            }, { quoted: msg });
        }

        await sock.sendMessage(from, {
            text: `🪄 Removendo o fundo da imagem... aguarde.${footer()}`
        }, { quoted: msg });

        try {
            const mediaMessage = quotedImage
                ? {
                    key: {
                        remoteJid: from,
                        fromMe: false,
                        id: context.stanzaId || msg.key.id,
                        participant: context.participant
                    },
                    message: context.quotedMessage
                }
                : msg;
            const buffer = await downloadMediaMessage(mediaMessage, 'buffer', {});
            if (!buffer?.length) throw new Error('não consegui baixar a imagem');

            const form = new FormData();
            form.append('file', new Blob([buffer], {
                type: image.mimetype || 'image/jpeg'
            }), 'imagem');

            const { data } = await axios.post(
                'https://removebg.one/api/predict/v2',
                form,
                {
                    headers: {
                        accept: 'application/json, text/plain, */*',
                        locale: 'en-US',
                        platform: 'PC',
                        product: 'REMOVEBG',
                        Referer: 'https://removebg.one/upload'
                    },
                    timeout: 90000,
                    maxBodyLength: 25 * 1024 * 1024
                }
            );

            const resultUrl = data?.data?.cutoutUrl;
            if (!resultUrl || new URL(resultUrl).protocol !== 'https:') {
                throw new Error('o serviço não devolveu uma imagem processada');
            }

            await sock.sendMessage(from, {
                image: { url: resultUrl },
                caption: `✅ *Fundo removido com sucesso!*${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[REMOVEBG] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Não foi possível remover o fundo: ${error.message}.${footer()}`
            }, { quoted: msg });
        }
    }
};
