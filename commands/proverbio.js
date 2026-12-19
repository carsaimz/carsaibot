/**
 * commands/proverbio.js - Provérbios da Bíblia em português (API pública: bible.helloao.org)
 *
 * Uso:
 *   !proverbio          — provérbio aleatório de um capítulo clássico
 *   !proverbio 3        — Provérbios 3 (primeiros versos)
 *   !proverbio 3 5-6    — Provérbios 3:5-6
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const CLASICOS = [
    { cap: 3, v1: 5, v2: 8 }, { cap: 16, v1: 3, v2: 5 }, { cap: 22, v1: 1, v2: 3 },
    { cap: 15, v1: 1, v2: 3 }, { cap: 17, v1: 17, v2: 17 }, { cap: 18, v1: 10, v2: 12 },
    { cap: 31, v1: 25, v2: 28 }, { cap: 4, v1: 23, v2: 25 }, { cap: 13, v1: 20, v2: 20 },
    { cap: 6, v1: 6, v2: 8 }, { cap: 25, v1: 28, v2: 28 }, { cap: 27, v1: 17, v2: 17 },
];

module.exports = {
    nome: 'proverbio',
    descricao: 'Provérbios da Bíblia (sabedoria prática)',
    categoria: 'religiao',
    aliases: ['proverbios', 'proverb', 'proverbio do dia'],
    exemplo: '!proverbio 3',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        try {
            let cap, v1 = 1, v2;
            if (args.length) {
                cap = Number(args[0]);
                const range = (args[1] || '').match(/^(\d+)(?:-(\d+))?$/);
                if (!cap || cap < 1 || cap > 31) {
                    return sock.sendMessage(from, {
                        text: `❌ Provérbios tem 31 capítulos (um por dia do mês).\n💡 Ex: !proverbio 3 ou !proverbio 3 5-6${footer()}`
                    }, { quoted: msg });
                }
                if (range) { v1 = Number(range[1]); v2 = Number(range[2] || range[1]); }
            } else {
                const c = aleatorio(CLASICOS);
                cap = c.cap; v1 = c.v1; v2 = c.v2;
            }

            const resp = await axios.get('https://bible.helloao.org/api/por_blj/PRO/' + cap + '.json', { timeout: 20000 });
            const versos = (resp.data?.chapter?.content || []).filter(x => x.type === 'verse');
            const fim = v2 || (v1 === 1 ? Math.min(6, versos.length) : v1);
            const pedidos = versos.filter(v => v.number >= v1 && v.number <= fim);

            if (!pedidos.length) {
                return sock.sendMessage(from, {
                    text: `❌ Não encontrei os versos pedidos. Provérbios ${cap} tem ${resp.data?.numberOfVerses ?? '?'} versos.${footer()}`
                }, { quoted: msg });
            }

            const texto = pedidos.map(v => `*${v.number}* ${String(v.content?.[0] || '').trim()}`).join('\n');
            await sock.sendMessage(from, {
                text: `🦉 *Provérbios ${cap}:${v1}${fim !== v1 ? `-${fim}` : ''}*\n\n${texto}\n\n📚 Bíblia Livre (BLJ) — via bible.helloao.org${footer()}`
            }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao consultar Provérbios: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
