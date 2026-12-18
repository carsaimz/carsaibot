/**
 * commands/versiculo.js - Versículos da Bíblia em português (API pública: bible.helloao.org)
 *
 * Uso: !versiculo <livro> <capítulo>:<verso>
 *   ex: !versiculo João 3:16
 *       !versiculo Salmo 23:1
 *       !versiculo João 3:16-17
 *
 * Usa a tradução livre "Bíblia Livre (BLJ)" em português, via API aberta
 * bible.helloao.org (Open Bible API, sem chave).
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

// Nomes de livros em português -> código USFM usado pela API
const LIVROS = {
    genesis: 'GEN', genese: 'GEN', exodo: 'EXO', levitico: 'LEV', numeros: 'NUM',
    deuteronomio: 'DEU', josue: 'JOS', juizes: 'JDG', rute: 'RUT',
    '1samuel': '1SA', '2samuel': '2SA', '1reis': '1KI', '2reis': '2KI',
    '1cronica': '1CH', '2cronica': '2CH', esdras: 'EZR', neemias: 'NEH', ester: 'EST',
    job: 'JOB', jo: 'JOB', salmos: 'PSA', salmo: 'PSA', proverbios: 'PRO', prov: 'PRO',
    eclesiastes: 'ECC', ecle: 'ECC', cantares: 'SNG', isaias: 'ISA', isa: 'ISA',
    jeremias: 'JER', lamentacoes: 'LAM', ezequiel: 'EZK', daniel: 'DAN',
    oseias: 'HOS', joel: 'JOE', amos: 'AMO', jonas: 'JON', miqueias: 'MIC', naum: 'NAM',
    habacuque: 'HAB', sofonias: 'ZEP', ageu: 'HAG', zacarias: 'ZEC', malaquias: 'MAL',
    mateus: 'MAT', mt: 'MAT', marcos: 'MRK', mc: 'MRK', lucas: 'LUK', lc: 'LUK',
    joao: 'JHN', jn: 'JHN', atos: 'ACT', romanos: 'ROM', rm: 'ROM',
    '1corintios': '1CO', '2corintios': '2CO', galatas: 'GAL', efesios: 'EPH',
    filipenses: 'PHP', colossenses: 'COL', '1tessalonicenses': '1TH', '2tessalonicenses': '2TH',
    '1timoteo': '1TI', '2timoteo': '2TI', tito: 'TIT', filemom: 'PHM', hebreus: 'HEB',
    tiago: 'JAS', '1pedro': '1PE', '2pedro': '2PE', '1joao': '1JN', '2joao': '2JN',
    '3joao': '3JN', judas: 'JUD', apocalipse: 'REV', ap: 'REV'
};

// Normaliza (remove acentos, minúsculas) para procurar no mapa
function normalizar(t) {
    return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

module.exports = {
    nome: "versiculo",
    descricao: "Versículo da Bíblia em português (Bíblia Livre)",
    categoria: "informacao",
    aliases: ["biblia", "bible", "verso"],
    exemplo: "!versiculo João 3:16",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args.length) {
            return sock.sendMessage(from, {
                text: `📖 *Versículos da Bíblia*\n\n*Uso:* !versiculo <livro> <capítulo>:<verso>\n\n*Exemplos:*\n• !versiculo João 3:16\n• !versiculo Salmo 23:1\n• !versiculo Provérbios 3:5-6\n\n📚 Tradução: Bíblia Livre (BLJ) — API aberta${footer()}`
            }, { quoted: msg });
        }

        // Formato: livro cap:verso  ou  livro cap:verso1-verso2
        const ref = args.join(' ');
        const m = ref.match(/^(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/);
        if (!m) {
            return sock.sendMessage(from, {
                text: `❌ Referência inválida.\n💡 Use: !versiculo <livro> <capítulo>:<verso>\nEx: !versiculo João 3:16${footer()}`
            }, { quoted: msg });
        }

        const [, livroNome, capStr, v1Str, v2Str] = m;
        const livro = LIVROS[normalizar(livroNome)];
        if (!livro) {
            return sock.sendMessage(from, {
                text: `❌ Livro *"${livroNome}"* não reconhecido.\n💡 Exemplos: Gênesis, Êxodo, Salmos, Provérbios, Isaías, Mateus, Marcos, Lucas, João, Atos, Romanos, Apocalipse…${footer()}`
            }, { quoted: msg });
        }

        const cap = Number(capStr);
        const v1 = Number(v1Str);
        const v2 = v2Str ? Number(v2Str) : v1;
        if (v2 < v1 || v2 - v1 > 10) {
            return sock.sendMessage(from, { text: `❌ Intervalo inválido (máximo de 10 versículos por consulta).${footer()}` }, { quoted: msg });
        }

        try {
            const resp = await axios.get(`https://bible.helloao.org/api/por_blj/${livro}/${cap}.json`, { timeout: 20000 });
            const versos = (resp.data?.chapter?.content || []).filter(x => x.type === 'verse');
            const pedidos = versos.filter(v => v.number >= v1 && v.number <= v2);

            if (!pedidos.length) {
                return sock.sendMessage(from, {
                    text: `❌ Não encontrei o(s) versículo(s) ${v1}${v2Str ? `-${v2}` : ''} em ${livroNome} ${cap}.\n💡 O capítulo tem ${resp.data?.numberOfVerses ?? '?'} versos.${footer()}`
                }, { quoted: msg });
            }

            const textoVersos = pedidos
                .map(v => `*${v.number}* ${String(v.content?.[0] || '').trim()}`)
                .join('\n');

            const refCompleta = `${livroNome.replace(/^\w/, c => c.toUpperCase())} ${cap}:${v1}${v2Str ? `-${v2}` : ''}`;
            const texto = `📖 *${refCompleta}*\n\n${textoVersos}\n\n📚 *Bíblia Livre (BLJ)* — via bible.helloao.org${footer()}`;

            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            const notFound = error.response?.status === 404;
            await sock.sendMessage(from, {
                text: notFound
                    ? `❌ Não encontrei ${livroNome} ${cap}.\n💡 Verifique o capítulo (ex: João 3, Salmo 23, Gênesis 1).${footer()}`
                    : `❌ Erro ao consultar a Bíblia: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
