/**
 * commands/cocktail.js - Bebida aleatória com receita (API pública: TheCocktailDB)
 *
 * Uso: !cocktail [nome opcional]
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON, baixarImagem } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'cocktail',
    descricao: 'Receita de bebida (com ou sem álcool)',
    categoria: 'utilidades',
    aliases: ['bebida', 'drink'],
    exemplo: '!cocktail',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        try {
            const d = args.length
                ? await getJSON(`https://www.thecocktaildb.com/api/json/v1/1/search.php?s=${encodeURIComponent(args.join(' '))}`)
                : await getJSON('https://www.thecocktaildb.com/api/json/v1/1/random.php');
            const b = (d?.drinks || [])[0];
            if (!b) throw new Error('bebida não encontrada');

            const ingredientes = [];
            for (let i = 1; i <= 10; i++) {
                const ing = b[`strIngredient${i}`];
                const med = b[`strMeasure${i}`];
                if (ing && ing.trim()) ingredientes.push(`• ${ing}${med ? ` (${med.trim()})` : ''}`);
            }

            const caption = `🍹 *${b.strDrink}*\n\n• Tipo: ${b.strCategory || '—'}\n• Copo: ${b.strGlass || '—'}\n• ${b.strAlcoholic === 'Alcoholic' ? '🌙 Com álcool' : '🌱 Sem álcool'}\n\n🧾 *Ingredientes:*\n${ingredientes.join('\n')}\n\n👨‍🍳 ${String(b.strInstructions || '').slice(0, 400)}\n\nFonte: TheCocktailDB${footer()}`;

            if (b.strDrinkThumb) {
                try {
                    const img = await baixarImagem(b.strDrinkThumb);
                    return await sock.sendMessage(from, { image: img, caption }, { quoted: msg });
                } catch (_) { /* texto */ }
            }
            await sock.sendMessage(from, { text: caption }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
