/**
 * commands/biblia.js - Bíblia completa em português (API pública: bible.helloao.org)
 *
 * Uso:
 *   !biblia João 3:16            — um versículo
 *   !biblia Salmos 23:1-6        — intervalo (máx. 10 versos)
 *   !biblia Salmos 23            — capítulo inteiro (resumido aos primeiros versos)
 *   !biblia aleatoria            — passagem clássica aleatória
 *   !biblia livros               — lista dos livros aceites
 *
 * Tradução: Bíblia Livre (BLJ) em português — sem chave de API.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { POPULARES } = require('../lib/biblia-livros');
const { aleatorio } = require('../lib/api');

const axios = require('axios');
const BASE = 'https://bible.helloao.org/api/por_blj';

async function buscarVersos(livro, cap, v1, v2) {
    const resp = await axios.get(`${BASE}/${livro}/${cap}.json`, { timeout: 20000 });
    const versos = (resp.data?.chapter?.content || []).filter(x => x.type === 'verse');
    if (!v1) {
        // Capítulo inteiro: primeiros 15 versos para caber na mensagem
        return { pedidos: versos.slice(0, 15), total: resp.data?.numberOfVerses ?? versos.length, inteiro: true };
    }
    const pedidos = versos.filter(v => v.number >= v1 && v.number <= v2);
    return { pedidos, total: resp.data?.numberOfVerses ?? versos.length, inteiro: false };
}

module.exports = {
    nome: 'biblia',
    descricao: 'Bíblia em português: passagens, capítulos e versículo aleatório',
    categoria: 'religiao',
    aliases: ['bible', 'escritura', 'palavra'],
    exemplo: '!biblia João 3:16',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const { LIVROS, analisarReferencia } = require('../lib/biblia-livros');

        const sub = (args[0] || '').toLowerCase();

        if (!args.length || sub === 'ajuda') {
            return sock.sendMessage(from, {
                text: `📖 *Bíblia em português*\n\n*Uso:*\n• ${'!'}biblia <livro> <cap>:<verso> — ex: !biblia João 3:16\n• ${'!'}biblia <livro> <cap>:<v1>-<v2> — intervalo\n• ${'!'}biblia <livro> <cap> — capítulo (resumido)\n• ${'!'}biblia aleatoria — passagem clássica\n• ${'!'}biblia livros — livros aceites\n\n📖 Complementos: !salmo, !proverbio, !evangelho, !devocional${footer()}`
            }, { quoted: msg });
        }

        if (sub === 'livros' || sub === 'livro') {
            const nomes = [...new Set(Object.keys(LIVROS).filter(k => k.length > 2))].sort();
            return sock.sendMessage(from, {
                text: `📚 *Livros aceites (${nomes.length} nomes)*\n\n${nomes.join(', ')}\n\n💡 Também aceito abreviações: gn, ex, sl, pv, mt, mc, lc, jn, ap…${footer()}`
            }, { quoted: msg });
        }

        try {
            let alvo;
            if (sub === 'aleatoria' || sub === 'random' || sub === 'hoje') {
                alvo = aleatorio(POPULARES);
            } else {
                alvo = analisarReferencia(args.join(' '));
                if (!alvo) {
                    return sock.sendMessage(from, {
                        text: `❌ Não entendi a referência *"${args.join(' ')}"*.\n💡 Use: !biblia João 3:16 | !biblia Salmos 23:1-6 | !biblia aleatoria${footer()}`
                    }, { quoted: msg });
                }
            }

            const v2Max = alvo.v2 ? alvo.v2 + (alvo.v2 - alvo.v1 > 10 ? 0 : 0) : null;
            if (alvo.v1 && alvo.v2 && alvo.v2 < alvo.v1) {
                return sock.sendMessage(from, { text: `❌ Intervalo inválido (o fim vem antes do início).${footer()}` }, { quoted: msg });
            }
            if (alvo.v1 && alvo.v2 && alvo.v2 - alvo.v1 > 10) {
                alvo.v2 = alvo.v1 + 10;
            }

            const { pedidos, total, inteiro } = await buscarVersos(alvo.livro, alvo.cap, alvo.v1, v2Max);
            if (!pedidos.length) {
                return sock.sendMessage(from, {
                    text: `❌ Não encontrei esses versos. O capítulo tem ${total} versos.\n💡 Ex: !biblia Salmos 23:1-6${footer()}`
                }, { quoted: msg });
            }

            const textoVersos = pedidos
                .map(v => `*${v.number}* ${String(v.content?.[0] || '').trim()}`)
                .join('\n');

            const ref = inteiro
                ? `${alvo.livro === 'PSA' ? 'Salmos' : 'Livro'} ${alvo.cap} (primeiros ${pedidos.length}/${total} versos)`
                : `${alvo.livro} ${alvo.cap}:${alvo.v1}${alvo.v2 && alvo.v2 !== alvo.v1 ? `-${alvo.v2}` : ''}`;

            await sock.sendMessage(from, {
                text: `📖 *${ref}*\n\n${textoVersos}\n\n📚 Bíblia Livre (BLJ) — via bible.helloao.org${footer()}`
            }, { quoted: msg });
        } catch (error) {
            const nf = error.response?.status === 404;
            await sock.sendMessage(from, {
                text: nf
                    ? `❌ Referência não encontrada.\n💡 Veja os nomes aceites com *!biblia livros*.${footer()}`
                    : `❌ Erro ao consultar a Bíblia: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
