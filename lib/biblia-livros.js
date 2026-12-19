/**
 * lib/biblia-livros.js — Dados partilhados dos comandos da Bíblia (CarsaiBot)
 *
 *  • LIVROS  — nomes em português (e abreviações) -> código USFM da API
 *              bible.helloao.org (tradução livre "Bíblia Livre", por_blj).
 *  • POPULARES — passagens clássicas para o modo aleatório/devocional.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */

const LIVROS = {
    genesis: 'GEN', genese: 'GEN', gn: 'GEN',
    exodo: 'EXO', ex: 'EXO',
    levitico: 'LEV', lv: 'LEV',
    numeros: 'NUM', nm: 'NUM',
    deuteronomio: 'DEU', dt: 'DEU',
    josue: 'JOS', js: 'JOS',
    juizes: 'JDG', jz: 'JDG',
    rute: 'RUT', rt: 'RUT',
    '1samuel': '1SA', '2samuel': '2SA', sm: '1SA',
    '1reis': '1KI', '2reis': '2KI', re: '1KI',
    '1cronica': '1CH', '2cronica': '2CH', cr: '1CH',
    esdras: 'EZR', neemias: 'NEH', ne: 'NEH', ester: 'EST', et: 'EST',
    job: 'JOB', jo: 'JOB',
    salmos: 'PSA', salmo: 'PSA', sl: 'PSA', ps: 'PSA',
    proverbios: 'PRO', proverbio: 'PRO', pr: 'PRO', pv: 'PRO',
    eclesiastes: 'ECC', ecle: 'ECC', ec: 'ECC',
    cantares: 'SNG', canticos: 'SNG',
    isaias: 'ISA', isa: 'ISA', is: 'ISA',
    jeremias: 'JER', jr: 'JER',
    lamentacoes: 'LAM', lm: 'LAM',
    ezequiel: 'EZK', ez: 'EZK',
    daniel: 'DAN', dn: 'DAN',
    oseias: 'HOS', joel: 'JOE', amos: 'AMO', obadias: 'OBA',
    jonas: 'JON', miqueias: 'MIC', naum: 'NAM', habacuque: 'HAB',
    sofonias: 'ZEP', ageu: 'HAG', zacarias: 'ZEC', malaquias: 'MAL', ml: 'MAL',
    mateus: 'MAT', mt: 'MAT', marcos: 'MRK', mc: 'MRK',
    lucas: 'LUK', lc: 'LUK', joao: 'JHN', jn: 'JHN',
    atos: 'ACT', at: 'ACT',
    romanos: 'ROM', rm: 'ROM',
    '1corintios': '1CO', '2corintios': '2CO', cor: '1CO',
    galatas: 'GAL', gl: 'GAL', efesios: 'EPH', ef: 'EPH',
    filipenses: 'PHP', fp: 'PHP', colossenses: 'COL', cl: 'COL',
    '1tessalonicenses': '1TH', '2tessalonicenses': '2TH',
    '1timoteo': '1TI', '2timoteo': '2TI', ti: '1TI',
    tito: 'TIT', filemom: 'PHM', hebreus: 'HEB', hb: 'HEB',
    tiago: 'JAS', tg: 'JAS',
    '1pedro': '1PE', '2pedro': '2PE', pd: '1PE',
    '1joao': '1JN', '2joao': '2JN', '3joao': '3JN',
    judas: 'JUD', apocalipse: 'REV', ap: 'REV',
};

/** Passagens clássicas (referência curta + livro/cap/versos) para aleatório. */
const POPULARES = [
    { ref: 'João 3:16', livro: 'JHN', cap: 3, v1: 16, v2: 16 },
    { ref: 'Salmos 23:1-3', livro: 'PSA', cap: 23, v1: 1, v2: 3 },
    { ref: 'Salmos 91:1-2', livro: 'PSA', cap: 91, v1: 1, v2: 2 },
    { ref: 'Filipenses 4:13', livro: 'PHP', cap: 4, v1: 13, v2: 13 },
    { ref: 'Provérbios 3:5-6', livro: 'PRO', cap: 3, v1: 5, v2: 6 },
    { ref: 'Isaías 41:10', livro: 'ISA', cap: 41, v1: 10, v2: 10 },
    { ref: 'Romanos 8:28', livro: 'ROM', cap: 8, v1: 28, v2: 28 },
    { ref: 'Jeremias 29:11', livro: 'JER', cap: 29, v1: 11, v2: 11 },
    { ref: 'Mateus 11:28', livro: 'MAT', cap: 11, v1: 28, v2: 28 },
    { ref: 'Mateus 6:33', livro: 'MAT', cap: 6, v1: 33, v2: 33 },
    { ref: 'Romanos 12:2', livro: 'ROM', cap: 12, v1: 2, v2: 2 },
    { ref: 'Gálatas 5:22-23', livro: 'GAL', cap: 5, v1: 22, v2: 23 },
    { ref: 'Efésios 2:8-9', livro: 'EPH', cap: 2, v1: 8, v2: 9 },
    { ref: 'Josué 1:9', livro: 'JOS', cap: 1, v1: 9, v2: 9 },
    { ref: 'Salmos 46:1', livro: 'PSA', cap: 46, v1: 1, v2: 1 },
    { ref: 'Salmos 121:1-2', livro: 'PSA', cap: 121, v1: 1, v2: 2 },
    { ref: 'Salmos 37:5', livro: 'PSA', cap: 37, v1: 5, v2: 5 },
    { ref: 'Provérbios 16:3', livro: 'PRO', cap: 16, v1: 3, v2: 3 },
    { ref: 'Provérbios 22:6', livro: 'PRO', cap: 22, v1: 6, v2: 6 },
    { ref: 'Isaías 40:31', livro: 'ISA', cap: 40, v1: 31, v2: 31 },
    { ref: 'Lamentações 3:22-23', livro: 'LAM', cap: 3, v1: 22, v2: 23 },
    { ref: 'Romanos 8:38-39', livro: 'ROM', cap: 8, v1: 38, v2: 39 },
    { ref: '1 Coríntios 13:4-7', livro: '1CO', cap: 13, v1: 4, v2: 7 },
    { ref: '1 Coríntios 10:13', livro: '1CO', cap: 10, v1: 13, v2: 13 },
    { ref: '2 Coríntios 5:17', livro: '2CO', cap: 5, v1: 17, v2: 17 },
    { ref: '2 Coríntios 12:9', livro: '2CO', cap: 12, v1: 9, v2: 9 },
    { ref: 'Tiago 1:5', livro: 'JAS', cap: 1, v1: 5, v2: 5 },
    { ref: 'Tiago 5:16', livro: 'JAS', cap: 5, v1: 16, v2: 16 },
    { ref: '1 Pedro 5:7', livro: '1PE', cap: 5, v1: 7, v2: 7 },
    { ref: '1 João 1:9', livro: '1JN', cap: 1, v1: 9, v2: 9 },
    { ref: '1 João 4:19', livro: '1JN', cap: 4, v1: 19, v2: 19 },
    { ref: 'Hebreus 11:1', livro: 'HEB', cap: 11, v1: 1, v2: 1 },
    { ref: 'Hebreus 12:1-2', livro: 'HEB', cap: 12, v1: 1, v2: 2 },
    { ref: 'Hebreus 13:8', livro: 'HEB', cap: 13, v1: 8, v2: 8 },
    { ref: 'Lucas 6:31', livro: 'LUK', cap: 6, v1: 31, v2: 31 },
    { ref: 'Lucas 15:10', livro: 'LUK', cap: 15, v1: 10, v2: 10 },
    { ref: 'Marcos 11:24', livro: 'MRK', cap: 11, v1: 24, v2: 24 },
    { ref: 'Mateus 28:19-20', livro: 'MAT', cap: 28, v1: 19, v2: 20 },
    { ref: 'Atos 1:8', livro: 'ACT', cap: 1, v1: 8, v2: 8 },
    { ref: 'Atos 16:31', livro: 'ACT', cap: 16, v1: 31, v2: 31 },
    { ref: 'Gênesis 1:1', livro: 'GEN', cap: 1, v1: 1, v2: 1 },
    { ref: 'Gênesis 1:27', livro: 'GEN', cap: 1, v1: 27, v2: 27 },
    { ref: 'Êxodo 14:14', livro: 'EXO', cap: 14, v1: 14, v2: 14 },
    { ref: 'Deuteronômio 31:6', livro: 'DEU', cap: 31, v1: 6, v2: 6 },
    { ref: 'Salmos 139:14', livro: 'PSA', cap: 139, v1: 14, v2: 14 },
    { ref: 'Salmos 118:24', livro: 'PSA', cap: 118, v1: 24, v2: 24 },
    { ref: 'Salmos 55:22', livro: 'PSA', cap: 55, v1: 22, v2: 22 },
    { ref: 'Provérbios 18:10', livro: 'PRO', cap: 18, v1: 10, v2: 10 },
    { ref: 'Eclesiastes 3:1', livro: 'ECC', cap: 3, v1: 1, v2: 1 },
    { ref: 'Isaías 26:3', livro: 'ISA', cap: 26, v1: 3, v2: 3 },
    { ref: 'Isaías 53:5', livro: 'ISA', cap: 53, v1: 5, v2: 5 },
    { ref: 'Naum 1:7', livro: 'NAM', cap: 1, v1: 7, v2: 7 },
    { ref: 'Ageu 2:5', livro: 'HAG', cap: 2, v1: 5, v2: 5 },
    { ref: 'Zacarias 4:6', livro: 'ZEC', cap: 4, v1: 6, v2: 6 },
    { ref: 'Malaquias 3:6', livro: 'MAL', cap: 3, v1: 6, v2: 6 },
    { ref: 'Miqueias 6:8', livro: 'MIC', cap: 6, v1: 8, v2: 8 },
    { ref: 'Sofonias 3:17', livro: 'ZEP', cap: 3, v1: 17, v2: 17 },
    { ref: 'Daniel 12:3', livro: 'DAN', cap: 12, v1: 3, v2: 3 },
    { ref: 'Neemias 8:10', livro: 'NEH', cap: 8, v1: 10, v2: 10 },
    { ref: 'Ester 4:14', livro: 'EST', cap: 4, v1: 14, v2: 14 },
    { ref: 'Rute 1:16', livro: 'RUT', cap: 1, v1: 16, v2: 16 },
    { ref: 'Colossenses 3:23', livro: 'COL', cap: 3, v1: 23, v2: 23 },
    { ref: 'Filipenses 4:6-7', livro: 'PHP', cap: 4, v1: 6, v2: 7 },
    { ref: 'Filipenses 4:8', livro: 'PHP', cap: 4, v1: 8, v2: 8 },
    { ref: '2 Timóteo 1:7', livro: '2TI', cap: 1, v1: 7, v2: 7 },
    { ref: '2 Timóteo 3:16', livro: '2TI', cap: 3, v1: 16, v2: 16 },
    { ref: 'Tito 2:11', livro: 'TIT', cap: 2, v1: 11, v2: 11 },
    { ref: 'Efésios 4:32', livro: 'EPH', cap: 4, v1: 32, v2: 32 },
    { ref: 'Gálatas 2:20', livro: 'GAL', cap: 2, v1: 20, v2: 20 },
    { ref: 'Romanos 1:16', livro: 'ROM', cap: 1, v1: 16, v2: 16 },
    { ref: 'Romanos 5:8', livro: 'ROM', cap: 5, v1: 8, v2: 8 },
    { ref: 'Romanos 10:9', livro: 'ROM', cap: 10, v1: 9, v2: 9 },
    { ref: 'João 14:6', livro: 'JHN', cap: 14, v1: 6, v2: 6 },
    { ref: 'João 14:27', livro: 'JHN', cap: 14, v1: 27, v2: 27 },
    { ref: 'João 15:5', livro: 'JHN', cap: 15, v1: 5, v2: 5 },
    { ref: 'João 8:12', livro: 'JHN', cap: 8, v1: 12, v2: 12 },
    { ref: 'Mateus 5:16', livro: 'MAT', cap: 5, v1: 16, v2: 16 },
    { ref: 'Mateus 22:37-39', livro: 'MAT', cap: 22, v1: 37, v2: 39 },
    { ref: 'Salmos 27:1', livro: 'PSA', cap: 27, v1: 1, v2: 1 },
    { ref: 'Salmos 30:5', livro: 'PSA', cap: 30, v1: 5, v2: 5 },
    { ref: 'Salmos 34:8', livro: 'PSA', cap: 34, v1: 8, v2: 8 },
    { ref: 'Salmos 51:10', livro: 'PSA', cap: 51, v1: 10, v2: 10 },
    { ref: 'Salmos 119:105', livro: 'PSA', cap: 119, v1: 105, v2: 105 },
    { ref: 'Salmos 133:1', livro: 'PSA', cap: 133, v1: 1, v2: 1 },
    { ref: 'Provérbios 15:1', livro: 'PRO', cap: 15, v1: 1, v2: 1 },
    { ref: 'Provérbios 17:17', livro: 'PRO', cap: 17, v1: 17, v2: 17 },
    { ref: 'Provérbios 31:25', livro: 'PRO', cap: 31, v1: 25, v2: 25 },
    { ref: 'Apocalipse 21:4', livro: 'REV', cap: 21, v1: 4, v2: 4 },
];

/** Evangélicos: só os 4 evangelhos (usado por !evangelho). */
const EVANGELHOS = ['MAT', 'MRK', 'LUK', 'JHN'];

/** Busca a referência "livro cap:verso[-verso2]" e devolve { livro, cap, v1, v2 }. */
function analisarReferencia(texto) {
    const normalizar = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const m = String(texto || '').trim().match(/^(.+?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
    if (!m) return null;
    const livro = LIVROS[normalizar(m[1])];
    if (!livro) return null;
    return {
        livro,
        cap: Number(m[2]),
        v1: m[3] ? Number(m[3]) : 1,
        v2: m[4] ? Number(m[4]) : (m[3] ? Number(m[3]) : null),
    };
}

module.exports = { LIVROS, POPULARES, EVANGELHOS, analisarReferencia };
