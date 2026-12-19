/**
 * commands/manga.js - Busca mangás (API pública GraphQL: AniList)
 *
 * Uso: !manga naruto
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

const CONSULTA = `
query ($busca: String) {
  Media(search: $busca, type: MANGA) {
    title { romaji english }
    chapters volumes
    status
    averageScore
    genres
    description(asHtml: false)
    siteUrl
    coverImage { large }
  }
}`;

module.exports = {
    nome: 'manga',
    descricao: 'Busca um mangá (AniList) com capa e ficha',
    categoria: 'pesquisa',
    aliases: ['mangas', 'anilist manga'],
    exemplo: '!manga naruto',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const busca = args.join(' ');
        if (!busca) {
            return sock.sendMessage(from, {
                text: `📚 *Busca de mangá*\n\nUso: *!manga <nome>*\nEx: !manga naruto | !manga one piece${footer()}`
            }, { quoted: msg });
        }
        try {
            const r = await axios.post('https://graphql.anilist.co', { query: CONSULTA, variables: { busca } }, {
                timeout: 20000,
                headers: { 'Content-Type': 'application/json', 'User-Agent': 'CarsaiBot/0.1.0' },
            });
            const m = r.data?.data?.Media;
            if (!m) throw new Error('mangá não encontrado');

            const status = { FINISHED: 'Concluído', RELEASING: 'A publicar', NOT_YET_RELEASED: 'Ainda não lançado', CANCELLED: 'Cancelado', HIATUS: 'Em pausa' };
            const desc = String(m.description || '').replace(/<[^>]*>/g, '').replace(/\n/g, ' ').slice(0, 350);

            let caption = `📚 *${m.title?.english || m.title?.romaji}*\n\n` +
                `• Capítulos: ${m.chapters ?? '?'} | Volumes: ${m.volumes ?? '?'}\n` +
                `• Estado: ${status[m.status] || m.status}\n` +
                `• Nota: ${m.averageScore ?? '—'}/100\n` +
                `• Géneros: ${(m.genres || []).join(', ') || '—'}\n\n` +
                `📝 ${desc}…\n\n` +
                (m.siteUrl ? `🔗 ${m.siteUrl}\n\n` : '') +
                `Fonte: AniList${footer()}`;

            if (m.coverImage?.large) {
                try {
                    const img = await axios.get(m.coverImage.large, { responseType: 'arraybuffer', timeout: 20000 });
                    return await sock.sendMessage(from, { image: Buffer.from(img.data), caption }, { quoted: msg });
                } catch (_) { /* texto */ }
            }
            await sock.sendMessage(from, { text: caption }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
