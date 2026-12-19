/**
 * Exibe informações públicas de faixas do Spotify sem descarregar áudio.
 */
const axios = require('axios');
const config = require('../configuration');
const { footer } = require('../lib/utils');

function formatCommand(command) {
    return `\`${config.prefix}${command}\``;
}

module.exports = {
    nome: 'spotify',
    descricao: 'Mostra informações públicas de uma faixa do Spotify',
    categoria: "download",
    aliases: ['spoti'],
    exemplo: `${config.prefix}spotify https://open.spotify.com/track/ID`,
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        if (!args[0]) {
            return sock.sendMessage(from, {
                text: `🎵 *Informações do Spotify*\n\n📌 *Uso:* ${formatCommand('spotify <link da faixa>')}\n\n` +
                    `💡 *Exemplo:* ${formatCommand('spotify https://open.spotify.com/track/ID')}\n\n` +
                    `O comando mostra os dados públicos da faixa e o link para ouvi-la no Spotify.${footer()}`
            }, { quoted: msg });
        }

        let trackUrl;
        try {
            trackUrl = new URL(args[0]);
        } catch {
            return sock.sendMessage(from, {
                text: `❌ Envie um link válido de uma faixa do Spotify.${footer()}`
            }, { quoted: msg });
        }

        if (trackUrl.protocol !== 'https:' ||
            trackUrl.hostname !== 'open.spotify.com' ||
            !trackUrl.pathname.split('/').includes('track')) {
            return sock.sendMessage(from, {
                text: `❌ O link deve apontar para uma faixa em open.spotify.com.${footer()}`
            }, { quoted: msg });
        }

        try {
            const { data } = await axios.get('https://open.spotify.com/oembed', {
                params: { url: trackUrl.toString() },
                timeout: 15000
            });
            if (!data?.title || !data?.provider_name) {
                throw new Error('não foi possível encontrar os dados públicos dessa faixa');
            }

            const text = `🎵 *Faixa do Spotify*\n\n` +
                `📌 *Título:* ${data.title}\n` +
                `🎤 *Artista:* ${data.provider_name}\n` +
                `🔗 *Ouvir:* ${trackUrl.toString()}${footer()}`;
            if (data.thumbnail_url && new URL(data.thumbnail_url).protocol === 'https:') {
                await sock.sendMessage(from, {
                    image: { url: data.thumbnail_url },
                    caption: text
                }, { quoted: msg });
            } else {
                await sock.sendMessage(from, { text }, { quoted: msg });
            }
        } catch (error) {
            console.error('[SPOTIFY] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Não foi possível obter as informações da faixa: ${error.message}.${footer()}`
            }, { quoted: msg });
        }
    }
};
