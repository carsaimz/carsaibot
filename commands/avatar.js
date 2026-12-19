/**
 * commands/avatar.js - Avatar PNG aleatório (API pública: DiceBear)
 *
 * Uso:
 *   !avatar               — avatar aleatório (estilo adventurer)
 *   !avatar <palavra>     — avatar com essa "seed" (a mesma palavra = mesmo avatar)
 *   !avatar bota <palavra> — estilo robô (bottts)
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { baixarImagem } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'avatar',
    descricao: 'Avatar aleatório em PNG (DiceBear)',
    categoria: 'utilidades',
    aliases: ['avatare', 'foto perfil'],
    exemplo: '!avatar carsai',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        let estilo = 'adventurer';
        let seed = 'carsai' + Math.floor(Math.random() * 9999);
        if (args.length) {
            if ((args[0] || '').toLowerCase() === 'bota') {
                estilo = 'bottts';
                seed = args.slice(1).join(' ') || seed;
            } else {
                seed = args.join(' ');
            }
        }
        try {
            const url = `https://api.dicebear.com/9.x/${estilo}/png?seed=${encodeURIComponent(seed)}&size=512`;
            const img = await baixarImagem(url);
            await sock.sendMessage(from, {
                image: img,
                caption: `🧑‍🎨 *Avatar gerado*\n\n🎨 Estilo: ${estilo === 'bottts' ? 'Robô' : 'Pessoas'}\n🔑 Seed: "${seed}"\n\n💡 A mesma seed volta a gerar o mesmo avatar!${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro ao gerar avatar: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
