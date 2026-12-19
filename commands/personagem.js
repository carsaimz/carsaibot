/**
 * commands/personagem.js - Busca personagens de anime/mangá (API: AniList)
 *
 * Uso: !personagem luffy
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

const CONSULTA = `
query ($busca: String) {
  Character(search: $busca) {
    name { full native }
    favourites
    media(perPage: 1, sort: POPULARITY_DESC) {
      nodes { title { romaji english } type }
    }
    description(asHtml: false)
    image { large }
    siteUrl
  }
}`;

module.exports = {
    nome: 'personagem',
    descricao: 'Ficha de um personagem de anime/mangá',
    categoria: 'pesquisa',
    aliases: ['character', 'anime personagem'],
    exemplo: '!personagem luffy',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const busca = args.join(' ');
        if (!busca) {
            return sock.sendMessage(from, {
                text: `🧑‍🎤 *Busca de personagem*\n\nUso: *!personagem <nome>*\nEx: !personagem luffy | !personagem naruto${footer()}`
            }, { quoted: msg });
        }
        try {
            const r = await axios.post('https://graphql.anilist.co', { query: CONSULTA, variables: { busca } }, {
                timeout: 20000,
                headers: { 'Content-Type': 'application/json', 'User-Agent': 'CarsaiBot/0.1.0' },
            });
            const c = r.data?.data?.Character;
            if (!c) throw new Error('personagem não encontrado');

            const obra = c.media?.nodes?.[0];
            const desc = String(c.description || '').replace(/<[^>]*>/g, '').replace(/\n/g, ' ').slice(0, 350) || 'Sem descrição na base.';

            let caption = `🧑‍🎤 *${c.name?.full}*${c.name?.native ? ` (${c.name.native})` : ''}\n\n` +
                (obra ? `🎬 Obra: *${obra.title?.english || obra.title?.romaji}* (${obra.type === 'ANIME' ? 'anime' : 'mangá'})\n` : '') +
                `❤️ Favoritos: ${(c.favourites || 0).toLocaleString('pt-PT')}\n\n` +
                `📝 ${desc}\n\n` +
                (c.siteUrl ? `🔗 ${c.siteUrl}\n\n` : '') +
                `Fonte: AniList${footer()}`;

            if (c.image?.large) {
                try {
                    const img = await axios.get(c.image.large, { responseType: 'arraybuffer', timeout: 20000 });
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
