/**
 * commands/pokemon.js - Ficha de Pokémon (API pública: PokéAPI - pokeapi.co)
 *
 * Uso: !pokemon <nome|número>   ex: !pokemon pikachu | !pokemon 25
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

const TIPOS_PT = {
    normal: 'Normal', fire: 'Fogo', water: 'Água', grass: 'Planta', electric: 'Elétrico',
    ice: 'Gelo', fighting: 'Luta', poison: 'Veneno', ground: 'Terra', flying: 'Voo',
    psychic: 'Psíquico', bug: 'Inseto', rock: 'Pedra', ghost: 'Fantasma', dragon: 'Dragão',
    dark: 'Trevas', steel: 'Aço', fairy: 'Fada'
};

module.exports = {
    nome: "pokemon",
    descricao: "Ficha completa de um Pokémon (nome, tipo, stats)",
    categoria: "diversao",
    aliases: ["pokedex", "poke", "pokémon"],
    exemplo: "!pokemon pikachu",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        const busca = (args[0] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!busca) {
            return sock.sendMessage(from, {
                text: `⚡ *Pokédex*\n\n*Uso:* !pokemon <nome ou número>\n\n*Exemplos:*\n• !pokemon pikachu\n• !pokemon charizard\n• !pokemon 25${footer()}`
            }, { quoted: msg });
        }

        try {
            const resp = await axios.get(`https://pokeapi.co/api/v2/pokemon/${busca}`, { timeout: 20000 });
            const p = resp.data;

            const tipos = p.types.map(t => TIPOS_PT[t.type.name] || t.type.name).join(' / ');
            const stats = p.stats.map(s => {
                const nomes = { hp: '❤️ HP', attack: '⚔️ Ataque', defense: '🛡️ Defesa', 'special-attack': '✨ Atq. especial', 'special-defense': '🔮 Def. especial', speed: '💨 Velocidade' };
                return `${nomes[s.stat.name] || s.stat.name}: ${s.base_stat}`;
            }).join('\n');

            const altura = (p.height / 10).toFixed(1);
            const peso = (p.weight / 10).toFixed(1);
            const habilidades = p.abilities.map(a => a.ability.name.replace(/-/g, ' ')).join(', ');

            const nomeCap = p.name.charAt(0).toUpperCase() + p.name.slice(1);
            const texto = `⚡ *${nomeCap} (#${p.id})*\n\n` +
                `🏷️ *Tipo:* ${tipos}\n` +
                `📏 *Altura:* ${altura} m\n` +
                `⚖️ *Peso:* ${peso} kg\n` +
                `🧠 *Habilidades:* ${habilidades}\n\n` +
                `📊 *Estatísticas base:*\n${stats}\n\n` +
                `🛰️ Fonte: PokéAPI (pokeapi.co)${footer()}`;

            // Sprite oficial (arte grande) — se falhar, envia só o texto
            const sprite = p.sprites?.other?.['official-artwork']?.front_default;
            if (sprite) {
                try {
                    const img = await axios.get(sprite, { responseType: 'arraybuffer', timeout: 20000 });
                    return await sock.sendMessage(from, { image: Buffer.from(img.data), caption: texto }, { quoted: msg });
                } catch (_) { /* segue para texto */ }
            }
            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            const notFound = error.response?.status === 404;
            await sock.sendMessage(from, {
                text: notFound
                    ? `❌ Pokémon *"${args[0]}"* não existe.\n💡 Confira o nome (ex: pikachu, eevee, charizard).${footer()}`
                    : `❌ Erro ao consultar a Pokédex: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
