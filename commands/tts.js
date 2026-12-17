/**
 * commands/tts.js - Texto em fala (TTS) do CarsaiBot
 *
 * Usa o TTS público do Google Translate (sem necessidade de API key).
 * Gera um áudio MP3 e envia como nota de voz.
 *
 * Uso: !tts Olá mundo | !tts en Hello world
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

// Idiomas suportados (atalhos)
const idiomas = {
    pt: 'pt-BR', en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE',
    it: 'it-IT', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', ru: 'ru-RU',
    ar: 'ar-SA', hi: 'hi-IN', br: 'pt-BR', ptbr: 'pt-BR'
};

module.exports = {
    nome: "tts",
    descricao: "Converte texto em áudio de voz (TTS)",
    categoria: "voz",
    aliases: ["falar", "voz", "say"],
    exemplo: "!tts [idioma] <texto>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args.length) {
            return sock.sendMessage(from, {
                text: `🎙️ *Texto para Voz (TTS)*\n\n*Uso:* ${'!'}tts [idioma] <texto>\n\n*Idiomas:* ${Object.keys(idiomas).join(', ')}\n\n*Exemplos:*\n├ !tts Olá, eu sou o CarsaiBot!\n├ !tts en Hello, I am CarsaiBot!\n└ !tts es Hola, ¿cómo estás?${footer()}`
            }, { quoted: msg });
        }

        let lang = 'pt-BR';
        let texto = args.join(' ');

        // Se o primeiro argumento é um idioma conhecido, consome-o
        const primeiro = args[0].toLowerCase();
        if (idiomas[primeiro]) {
            lang = idiomas[primeiro];
            texto = args.slice(1).join(' ');
        }

        if (!texto.trim()) {
            return sock.sendMessage(from, { text: `❌ Escreva o texto a converter.\nEx: !tts Olá mundo${footer()}` }, { quoted: msg });
        }
        if (texto.length > 800) {
            return sock.sendMessage(from, { text: `❌ Texto muito longo (máx. 800 caracteres). Enviado: ${texto.length}${footer()}` }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: `🎙️ Gerando voz (${lang})... aguarde!` }, { quoted: msg });

        try {
            const chunks = [];
            // O endpoint público aceita ~200 caracteres por pedido; dividimos se preciso
            const partes = [];
            for (let i = 0; i < texto.length; i += 190) {
                partes.push(texto.substring(i, i + 190));
            }

            for (const parte of partes) {
                const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(parte)}&tl=${lang}&client=tw-ob&idx=${chunks.length}`;
                const resp = await axios.get(url, {
                    responseType: 'arraybuffer',
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
                        'Referer': 'https://translate.google.com/'
                    },
                    timeout: 20000
                });
                chunks.push(Buffer.from(resp.data));
            }

            const audio = Buffer.concat(chunks);

            await sock.sendMessage(from, {
                audio,
                mimetype: 'audio/mpeg',
                ptt: true,
                fileName: 'tts-carsaibot.mp3'
            }, { quoted: msg });
        } catch (error) {
            console.error('[TTS] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao gerar a voz: ${error.message}\nTente novamente em alguns segundos.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
