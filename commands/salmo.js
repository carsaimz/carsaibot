/**
 * commands/salmo.js - Salmos da Bíblia em português (API pública: bible.helloao.org)
 *
 * Uso:
 *   !salmo            — Salmo aleatório (versos clássicos)
 *   !salmo 23         — Salmo 23 (primeiros versos)
 *   !salmo 91 1-2     — Salmo 91, versos 1 a 2
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const CLASSICOS = [
    { cap: 23, v1: 1, v2: 6 }, { cap: 91, v1: 1, v2: 4 }, { cap: 46, v1: 1, v2: 3 },
    { cap: 121, v1: 1, v2: 4 }, { cap: 27, v1: 1, v2: 3 }, { cap: 37, v1: 1, v2: 4 },
    { cap: 139, v1: 1, v2: 6 }, { cap: 1, v1: 1, v2: 3 }, { cap: 100, v1: 1, v2: 4 },
    { cap: 51, v1: 1, v2: 4 }, { cap: 118, v1: 24, v2: 24 }, { cap: 133, v1: 1, v2: 1 },
    { cap: 8, v1: 1, v2: 4 }, { cap: 42, v1: 1, v2: 3 }, { cap: 63, v1: 1, v2: 3 },
];

module.exports = {
    nome: 'salmo',
    descricao: 'Salmos da Bíblia (aleatório ou por número)',
    categoria: 'religiao',
    aliases: ['salmos', 'psalmo', 'psalmos'],
    exemplo: '!salmo 23',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        try {
            let cap, v1 = 1, v2;
            if (args.length) {
                cap = Number(args[0]);
                const range = (args[1] || '').match(/^(\d+)(?:-(\d+))?$/);
                if (!cap || cap < 1 || cap > 150) {
                    return sock.sendMessage(from, {
                        text: `❌ O livro dos Salmos vai de 1 a 150.\n💡 Ex: !salmo 23 ou !salmo 91 1-2${footer()}`
                    }, { quoted: msg });
                }
                if (range) { v1 = Number(range[1]); v2 = Number(range[2] || range[1]); }
            } else {
                const c = aleatorio(CLASSICOS);
                cap = c.cap; v1 = c.v1; v2 = c.v2;
            }

            const resp = await axios.get('https://bible.helloao.org/api/por_blj/PSA/' + cap + '.json', { timeout: 20000 });
            const versos = (resp.data?.chapter?.content || []).filter(x => x.type === 'verse');
            const fim = v2 ? v2 : (v1 === 1 ? Math.min(8, versos.length) : v1);
            const pedidos = versos.filter(v => v.number >= v1 && v.number <= fim);

            if (!pedidos.length) {
                return sock.sendMessage(from, {
                    text: `❌ Não encontrei os versos ${v1}${v2 ? `-${v2}` : ''}. O Salmo ${cap} tem ${resp.data?.numberOfVerses ?? '?'} versos.${footer()}`
                }, { quoted: msg });
            }

            const texto = pedidos.map(v => `*${v.number}* ${String(v.content?.[0] || '').trim()}`).join('\n');
            await sock.sendMessage(from, {
                text: `🎼 *Salmo ${cap}${v2 || v1 > 1 ? `:${v1}${fim !== v1 ? `-${fim}` : ''}` : ''}*\n\n${texto}\n\n📚 Bíblia Livre (BLJ) — via bible.helloao.org${footer()}`
            }, { quoted: msg });
        } catch (error) {
            const nf = error.response?.status === 404;
            await sock.sendMessage(from, {
                text: nf
                    ? `❌ Salmo não encontrado (vão de 1 a 150).${footer()}`
                    : `❌ Erro ao consultar o Salmo: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
