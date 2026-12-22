/**
 * lib/comandoplay.js — Scraper do Comando Play (comandoplay.tv) para o CarsaiBot
 *
 * COMO O SITE FUNCIONA (mapeado em dezembro/2026):
 *   • Busca: tema "MovieWP" usa a API própria do WordPress
 *       GET https://comandoplay.tv/wp-json/moviewp/search/?keyword=<q>&nonce=<nonce>
 *     O nonce vem no HTML de qualquer página, em:
 *       var moviewpSearch = {"api":"...","nonce":"<hex>"};
 *     A resposta é JSON: {"<post_id>": {title, url, img, extra:{date, imdb, imdb_id}}}
 *   • Página de FILME: os servidores ficam no HTML dentro de
 *       <div onclick="servers(event)" class="multi">
 *         <a rel="modal" data-modal-type="iframe" href="https://watch.brstream.cc/watch?v=X">PRINCIPAL</a>
 *       </div>
 *   • Página de SÉRIE: dois objetos JS inline
 *       var streaming = {"s<temporada>_<episodio>": "https://watch.brstream.cc/watch?v=...", ...};
 *       var download  = {"s<temporada>_<episodio>": "https://...", ...};
 *   • Alguns servidores apontam para https://embedplay.icu/player.php?id=<id> — essa página
 *     é um "agregador" cujos BOTÕES contêm os players reais:
 *       <button onclick="playVideo('https://watch.brstream.cc/watch?v=...')">PRINCIPAL</button>
 *     Esta lib resolve esses embeds automaticamente e devolve sempre um link direto
 *     para o player final (de preferência watch.brstream.cc/watch?v=...).
 *
 * 🔧 CarsaiDev - CarsaiBot
 */

const BASE = 'https://comandoplay.tv';
const API_SEARCH = `${BASE}/wp-json/moviewp/search/`;
const TIMEOUT_MS = 15000;

/* Cache simples com TTL para não martelar o site a cada comando */
const cacheBusca = new Map(); // keyword normalizada -> { t, dados }
const cachePagina = new Map(); // url -> { t, dados }
const cacheEmbed = new Map(); // url embedplay -> [{label,url}]
const TTL_BUSCA = 10 * 60 * 1000;
const TTL_PAGINA = 30 * 60 * 1000;
const TTL_EMBED = 60 * 60 * 1000;

const HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
    'X-Requested-With': 'XMLHttpRequest',
};

const { execFile } = require('child_process');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ═════════════════════════ 1) HELPERS ═════════════════════════ */

/**
 * HTTP por curl: a Cloudflare bloqueia o fingerprint TLS do Node (403 em fetch),
 * mas deixa passar o curl com UA de navegador — e o curl existe em Termux/Linux/Mac.
 */
function curlGet(url, timeoutMs = TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
        const args = [
            '-s', '-L', // silencioso, segue redireções
            '--compressed',
            '-m', String(Math.ceil(timeoutMs / 1000)),
            '-A', HEADERS['User-Agent'],
            '-H', `Accept: ${HEADERS.Accept}`,
            '-H', `Accept-Language: ${HEADERS['Accept-Language']}`,
            '-H', `Referer: ${BASE}/`,
            '--retry', '1', '--max-filesize', '5242880',
            url,
        ];
        execFile('curl', args, { maxBuffer: 8 * 1024 * 1024, timeout: timeoutMs + 2000, windowsHide: true }, (err, stdout, stderr) => {
            if (err) return reject(new Error(`curl: ${err.message || (stderr || '').slice(0, 120)}`));
            if (!stdout || stdout.length < 10) return reject(new Error('curl: resposta vazia'));
            resolve(stdout);
        });
    });
}

/** Normaliza um título para comparação (sem acentos, minúsculas, sem pontuação). */
function normalizarTitulo(s) {
    return String(s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

/** Slug da URL do Comando Play: https://comandoplay.tv/the-boys/ -> "the-boys" */
function slugDe(url) {
    const m = String(url || '').match(/comandoplay\.tv\/([a-z0-9-]+)\/?$/i);
    return m ? m[1] : '';
}

async function fetchHTML(url) {
    const html = await curlGet(url);
    if (/Just a moment|challenge-platform|Checking your browser/i.test(html.slice(0, 2000))) {
        throw new Error('Cloudflare challenge: site pediu verificação de navegador');
    }
    return html;
}

async function fetchJSON(url) {
    const texto = await fetchHTML(url);
    try {
        return JSON.parse(texto);
    } catch {
        throw new Error('Resposta não é JSON (possível bloqueio do site)');
    }
}

/* ═════════════════════════ 2) NONCE ═════════════════════════ */

let nonceCache = { valor: '', t: 0 };

async function getNonce(force = false) {
    if (!force && nonceCache.valor && Date.now() - nonceCache.t < 30 * 60 * 1000) {
        return nonceCache.valor;
    }
    const html = await fetchHTML(BASE + '/');
    const m = html.match(/moviewpSearch\s*=\s*\{"api":"[^"]*","nonce":"([a-f0-9]+)"/);
    if (!m) throw new Error('Nonce do Comando Play não encontrado no HTML');
    nonceCache = { valor: m[1], t: Date.now() };
    return nonceCache.valor;
}

/* ═════════════════════════ 3) BUSCA ═════════════════════════ */

/**
 * Busca um título no Comando Play.
 * Devolve [{ id, titulo, url, slug, img, ano, imdb, imdbId }] (máx. `limite`).
 */
async function buscar(keyword, limite = 8) {
    const termo = String(keyword || '').trim();
    if (!termo) return [];
    const chave = normalizarTitulo(termo);
    const hit = cacheBusca.get(chave);
    if (hit && Date.now() - hit.t < TTL_BUSCA) return hit.dados.slice(0, limite);

    let nonce = await getNonce();
    let dados;
    try {
        dados = await fetchJSON(`${API_SEARCH}?keyword=${encodeURIComponent(termo)}&nonce=${nonce}`);
    } catch (e) {
        // Nonce pode ter expirado ou Cloudflare exigiu nova sessão: refresca uma vez
        nonce = await getNonce(true);
        dados = await fetchJSON(`${API_SEARCH}?keyword=${encodeURIComponent(termo)}&nonce=${nonce}`);
    }

    if (!dados || dados.error) return [];

    const lista = Object.values(dados)
        .filter((r) => r && typeof r.url === 'string')
        .map((r) => ({
            id: r.id,
            titulo: String(r.title || '').trim(),
            url: r.url,
            slug: slugDe(r.url),
            img: typeof r.img === 'string' ? r.img.replace(/^http:/, 'https:') : '',
            ano: r.extra && r.extra.date ? String(r.extra.date) : '',
            imdb: r.extra && r.extra.imdb ? String(r.extra.imdb) : '',
            imdbId: r.extra && r.extra.imdb_id ? String(r.extra.imdb_id) : '',
        }))
        .filter((r) => r.slug)
        .slice(0, Math.max(limite, 8));

    cacheBusca.set(chave, { t: Date.now(), dados: lista });
    return lista.slice(0, limite);
}

/** Escolhe o melhor resultado para um título TMDB (match por título normalizado, depois IMDb). */
function melhorResultado(resultados, titulo, ano, imdbId) {
    if (!resultados.length) return null;
    const alvo = normalizarTitulo(titulo);
    // 1) título igual (e ano próximo, se houver)
    let hit = resultados.find((r) => normalizarTitulo(r.titulo) === alvo &&
        (!ano || !r.ano || Math.abs(Number(r.ano) - Number(ano)) <= 1));
    if (hit) return hit;
    // 2) título igual sem ano
    hit = resultados.find((r) => normalizarTitulo(r.titulo) === alvo);
    if (hit) return hit;
    // 3) título do site contém o alvo (ou vice-versa)
    hit = resultados.find((r) => {
        const t = normalizarTitulo(r.titulo);
        return t.includes(alvo) || alvo.includes(t);
    });
    if (hit) return hit;
    // 4) mesmo IMDb
    if (imdbId) hit = resultados.find((r) => r.imdbId && r.imdbId === imdbId);
    if (hit) return hit;
    // 5) primeiro resultado (busca do site já ordena por relevância)
    return resultados[0];
}

/* ═════════════════════════ 4) PÁGINAS DE DETALHE ═════════════════════════ */

async function pagina(url) {
    const hit = cachePagina.get(url);
    if (hit && Date.now() - hit.t < TTL_PAGINA) return hit.dados;
    const html = await fetchHTML(url);
    cachePagina.set(url, { t: Date.now(), dados: html });
    return html;
}

/** Extrai `var streaming = {...}` e `var download = {...}` de uma página de série. */
function extrairMapas(html) {
    const pegar = (nome) => {
        const m = html.match(new RegExp(`var\\s+${nome}\\s*=\\s*(\\{[\\s\\S]*?\\})\\s*;`));
        if (!m) return null;
        const json = m[1].replace(/\\u([0-9a-fA-F]{4})/g, '\\u$1');
        try {
            return JSON.parse(json);
        } catch {
            // O WordPress escapa as barras: unescape manual
            try {
                return JSON.parse(json.replace(/\\\//g, '/'));
            } catch {
                return null;
            }
        }
    };
    const streaming = pegar('streaming');
    const download = pegar('download');
    if (!streaming) return null;
    const limpa = (mapa) => {
        const out = {};
        for (const [k, v] of Object.entries(mapa || {})) {
            if (typeof v !== 'string' || !/^https?:\/\//i.test(v)) continue;
            const mm = k.match(/^s(\d+)_(\d+)$/);
            if (!mm) continue;
            const temp = Number(mm[1]);
            const ep = Number(mm[2]);
            out[k] = { temp, ep, url: v.replace(/^http:/, 'https:') };
        }
        return out;
    };
    return { streaming: limpa(streaming), download: limpa(download) };
}

/** Extrai os servidores de um FILME (âncoras dentro dos divs class="multi"). */
function extrairServidoresFilme(html) {
    const servidores = [];
    const divs = html.match(/<div[^>]*class="multi"[^>]*>[\s\S]*?<\/div>/g) || [];
    for (const div of divs) {
        const ancoras = div.match(/<a[^>]*href="(https?:\/\/[^"]+)"[^>]*>([^<]*)<\/a>/g) || [];
        for (const a of ancoras) {
            const m = a.match(/href="(https?:\/\/[^"]+)"[^>]*>([^<]*)<\/a>/);
            if (!m) continue;
            const url = m[1].replace(/^http:/, 'https:');
            const rotulo = (m[2] || '').trim();
            // Ignora trailers do YouTube
            if (/youtube\.com|youtu\.be/i.test(url)) continue;
            servidores.push({ rotulo: rotulo || 'Servidor', url });
        }
    }
    return servidores;
}

/* ═════════════════════════ 5) RESOLVER EMBEDPLAY ═════════════════════════ */

/** É URL de embed (agregador) que precisa ser resolvida para o player real? */
function ehEmbed(url) {
    return /embedplay\.icu|embedplay\./i.test(url);
}

/** Página embedplay.icu: extrai os botões playVideo('URL'). */
function extrairBotoesEmbed(html) {
    const saida = [];
    const botoes = html.match(/onclick\s*=\s*["']playVideo\(\s*'(https?:\/\/[^']+)'[^)]*\)[^>]*>([^<]*)</g) || [];
    for (const b of botoes) {
        const m = b.match(/playVideo\(\s*'(https?:\/\/[^']+)'[^)]*\)[^>]*>([^<]*)</);
        if (m) saida.push({ url: m[1].replace(/^http:/, 'https:'), rotulo: (m[2] || '').trim() || 'Servidor' });
    }
    // Fallback: qualquer watch.brstream.cc no HTML
    if (!saida.length) {
        const m = html.match(/https?:\/\/[^\s"'<>]*watch\.brstream\.cc\/watch\?v=[A-Za-z0-9_-]+/i);
        if (m) saida.push({ url: m[0], rotulo: 'PRINCIPAL' });
    }
    return saida;
}

/** Preferência de player: brstream primeiro, depois os outros. */
function ordenarPlayers(lista) {
    return lista.slice().sort((a, b) => {
        const s = (x) => (/watch\.brstream\.cc/i.test(x.url) ? 0 : 1);
        return s(a) - s(b);
    });
}

/**
 * Resolve uma URL de servidor:
 *   • embedplay.icu -> busca o player real dentro da página (brstream primeiro)
 *   • qualquer outra -> devolve como está
 * Devolve [{ rotulo, url }] já ordenado (o primeiro é o recomendado).
 */
async function resolverServidor(url, profundidade = 0) {
    if (!url) return [];
    if (ehEmbed(url)) {
        const hit = cacheEmbed.get(url);
        if (hit && Date.now() - hit.t < TTL_EMBED) return hit.dados;
        try {
            const html = await pagina(url);
            const botoes = extrairBotoesEmbed(html);
            const ordenados = ordenarPlayers(botoes);
            if (ordenados.length) {
                cacheEmbed.set(url, { t: Date.now(), dados: ordenados });
                return ordenados;
            }
        } catch {
            /* cai no fallback abaixo */
        }
        if (profundidade < 1) return [{ rotulo: 'Player', url }];
        return [{ rotulo: 'Player', url }];
    }
    return [{ rotulo: 'Assistir', url }];
}

/** Resolve o melhor link "assistir" de uma URL (o primeiro brstream que encontrar). */
async function resolverMelhor(url) {
    const servidores = await resolverServidor(url);
    const br = servidores.find((s) => /watch\.brstream\.cc/i.test(s.url));
    return br || servidores[0] || null;
}

/* ═════════════════════════ 6) API ALTO NÍVEL ═════════════════════════ */

/**
 * FILME: { tipo:'filme', servidores: [{rotulo,url,resolvido:{rotulo,url}|null}] }
 * Resolve os embeds com concorrência limitada.
 */
async function detalhesFilme(url) {
    const html = await pagina(url);
    const servidores = extrairServidoresFilme(html);
    // Resolve os embeds (embedplay) com concorrência limitada para não martelar o site
    const RES = [];
    const fila = servidores.slice();
    const resolver = async () => {
        while (fila.length) {
            const s = fila.shift();
            const resolv = await resolverMelhor(s.url);
            RES.push({ ...s, resolvido: resolv });
        }
    };
    await Promise.all(Array.from({ length: Math.min(4, servidores.length) }, resolver));
    return { tipo: 'filme', url, servidores: RES };
}

/**
 * SÉRIE: {
 *   temporadas: { [temp]: { episodios: [{ep, url, urlDownload, brstream}] } },
 *   totalEpisodios
 * }
 * Não resolve embeds aqui (demora por temporada inteira); use resolverServidor()
 * na hora de exibir, ou use listarEpisodios().
 */
async function detalhesSerie(url) {
    const html = await pagina(url);
    const mapas = extrairMapas(html);
    if (!mapas) return null;
    const temporadas = {};
    for (const { temp, ep, url: u } of Object.values(mapas.streaming)) {
        if (!temporadas[temp]) temporadas[temp] = [];
        temporadas[temp].push({ ep, url: u, urlDownload: '' });
    }
    for (const { temp, ep, url: u } of Object.values(mapas.download || {})) {
        const lista = temporadas[temp];
        if (!lista) continue;
        const alvo = lista.find((e) => e.ep === ep);
        if (alvo) alvo.urlDownload = u;
    }
    for (const lista of Object.values(temporadas)) lista.sort((a, b) => a.ep - b.ep);
    const totalEpisodios = Object.values(temporadas).reduce((s, l) => s + l.length, 0);
    return { tipo: 'serie', url, temporadas, totalEpisodios, mapaDownload: mapas.download };
}

/**
 * Série + resolução de embeds de UMA temporada (para listagem de episódios).
 * Devolve { temp, episodios: [{ep, url, urlDownload, brstream}] } com url já
 * preferencialmente resolvida para watch.brstream.cc.
 */
async function episodiosResolvidos(url, temp, { max = 40, concorrencia = 5 } = {}) {
    const serie = await detalhesSerie(url);
    if (!serie) return null;
    const lista = serie.temporadas[temp];
    if (!lista) return null;
    const alvo = lista.slice(0, max);
    const saida = new Array(alvo.length);
    const fila = alvo.map((item, i) => ({ item, i }));
    const worker = async () => {
        while (fila.length) {
            const { item, i } = fila.shift();
            const resolv = await resolverServidor(item.url);
            const br = resolv.find((s) => /watch\.brstream\.cc/i.test(s.url));
            saida[i] = {
                ep: item.ep,
                url: (br || resolv[0] || item).url || item.url,
                urlDownload: item.urlDownload,
                brstream: !!(br && /watch\.brstream\.cc/i.test(br.url)),
            };
            await sleep(60); // espaçamento leve entre pedidos
        }
    };
    await Promise.all(Array.from({ length: Math.min(concorrencia, alvo.length) }, worker));
    return { temp, episodios: saida.filter(Boolean) };
}

/** Texto curto "disponível no Comando Play" para anexar à resposta de !filme/!serie. */
function linhaDisponibilidade() {
    return '🍿 *Disponível no Comando Play*';
}

module.exports = {
    BASE,
    buscar,
    melhorResultado,
    pagina,
    detalhesFilme,
    detalhesSerie,
    episodiosResolvidos,
    resolverServidor,
    resolverMelhor,
    extrairMapas,
    extrairServidoresFilme,
    normalizarTitulo,
    slugDe,
    linhaDisponibilidade,
    ehEmbed,
};
