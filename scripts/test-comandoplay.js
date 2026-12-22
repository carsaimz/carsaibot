/**
 * scripts/test-comandoplay.js — Teste rápido do scraper contra o site real
 */
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const cp = require('../lib/comandoplay');

async function main() {
    const titulo = process.argv[2] || 'oppenheimer';
    console.log('=== 1) BUSCAR:', titulo);
    const resultados = await cp.buscar(titulo, 5);
    for (const r of resultados) console.log(`  - [${r.slug}] ${r.titulo} (${r.ano}) imdb=${r.imdb || '-'} imdbId=${r.imdbId || '-'} url=${r.url}`);
    if (!resultados.length) { console.log('  (sem resultados)'); return; }

    const melhor = cp.melhorResultado(resultados, titulo, '', '');
    console.log('=== 2) MELHOR MATCH:', melhor.titulo, melhor.url);

    console.log('=== 3) DETALHES (filme):');
    const filme = await cp.detalhesFilme(melhor.url);
    console.log('  servidores:', JSON.stringify(filme.servidores, null, 2));

    console.log('=== 4) DETALHES (série — temporadas):');
    const serie = await cp.detalhesSerie(melhor.url);
    if (serie) {
        for (const [t, eps] of Object.entries(serie.temporadas)) {
            console.log(`  T${t}: ${eps.length} eps | ep1 url=${eps[0].url} dl=${eps[0].urlDownload || '-'}`);
        }
    } else {
        console.log('  (não é série — sem var streaming)');
    }

    if (serie) {
        console.log('=== 5) EPISÓDIOS RESOLVIDOS (T1):');
        const t1 = await cp.episodiosResolvidos(melhor.url, 1, { max: 10 });
        for (const e of t1.episodios) console.log(`  E${e.ep}: ${e.url} (brstream=${e.brstream}) dl=${e.urlDownload || '-'}`);
    }

    console.log('=== 6) EMBED direto (série conhecida):');
    const res = await cp.resolverServidor('https://embedplay.icu/player.php?id=423131ca');
    console.log('  ', JSON.stringify(res, null, 2));
}

main().catch((e) => { console.error('ERRO:', e.message); process.exit(1); });
