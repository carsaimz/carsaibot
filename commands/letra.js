/**
 * commands/letra.js - Letras de músicas (API pública: LRCLIB - lrclib.net)
 *
 * Uso: !letra <artista>; <música>
 *   ex: !letra Coldplay; Yellow
 *
 * LRCLIB é uma base aberta de letras sincronizadas, sem chave de API.
 * Nota: envia a letra completa em texto (sem sincronização).
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');
const config = require('../configuration');

module.exports = {
    nome: "letra",
    descricao: "Procura a letra de uma música (artista; música)",
    categoria: "musica",
    aliases: ["lyrics", "letras", "lirica"],
    exemplo: "!letra Coldplay; Yellow",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        const entrada = args.join(' ');
        if (!entrada.includes(';') || entrada.length < 3) {
            return sock.sendMessage(from, {
                text: `🎵 *Letras de Músicas*\n\n*Uso:* !letra <artista>; <música>\n\n*Exemplos:*\n• !letra Coldplay; Yellow\n• !letra Yasmine; Amor\n• !letra AKA; Fela in Versace\n\n💡 Use o ponto e vírgula (;) para separar artista e música.${footer()}`
            }, { quoted: msg });
        }

        const [artista, musica] = entrada.split(';').map(s => s.trim()).filter(Boolean);
        if (!artista || !musica) {
            return sock.sendMessage(from, { text: `❌ Formato: !letra <artista>; <música> — ex: !letra Coldplay; Yellow${footer()}` }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: `🎵 A procurar a letra de *${musica}* — ${artista}...` }, { quoted: msg });

        try {
            const resp = await axios.get('https://lrclib.net/api/search', {
                params: { artist_name: artista, track_name: musica },
                timeout: 20000,
                headers: { 'User-Agent': `${config.botName}/${config.versao} (https://github.com/carsaimz/carsaibot)` }
            });

            const resultados = resp.data || [];
            const escolhida = resultados.find(r => r.plainLyrics && r.plainLyrics.trim()) || resultados[0];
            if (!escolhida || !escolhida.plainLyrics) {
                return sock.sendMessage(from, {
                    text: `❌ Não encontrei a letra de *${musica}* (${artista}).\n💡 Verifique o nome ou tente outro artista.${footer()}`
                }, { quoted: msg });
            }

            let letra = escolhida.plainLyrics.trim();
            // WhatsApp limita mensagens; corta com elegância
            let aviso = '';
            if (letra.length > 3500) {
                letra = letra.slice(0, 3500) + '\n\n… (letra cortada)';
                aviso = '\n\n✂️ *Letra muito longa — mostrando o início.*';
            }

            const texto = `🎵 *${escolhida.trackName}*\n🎤 ${escolhida.artistName}\n\n${letra}\n\n🛰️ Fonte: LRCLIB (lrclib.net)${aviso}${footer()}`;
            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            console.error('[LETRA] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao procurar a letra: ${error.message}\n💡 Tente de novo em alguns segundos.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
