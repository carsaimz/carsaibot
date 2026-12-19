/**
 * commands/receita.js - Receita aleatória de cozinha (API pública: TheMealDB)
 *
 * Uso: !receita [ingrediente/país opcional]
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON, baixarImagem, aleatorio } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'receita',
    descricao: 'Receita de cozinha com foto e ingredientes',
    categoria: 'utilidades',
    aliases: ['cozinha', 'recipe'],
    exemplo: '!receita',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        try {
            let url = 'https://www.themealdb.com/api/json/v1/1/random.php';
            if (args.length) {
                url = `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(args.join(' '))}`;
            }
            const d = await getJSON(url);
            const receita = args.length
                ? aleatorio(d?.meals || []) // filtro por ingrediente devolve lista
                : d?.meals?.[0];
            if (!receita) throw new Error('não encontrei receita com esse ingrediente');

            // Detalhes completos quando vem do filtro
            const completa = receita.idMeal && !receita.strInstructions
                ? (await getJSON(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${receita.idMeal}`))?.meals?.[0]
                : receita;
            const r = completa || receita;

            const ingredientes = [];
            for (let i = 1; i <= 15; i++) {
                const ing = r[`strIngredient${i}`];
                const med = r[`strMeasure${i}`];
                if (ing && ing.trim()) ingredientes.push(`• ${ing}${med ? ` (${med.trim()})` : ''}`);
            }

            let caption = `🍳 *${r.strMeal}*\n\n` +
                `🌍 Origem: ${r.strArea || '—'} | Categoria: ${r.strCategory || '—'}\n\n` +
                `🛒 *Ingredientes:*\n${ingredientes.slice(0, 12).join('\n')}\n\n` +
                `👨‍🍳 ${String(r.strInstructions || '').slice(0, 500)}…\n\n` +
                (r.strYoutube ? `▶️ Vídeo: ${r.strYoutube}\n\n` : '') +
                `Fonte: TheMealDB${footer()}`;

            // Foto se existir
            if (r.strMealThumb) {
                try {
                    const img = await baixarImagem(r.strMealThumb);
                    return await sock.sendMessage(from, { image: img, caption }, { quoted: msg });
                } catch (_) { /* segue para texto */ }
            }
            await sock.sendMessage(from, { text: caption }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
