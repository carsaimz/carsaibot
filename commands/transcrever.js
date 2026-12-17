/**
 * commands/transcrever.js - STT: transcreve nota de voz em texto
 *
 * Usa o serviço de reconhecimento de voz do Chromium/Google (mesma API
 * usada pelo Chrome para ditado). Responda a uma nota de voz com
 * !transcrever e o bot devolve o texto falado.
 *
 * Uso: !transcrever (respondendo a um áudio)
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { footer } = require('../lib/utils');
const config = require('../configuration');

module.exports = {
    nome: "transcrever",
    descricao: "Transcreve nota de voz em texto (STT)",
    categoria: "voz",
    aliases: ["stt", "transcricao", "transcribe"],
    exemplo: "!transcrever (respondendo a um áudio)",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        // O áudio pode estar na mensagem respondida ou na própria mensagem
        const ctx = msg.message?.extendedTextMessage?.contextInfo;
        const temAudioDireto = msg.message.audioMessage;
        const temAudioCitado = ctx?.quotedMessage?.audioMessage;

        if (!temAudioDireto && !temAudioCitado) {
            return sock.sendMessage(from, {
                text: `🎙️ *Transcritor de Voz (STT)*\n\n*Como usar:*\n1. Envie uma nota de voz\n2. Responda à nota com ${'!'}transcrever\n\nO bot devolve o texto do que foi falado.${footer()}`
            }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: "⏳ Ouvindo e transcrevendo o áudio... aguarde!" }, { quoted: msg });

        try {
            // Se o áudio foi citado, reconstroi a mensagem para o downloader
            let mediaMsg = msg;
            if (temAudioCitado) {
                mediaMsg = {
                    key: {
                        remoteJid: from,
                        fromMe: false,
                        id: ctx.stanzaId || msg.key.id,
                        participant: ctx.participant
                    },
                    message: ctx.quotedMessage
                };
            }

            const media = await downloadMediaMessage(mediaMsg, 'buffer', {});
            if (!media) {
                return sock.sendMessage(from, { text: `❌ Não consegui baixar o áudio. Tente novamente.${footer()}` }, { quoted: msg });
            }

            const duracaoSegundos = temAudioDireto
                ? msg.message.audioMessage.seconds
                : ctx.quotedMessage.audioMessage.seconds;
            const duracaoMs = Math.min((duracaoSegundos || 30) * 1000, 60000);

            const url = `https://www.google.com/speech-api/v2/recognize?client=chromium&lang=pt-BR&key=${config.speechApiKey}`;
            const resp = await axios.post(url, media, {
                headers: {
                    'Content-Type': temAudioDireto || temAudioCitado
                        ? (ctx?.quotedMessage?.audioMessage?.mimetype || 'audio/ogg; codecs=opus')
                        : 'audio/ogg; codecs=opus'
                },
                timeout: 30000
            });

            // A resposta vem em várias linhas JSON; pegamos a que tem resultado
            const linhas = String(resp.data).split('\n').filter(Boolean);
            let texto = '';
            for (const linha of linhas) {
                try {
                    const obj = JSON.parse(linha);
                    const alt = obj.result?.[0]?.alternative?.[0];
                    if (alt && alt.transcript) texto = alt.transcript;
                } catch (_) { /* linha parcial do stream, ignora */ }
            }

            if (!texto.trim()) {
                return sock.sendMessage(from, {
                    text: `🤷 Não consegui entender o áudio. Fale mais claro e perto do microfone, ou o áudio pode estar vazio.${footer()}`
                }, { quoted: msg });
            }

            await sock.sendMessage(from, {
                text: `📝 *Transcrição:*\n\n💬 "${texto}"\n\n⏱️ Duração: ${Math.round(duracaoMs / 1000)}s${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[STT] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro na transcrição: ${error.message}\nO serviço pode estar indisponível. Tente de novo em alguns minutos.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
