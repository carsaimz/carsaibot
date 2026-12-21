/**
 * commands/animes.js - Animes Grátis para CarsaiBot (MODO LINK)
 *
 * Envia APENAS o link do episódio para assistir no navegador.
 * NÃO baixa, NÃO usa ffmpeg, NÃO consome disco (servidor com pouca RAM/disco).
 *
 * Atalhos rápidos:
 *   !animes <título>              -> detalhes do anime (com imagem)
 *   !animes <título> <ep>         -> link direto do episódio
 *   !animes aleatorio             -> anime aleatório
 *   !animes <número>              -> abrir item da última lista
 *
 * Subcomandos explícitos:
 *   !animes busca <termo>         -> lista de resultados
 *   !animes info <id|nome>        -> detalhes (com imagem)
 *   !animes play <nome> <ep>      -> link do episódio (compat)
 *   !animes eps [página]          -> episódios (após abrir)
 *   !animes ep <n>                -> link do ep (após abrir)
 *   !animes prox | ant            -> próximo / anterior
 *   !animes lista | alta | novos | dublados | generos | genero <nome>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

// const CMD = 'animes';
const API = (process.env.ANIMES_API || 'https://apigratuita-animesgratis-derq.vercel.app').replace(/\/+$/, '');
const TIMEOUT_MS = 20000;
const TTL_LISTA = 10 * 60 * 1000;
const TTL_SESSAO = 20 * 60 * 1000;
const POR_LISTA = 15;
const POR_PAGINA_EPS = 40;

// User-Agent de navegador (archive.org bloqueia UA vazio/curl em alguns nós)
const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

const http = (...a) => (global.fetch ? global.fetch(...a) : require('node-fetch')(...a));

/* ---------------- Utilidades ---------------- */
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const limpa = (s) => String(s ?? '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
const corta = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const urlOk = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class ErroApi extends Error {
    constructor(msg, status = 0) { super(msg); this.status = status; }
}

/* ---------------- API ---------------- */
async function request(path, { retries = 1 } = {}) {
    let ultimo;
    for (let i = 0; i <= retries; i++) {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
        try {
            const res = await http(API + path, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
            if (!res.ok) {
                let detalhe = '';
                try { const j = await res.json(); detalhe = j && j.erro ? String(j.erro) : ''; } catch { /* sem JSON */ }
                throw new ErroApi(detalhe || `A API respondeu com erro ${res.status}.`, res.status);
            }
            return await res.json();
        } catch (e) {
            ultimo = e instanceof ErroApi ? e : new ErroApi(
                e.name === 'AbortError' ? 'A API demorou demais para responder.' : (e.message || 'Falha ao acessar a API.')
            );
            if (ultimo.status >= 400 && ultimo.status < 500) break;
            if (i < retries) await sleep(500 * (i + 1));
        } finally { clearTimeout(t); }
    }
    throw ultimo;
}

function normAnime(a) {
    const eps = Array.isArray(a.episodios) ? a.episodios : [];
    const datas = eps.map((e) => e.criadoEm || e.data).filter(Boolean).sort();
    const titulo = limpa(a.titulo || a.animeTitulo || 'Sem título');
    return {
        id: String(a.id),
        titulo,
        capa: urlOk(a.capa),
        sinopse: limpa(a.sinopse),
        generos: Array.isArray(a.generos) ? a.generos.map(String) : [],
        emAlta: !!a.emAlta,
        dublado: /dublad/i.test(titulo),
        total: Number(a.totalEpisodios) || eps.length,
        atualizado: datas.length ? datas[datas.length - 1] : a.criadoEm || '',
        episodios: eps.map((e) => {
            const n = Number(e.numero ?? e.episodio ?? 0) || 0;
            return { id: String(e.id), numero: n, titulo: limpa(e.titulo) || `Episódio ${n}`, video: e.video ? String(e.video) : '' };
        }).sort((x, y) => x.numero - y.numero),
    };
}

let cacheLista = { t: 0, dados: null };
async function listaAnimes() {
    if (cacheLista.dados && Date.now() - cacheLista.t < TTL_LISTA) return cacheLista.dados;
    try {
        const d = await request('/animes');
        const arr = Array.isArray(d) ? d : Array.isArray(d && d.animes) ? d.animes : [];
        cacheLista = { t: Date.now(), dados: arr.filter((a) => a && a.id != null).map(normAnime) };
    } catch (e) {
        if (cacheLista.dados) return cacheLista.dados;
        throw e;
    }
    return cacheLista.dados;
}

async function detalheAnime(id) {
    try { return normAnime(await request('/anime/' + encodeURIComponent(id))); }
    catch (e) {
        const hit = (await listaAnimes().catch(() => [])).find((a) => a.id === String(id));
        if (!hit) throw e;
        return hit;
    }
}

async function urlEpisodio(token) {
    if (!token) throw new ErroApi('Este episódio não tem vídeo cadastrado.', 404);
    try {
        const d = await request('/play/' + encodeURIComponent(token), { retries: 2 });
        const u = urlOk(d && d.url);
        if (!u) throw new ErroApi('A API não devolveu um link de vídeo válido.', 502);
        return u;
    } catch (e) {
        if (e.status === 404) throw new ErroApi('Este episódio ainda não está disponível na API (token inválido).', 404);
        throw e;
    }
}

/**
 * Probe leve — NÃO baixa, NÃO grava em disco, NÃO bloqueia o envio.
 * Usa GET + "Range: bytes=0-0" (idêntico ao <video> do navegador).
 * Só marca "certain" quando o servidor responde 4xx explícito.
 * Timeout e 5xx são ignorados — o link vai do mesmo jeito.
 */
async function probeLink(url) {
    try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 6000);
        try {
            const res = await http(url, {
                signal: ctrl.signal,
                redirect: 'follow',
                headers: { 'User-Agent': UA, Range: 'bytes=0-0', Accept: 'video/mp4,video/*;q=0.9,*/*;q=0.8' },
            });
            try { await res.body?.cancel?.(); } catch { /* descarta 1 byte */ }
            return {
                ok: res.status >= 200 && res.status < 400,
                status: res.status,
                certain: res.status >= 400 && res.status < 500,
            };
        } finally { clearTimeout(t); }
    } catch {
        return { ok: false, status: 0, certain: false };
    }
}

/* ---------------- Sessão por usuário/chat ---------------- */
const sessoes = new Map();
function sessao(chave) {
    const s = sessoes.get(chave);
    if (s && Date.now() - s.t > TTL_SESSAO) { sessoes.delete(chave); return null; }
    return s || null;
}
function salvaSessao(chave, patch) {
    const s = { ...(sessao(chave) || {}), ...patch, t: Date.now() };
    sessoes.set(chave, s);
    if (sessoes.size > 500) for (const [k, v] of sessoes) if (Date.now() - v.t > TTL_SESSAO) sessoes.delete(k);
    return s;
}

/* ---------------- Textos ---------------- */
function textoLista(titulo, lista, p) {
    const mostra = lista.slice(0, POR_LISTA);
    const linhas = mostra.map((a, i) => `*${i + 1}.* ${corta(a.titulo, 48)}${a.dublado ? ' 🇧🇷' : ''} _(${a.total} ep.)_`);
    const resto = lista.length - mostra.length;
    return `🎌 *${titulo}*\n\n${linhas.join('\n')}` +
        (resto > 0 ? `\n\n_…e mais ${resto}. Refine a busca para ver outros._` : '') +
        `\n\n👉 *${p}${CMD} <número>* abre um · *${p}${CMD} <título> <ep>* vai direto ao link.`;
}

function textoEpisodios(anime, pagina, p) {
    const eps = anime.episodios;
    if (!eps.length) return '📭 Este anime ainda não tem episódios.';
    const paginas = Math.max(1, Math.ceil(eps.length / POR_PAGINA_EPS));
    const pg = Math.min(Math.max(1, pagina), paginas);
    const fatia = eps.slice((pg - 1) * POR_PAGINA_EPS, pg * POR_PAGINA_EPS);
    return `📺 *Episódios* (página ${pg}/${paginas})\n\n` +
        fatia.map((e) => `• *${e.numero}* – ${corta(e.titulo, 40)}`).join('\n') +
        `\n\n▶ *${p}${CMD} ep <número>* recebe o link` +
        (paginas > 1 ? `\n📄 *${p}${CMD} eps <página>* para ver mais` : '');
}

function ajuda(p) {
    return `🎌 *ANIMES GRÁTIS* _(modo link)_\n\n` +
        `*Atalhos rápidos:*\n` +
        `🔎 *${p}${CMD} <título>* – detalhes do anime\n` +
        `▶ *${p}${CMD} <título> <ep>* – link do episódio\n` +
        `🎲 *${p}${CMD} aleatorio* – anime aleatório\n` +
        `🔢 *${p}${CMD} <número>* – abrir da última lista\n\n` +
        `*Subcomandos:*\n` +
        `🔍 *${p}${CMD} buscar <nome>* – lista resultados\n` +
        `ℹ *${p}${CMD} info <id|nome>* – detalhes\n` +
        `🎬 *${p}${CMD} play <nome> <ep>* – link do ep\n` +
        `📄 *${p}${CMD} eps [página]* – episódios (após abrir)\n` +
        `▶ *${p}${CMD} ep <n>* – link do ep (após abrir)\n` +
        `⏭ *${p}${CMD} prox* / *ant* – navegar\n` +
        `📚 *${p}${CMD} lista* – todos os animes\n` +
        `🔥 *${p}${CMD} alta* · 🆕 *novos* · 🇧🇷 *dublados*\n` +
        `🏷 *${p}${CMD} generos* · *genero <nome>*\n\n` +
        `_Links abrem direto no navegador do celular._`;
}

/* ---------------- Comando ---------------- */
module.exports = {
    nome: CMD,
    descricao: 'Busca animes e envia o LINK dos episódios (API Animes Grátis)',
    categoria: 'download',
    aliases: ['animesgratis'],
    exemplo: '!animes naruto',

    executar: async (sock, msg, args, extra) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const chave = `${from}:${sender}`;
        const p = (extra && extra.config && extra.config.prefix) || '!';

        const dizer = (text) => sock.sendMessage(from, { text: text + footer() }, { quoted: msg });
        const reagir = (emoji) => sock.sendMessage(from, { react: { tex/**
 * commands/animes.js - Animes Grátis para CarsaiBot (MODO LINK)
 *
 * Envia APENAS o link do episódio para assistir no navegador.
 * NÃO baixa, NÃO usa ffmpeg, NÃO consome disco (servidor com pouca RAM/disco).
 *
 * Atalhos rápidos:
 *   !animes <título>              -> detalhes do anime (com imagem)
 *   !animes <título> <ep>         -> link direto do episódio
 *   !animes aleatorio             -> anime aleatório
 *   !animes <número>              -> abrir item da última lista
 *
 * Subcomandos explícitos:
 *   !animes busca <termo>         -> lista de resultados
 *   !animes info <id|nome>        -> detalhes (com imagem)
 *   !animes play <nome> <ep>      -> link do episódio (compat)
 *   !animes eps [página]          -> episódios (após abrir)
 *   !animes ep <n>                -> link do ep (após abrir)
 *   !animes prox | ant            -> próximo / anterior
 *   !animes lista | alta | novos | dublados | generos | genero <nome>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const CMD = 'animes';
const API = (process.env.ANIMES_API || 'https://apigratuita-animesgratis-derq.vercel.app').replace(/\/+$/, '');
const TIMEOUT_MS = 20000;
const TTL_LISTA = 10 * 60 * 1000;
const TTL_SESSAO = 20 * 60 * 1000;
const POR_LISTA = 15;
const POR_PAGINA_EPS = 40;

// User-Agent de navegador (archive.org bloqueia UA vazio/curl em alguns nós)
const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

const http = (...a) => (global.fetch ? global.fetch(...a) : require('node-fetch')(...a));

/* ---------------- Utilidades ---------------- */
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const limpa = (s) => String(s ?? '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
const corta = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const urlOk = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class ErroApi extends Error {
    constructor(msg, status = 0) { super(msg); this.status = status; }
}

/* ---------------- API ---------------- */
async function request(path, { retries = 1 } = {}) {
    let ultimo;
    for (let i = 0; i <= retries; i++) {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
        try {
            const res = await http(API + path, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
            if (!res.ok) {
                let detalhe = '';
                try { const j = await res.json(); detalhe = j && j.erro ? String(j.erro) : ''; } catch { /* sem JSON */ }
                throw new ErroApi(detalhe || `A API respondeu com erro ${res.status}.`, res.status);
            }
            return await res.json();
        } catch (e) {
            ultimo = e instanceof ErroApi ? e : new ErroApi(
                e.name === 'AbortError' ? 'A API demorou demais para responder.' : (e.message || 'Falha ao acessar a API.')
            );
            if (ultimo.status >= 400 && ultimo.status < 500) break;
            if (i < retries) await sleep(500 * (i + 1));
        } finally { clearTimeout(t); }
    }
    throw ultimo;
}

function normAnime(a) {
    const eps = Array.isArray(a.episodios) ? a.episodios : [];
    const datas = eps.map((e) => e.criadoEm || e.data).filter(Boolean).sort();
    const titulo = limpa(a.titulo || a.animeTitulo || 'Sem título');
    return {
        id: String(a.id),
        titulo,
        capa: urlOk(a.capa),
        sinopse: limpa(a.sinopse),
        generos: Array.isArray(a.generos) ? a.generos.map(String) : [],
        emAlta: !!a.emAlta,
        dublado: /dublad/i.test(titulo),
        total: Number(a.totalEpisodios) || eps.length,
        atualizado: datas.length ? datas[datas.length - 1] : a.criadoEm || '',
        episodios: eps.map((e) => {
            const n = Number(e.numero ?? e.episodio ?? 0) || 0;
            return { id: String(e.id), numero: n, titulo: limpa(e.titulo) || `Episódio ${n}`, video: e.video ? String(e.video) : '' };
        }).sort((x, y) => x.numero - y.numero),
    };
}

let cacheLista = { t: 0, dados: null };
async function listaAnimes() {
    if (cacheLista.dados && Date.now() - cacheLista.t < TTL_LISTA) return cacheLista.dados;
    try {
        const d = await request('/animes');
        const arr = Array.isArray(d) ? d : Array.isArray(d && d.animes) ? d.animes : [];
        cacheLista = { t: Date.now(), dados: arr.filter((a) => a && a.id != null).map(normAnime) };
    } catch (e) {
        if (cacheLista.dados) return cacheLista.dados;
        throw e;
    }
    return cacheLista.dados;
}

async function detalheAnime(id) {
    try { return normAnime(await request('/anime/' + encodeURIComponent(id))); }
    catch (e) {
        const hit = (await listaAnimes().catch(() => [])).find((a) => a.id === String(id));
        if (!hit) throw e;
        return hit;
    }
}

async function urlEpisodio(token) {
    if (!token) throw new ErroApi('Este episódio não tem vídeo cadastrado.', 404);
    try {
        const d = await request('/play/' + encodeURIComponent(token), { retries: 2 });
        const u = urlOk(d && d.url);
        if (!u) throw new ErroApi('A API não devolveu um link de vídeo válido.', 502);
        return u;
    } catch (e) {
        if (e.status === 404) throw new ErroApi('Este episódio ainda não está disponível na API (token inválido).', 404);
        throw e;
    }
}

/**
 * Probe leve — NÃO baixa, NÃO grava em disco, NÃO bloqueia o envio.
 * Usa GET + "Range: bytes=0-0" (idêntico ao <video> do navegador).
 * Só marca "certain" quando o servidor responde 4xx explícito.
 * Timeout e 5xx são ignorados — o link vai do mesmo jeito.
 */
async function probeLink(url) {
    try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 6000);
        try {
            const res = await http(url, {
                signal: ctrl.signal,
                redirect: 'follow',
                headers: { 'User-Agent': UA, Range: 'bytes=0-0', Accept: 'video/mp4,video/*;q=0.9,*/*;q=0.8' },
            });
            try { await res.body?.cancel?.(); } catch { /* descarta 1 byte */ }
            return {
                ok: res.status >= 200 && res.status < 400,
                status: res.status,
                certain: res.status >= 400 && res.status < 500,
            };
        } finally { clearTimeout(t); }
    } catch {
        return { ok: false, status: 0, certain: false };
    }
}

/* ---------------- Sessão por usuário/chat ---------------- */
const sessoes = new Map();
function sessao(chave) {
    const s = sessoes.get(chave);
    if (s && Date.now() - s.t > TTL_SESSAO) { sessoes.delete(chave); return null; }
    return s || null;
}
function salvaSessao(chave, patch) {
    const s = { ...(sessao(chave) || {}), ...patch, t: Date.now() };
    sessoes.set(chave, s);
    if (sessoes.size > 500) for (const [k, v] of sessoes) if (Date.now() - v.t > TTL_SESSAO) sessoes.delete(k);
    return s;
}

/* ---------------- Textos ---------------- */
function textoLista(titulo, lista, p) {
    const mostra = lista.slice(0, POR_LISTA);
    const linhas = mostra.map((a, i) => `*${i + 1}.* ${corta(a.titulo, 48)}${a.dublado ? ' 🇧🇷' : ''} _(${a.total} ep.)_`);
    const resto = lista.length - mostra.length;
    return `🎌 *${titulo}*\n\n${linhas.join('\n')}` +
        (resto > 0 ? `\n\n_…e mais ${resto}. Refine a busca para ver outros._` : '') +
        `\n\n👉 *${p}${CMD} <número>* abre um · *${p}${CMD} <título> <ep>* vai direto ao link.`;
}

function textoEpisodios(anime, pagina, p) {
    const eps = anime.episodios;
    if (!eps.length) return '📭 Este anime ainda não tem episódios.';
    const paginas = Math.max(1, Math.ceil(eps.length / POR_PAGINA_EPS));
    const pg = Math.min(Math.max(1, pagina), paginas);
    const fatia = eps.slice((pg - 1) * POR_PAGINA_EPS, pg * POR_PAGINA_EPS);
    return `📺 *Episódios* (página ${pg}/${paginas})\n\n` +
        fatia.map((e) => `• *${e.numero}* – ${corta(e.titulo, 40)}`).join('\n') +
        `\n\n▶ *${p}${CMD} ep <número>* recebe o link` +
        (paginas > 1 ? `\n📄 *${p}${CMD} eps <página>* para ver mais` : '');
}

function ajuda(p) {
    return `🎌 *ANIMES GRÁTIS* _(modo link)_\n\n` +
        `*Atalhos rápidos:*\n` +
        `🔎 *${p}${CMD} <título>* – detalhes do anime\n` +
        `▶ *${p}${CMD} <título> <ep>* – link do episódio\n` +
        `🎲 *${p}${CMD} aleatorio* – anime aleatório\n` +
        `🔢 *${p}${CMD} <número>* – abrir da última lista\n\n` +
        `*Subcomandos:*\n` +
        `🔍 *${p}${CMD} buscar <nome>* – lista resultados\n` +
        `ℹ *${p}${CMD} info <id|nome>* – detalhes\n` +
        `🎬 *${p}${CMD} play <nome> <ep>* – link do ep\n` +
        `📄 *${p}${CMD} eps [página]* – episódios (após abrir)\n` +
        `▶ *${p}${CMD} ep <n>* – link do ep (após abrir)\n` +
        `⏭ *${p}${CMD} prox* / *ant* – navegar\n` +
        `📚 *${p}${CMD} lista* – todos os animes\n` +
        `🔥 *${p}${CMD} alta* · 🆕 *novos* · 🇧🇷 *dublados*\n` +
        `🏷 *${p}${CMD} generos* · *genero <nome>*\n\n` +
        `_Links abrem direto no navegador do celular._`;
}

/* ---------------- Comando ---------------- */
module.exports = {
    nome: 'animes',
    descricao: 'Busca animes e envia o LINK dos episódios (API Animes Grátis)',
    categoria: 'download',
    aliases: ['animesgratis','ag','assistiranimes'],
    exemplo: '!animes naruto',

    executar: async (sock, msg, args, extra) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const chave = `${from}:${sender}`;
        const p = (extra && extra.config && extra.config.prefix) || '!';

        const dizer = (text) => sock.sendMessage(from, { text: text + footer() }, { quoted: msg });
        const reagir = (emoji) => sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {});

        async function mostrarLista(titulo, lista) {
            if (!lista.length) return dizer('😕 Nada encontrado. Tente outro termo.');
            salvaSessao(chave, { resultados: lista.slice(0, POR_LISTA) });
            return dizer(textoLista(titulo, lista, p));
        }

        async function buscar(termos) {
            const palavras = norm(termos.join(' ')).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            return mostrarLista(`Resultados para "${termos.join(' ')}"`, achados);
        }

        async function mostrarAnime(a) {
            salvaSessao(chave, { anime: a, ultimoEp: null });
            const info = `🎌 *${a.titulo}*\n` +
                `🏷 ${a.generos.join(', ') || 'Sem gênero'}\n` +
                `📺 ${a.episodios.length} episódios · ${a.dublado ? 'Dublado' : 'Legendado'}\n\n` +
                `${corta(a.sinopse || 'Sem sinopse.', 600)}`;
            if (a.capa) {
                await sock.sendMessage(from, { image: { url: a.capa }, caption: info + footer() }, { quoted: msg })
                    .catch(() => dizer(info));
            } else await dizer(info);
            if (a.episodios.length) await dizer(textoEpisodios(a, 1, p));
        }

        async function abrir(n) {
            const s = sessao(chave);
            if (!s || !s.resultados) return dizer(`❓ Faça uma busca antes: *${p}${CMD} <nome>*`);
            const item = s.resultados[n - 1];
            if (!item) return dizer(`❌ Número inválido. Escolha de 1 a ${s.resultados.length}.`);
            await reagir('⏳');
            const a = await detalheAnime(item.id);
            await mostrarAnime(a);
            return reagir('✅');
        }

        // !animes <título> -> detalhes (1 resultado) ou lista (múltiplos)
        async function abrirPorTitulo(termos) {
            const palavras = norm(termos.join(' ')).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            if (!achados.length) return dizer(`😕 Nada encontrado para "*${termos.join(' ')}*".`);
            if (achados.length === 1) {
                salvaSessao(chave, { resultados: achados });
                const a = await detalheAnime(achados[0].id);
                await mostrarAnime(a);
                return;
            }
            return mostrarLista(`Resultados para "${termos.join(' ')}"`, achados);
        }

        // !animes <título> <ep> (ou !animes play <título> <ep>) -> link direto
        async function abrirTituloEEnviarEp(titulo, epNum) {
            const palavras = norm(titulo).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            if (!achados.length) return dizer(`😕 Nada encontrado para "*${titulo}*".`);
            if (achados.length > 1) {
                salvaSessao(chave, { resultados: achados.slice(0, POR_LISTA) });
                const linhas = achados.slice(0, POR_LISTA).map((a, i) => `*${i + 1}.* ${corta(a.titulo, 48)}`).join('\n');
                return dizer(`🔎 *"${titulo}"* retornou ${achados.length} resultados:\n\n${linhas}\n\n👉 Seja mais específico: *${p}${CMD} <título completo> ${epNum}*\nOu abra um (*${p}${CMD} <número>*) e depois *${p}${CMD} ep ${epNum}*`);
            }
            const a = await detalheAnime(achados[0].id);
            salvaSessao(chave, { anime: a, resultados: achados, ultimoEp: null });
            return enviarLinkEp(epNum);
        }

        // !animes info <id|nome>
        async function infoDetalhes(alvo) {
            const todos = await listaAnimes();
            let hit = todos.find((a) => a.id === String(alvo));
            if (!hit) {
                const q = norm(alvo);
                hit = todos.find((a) => norm(a.titulo) === q) || todos.find((a) => norm(a.titulo).includes(q));
            }
            if (!hit) return dizer(`❌ Anime "*${alvo}*" não encontrado.`);
            const a = await detalheAnime(hit.id);
            salvaSessao(chave, { resultados: [hit] });
            await mostrarAnime(a);
        }

        // Envia o LINK do episódio (sessão do anime já aberta)
        async function enviarLinkEp(numero) {
            const s = sessao(chave);
            if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>* e depois *${p}${CMD} ep <número>*.`);
            const ep = s.anime.episodios.find((e) => e.numero === numero);
            if (!ep) return dizer(`❌ Episódio ${numero} não existe. Veja *${p}${CMD} eps*.`);

            await reagir('⏳');
            const urlVideo = await urlEpisodio(ep.video);
            salvaSessao(chave, { ultimoEp: ep.numero });

            const probe = await probeLink(urlVideo);

            const nomeEp = /^Epis[oó]dio/i.test(ep.titulo)
                ? `Episódio ${ep.numero}`
                : `Episódio ${ep.numero} – ${ep.titulo}`;

            let texto = `🎌 *${s.anime.titulo}*\n` +
                `📺 *${nomeEp}*\n\n` +
                `🔗 *Link para assistir:*\n${urlVideo}\n\n` +
                `_Abra no navegador do celular (Chrome, Firefox, Samsung Internet)._`;

            if (probe.certain) {
                texto += `\n\n⚠️ _Aviso: o servidor de vídeo respondeu ${probe.status} — o link pode estar fora do ar._`;
            }

            await dizer(texto);
            return reagir('✅');
        }

        const despachar = async () => {
            // ---------- Sem argumentos: home ----------
            if (!args.length) {
                const todos = await listaAnimes();
                const alta = todos.filter((a) => a.emAlta);
                const base = alta.length ? alta : todos;
                salvaSessao(chave, { resultados: base.slice(0, POR_LISTA) });
                return dizer(ajuda(p) + '\n\n' + textoLista(alta.length ? 'Em alta' : 'Animes', base, p));
            }

            const sub = norm(args[0]);
            const resto = args.slice(1);
            const ultimo = args[args.length - 1];
            const ultimoEhNumero = /^\d+$/.test(ultimo);

            // ---------- Subcomandos explícitos ----------
            if (sub === 'ajuda' || sub === 'help') return dizer(ajuda(p));

            if (sub === 'buscar' || sub === 'b' || sub === 'search') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} buscar <nome>*`);
                return buscar(resto);
            }

            if (sub === 'info' || sub === 'i') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} info <id|nome>*`);
                return infoDetalhes(resto.join(' '));
            }

            if (sub === 'lista') {
                await sock.sendMessage(from, { text: '⏳ Carregando catálogo...' }, { quoted: msg });
                return mostrarLista('Todos os animes', await listaAnimes());
            }

            if (sub === 'alta') return mostrarLista('Em alta', (await listaAnimes()).filter((a) => a.emAlta));
            if (sub === 'novos') return mostrarLista('Atualizados recentemente',
                [...(await listaAnimes())].sort((a, b) => (Date.parse(b.atualizado) || 0) - (Date.parse(a.atualizado) || 0)));
            if (sub === 'dublados') return mostrarLista('Dublados', (await listaAnimes()).filter((a) => a.dublado));

            if (sub === 'generos') {
                const cont = new Map();
                (await listaAnimes()).forEach((a) => a.generos.forEach((g) => cont.set(g, (cont.get(g) || 0) + 1)));
                const txt = [...cont].sort((a, b) => b[1] - a[1]).map(([g, n]) => `• ${g} _(${n})_`).join('\n');
                return dizer(`🏷 *Gêneros*\n\n${txt}\n\n👉 *${p}${CMD} genero <nome>*`);
            }
            if (sub === 'genero') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} genero <nome>* (veja *${p}${CMD} generos*)`);
                const g = norm(resto.join(' '));
                return mostrarLista(`Gênero: ${resto.join(' ')}`,
                    (await listaAnimes()).filter((a) => a.generos.some((x) => norm(x) === g)));
            }

            // ---------- Anime aleatório ----------
            if (sub === 'aleatorio' || sub === 'random' || sub === 'rnd' || sub === 'rand') {
                const todos = await listaAnimes();
                if (!todos.length) return dizer('😕 Sem animes no catálogo.');
                const escolhido = todos[Math.floor(Math.random() * todos.length)];
                const completa = await detalheAnime(escolhido.id).catch(() => escolhido);
                await reagir('🎲');
                await mostrarAnime(completa);
                return reagir('✅');
            }

            // ---------- Sessão: eps, ep, prox, ant ----------
            if (sub === 'eps') {
                const s = sessao(chave);
                if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>*.`);
                return dizer(textoEpisodios(s.anime, parseInt(resto[0], 10) || 1, p));
            }
            if (sub === 'ep') {
                const n = parseInt(resto[0], 10);
                if (!Number.isFinite(n)) return dizer(`❓ Use: *${p}${CMD} ep <número>*`);
                return enviarLinkEp(n);
            }
            if (sub === 'prox' || sub === 'ant') {
                const s = sessao(chave);
                if (!s || !s.anime || s.ultimoEp == null) return dizer(`❓ Abra um episódio primeiro: *${p}${CMD} ep <número>*.`);
                const eps = s.anime.episodios;
                const i = eps.findIndex((e) => e.numero === s.ultimoEp) + (sub === 'prox' ? 1 : -1);
                if (!eps[i]) return dizer(sub === 'prox' ? '🏁 Você já está no último episódio.' : '⏮ Este é o primeiro episódio.');
                return enviarLinkEp(eps[i].numero);
            }

            // ---------- !animes play <nome> <ep> (compat) ----------
            if (sub === 'play' || sub === 'assistir' || sub === 'p') {
                if (resto.length < 2 || !/^\d+$/.test(resto[resto.length - 1])) {
                    return dizer(`❓ Use: *${p}${CMD} play <nome> <ep>*`);
                }
                const epNum = parseInt(resto[resto.length - 1], 10);
                const titulo = resto.slice(0, -1).join(' ');
                return abrirTituloEEnviarEp(titulo, epNum);
            }

            // ---------- Atalho: !animes <título> <ep> ----------
            if (args.length >= 2 && ultimoEhNumero) {
                const epNum = parseInt(ultimo, 10);
                const titulo = args.slice(0, -1).join(' ');
                return abrirTituloEEnviarEp(titulo, epNum);
            }

            // ---------- Atalho: !animes <número> (abrir da última lista) ----------
            if (args.length === 1 && ultimoEhNumero) {
                const s0 = sessao(chave);
                const n = parseInt(ultimo, 10);
                if (s0 && s0.resultados && n >= 1 && n <= s0.resultados.length) return abrir(n);
                // Se não está na lista, cai no fallback (busca pelo número como título — ex.: anime "86")
            }

            // ---------- Default: !animes <título> -> detalhes ou lista ----------
            return abrirPorTitulo(args);
        };

        try {
            await despachar();
        } catch (e) {
            console.error(`[${CMD}]`, e);
            const indisponivel = e && e.status === 404;
            return dizer(`⚠ *${indisponivel ? 'Indisponível' : 'Não foi possível concluir'}:* ${(e && e.message) || 'Erro inesperado.'}` +
                (indisponivel ? '' : '\n_Tente novamente em instantes._'));
        }
    },
};
/* CarsaiBot - carsai - CarsaiDev */t/**
 * commands/animes.js - Animes Grátis para CarsaiBot (MODO LINK)
 *
 * Envia APENAS o link do episódio para assistir no navegador.
 * NÃO baixa, NÃO usa ffmpeg, NÃO consome disco (servidor com pouca RAM/disco).
 *
 * Atalhos rápidos:
 *   !animes <título>              -> detalhes do anime (com imagem)
 *   !animes <título> <ep>         -> link direto do episódio
 *   !animes aleatorio             -> anime aleatório
 *   !animes <número>              -> abrir item da última lista
 *
 * Subcomandos explícitos:
 *   !animes busca <termo>         -> lista de resultados
 *   !animes info <id|nome>        -> detalhes (com imagem)
 *   !animes play <nome> <ep>      -> link do episódio (compat)
 *   !animes eps [página]          -> episódios (após abrir)
 *   !animes ep <n>                -> link do ep (após abrir)
 *   !animes prox | ant            -> próximo / anterior
 *   !animes lista | alta | novos | dublados | generos | genero <nome>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const CMD = 'animes';
const API = (process.env.ANIMES_API || 'https://apigratuita-animesgratis-derq.vercel.app').replace(/\/+$/, '');
const TIMEOUT_MS = 20000;
const TTL_LISTA = 10 * 60 * 1000;
const TTL_SESSAO = 20 * 60 * 1000;
const POR_LISTA = 15;
const POR_PAGINA_EPS = 40;

// User-Agent de navegador (archive.org bloqueia UA vazio/curl em alguns nós)
const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

const http = (...a) => (global.fetch ? global.fetch(...a) : require('node-fetch')(...a));

/* ---------------- Utilidades ---------------- */
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const limpa = (s) => String(s ?? '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
const corta = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const urlOk = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class ErroApi extends Error {
    constructor(msg, status = 0) { super(msg); this.status = status; }
}

/* ---------------- API ---------------- */
async function request(path, { retries = 1 } = {}) {
    let ultimo;
    for (let i = 0; i <= retries; i++) {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
        try {
            const res = await http(API + path, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
            if (!res.ok) {
                let detalhe = '';
                try { const j = await res.json(); detalhe = j && j.erro ? String(j.erro) : ''; } catch { /* sem JSON */ }
                throw new ErroApi(detalhe || `A API respondeu com erro ${res.status}.`, res.status);
            }
            return await res.json();
        } catch (e) {
            ultimo = e instanceof ErroApi ? e : new ErroApi(
                e.name === 'AbortError' ? 'A API demorou demais para responder.' : (e.message || 'Falha ao acessar a API.')
            );
            if (ultimo.status >= 400 && ultimo.status < 500) break;
            if (i < retries) await sleep(500 * (i + 1));
        } finally { clearTimeout(t); }
    }
    throw ultimo;
}

function normAnime(a) {
    const eps = Array.isArray(a.episodios) ? a.episodios : [];
    const datas = eps.map((e) => e.criadoEm || e.data).filter(Boolean).sort();
    const titulo = limpa(a.titulo || a.animeTitulo || 'Sem título');
    return {
        id: String(a.id),
        titulo,
        capa: urlOk(a.capa),
        sinopse: limpa(a.sinopse),
        generos: Array.isArray(a.generos) ? a.generos.map(String) : [],
        emAlta: !!a.emAlta,
        dublado: /dublad/i.test(titulo),
        total: Number(a.totalEpisodios) || eps.length,
        atualizado: datas.length ? datas[datas.length - 1] : a.criadoEm || '',
        episodios: eps.map((e) => {
            const n = Number(e.numero ?? e.episodio ?? 0) || 0;
            return { id: String(e.id), numero: n, titulo: limpa(e.titulo) || `Episódio ${n}`, video: e.video ? String(e.video) : '' };
        }).sort((x, y) => x.numero - y.numero),
    };
}

let cacheLista = { t: 0, dados: null };
async function listaAnimes() {
    if (cacheLista.dados && Date.now() - cacheLista.t < TTL_LISTA) return cacheLista.dados;
    try {
        const d = await request('/animes');
        const arr = Array.isArray(d) ? d : Array.isArray(d && d.animes) ? d.animes : [];
        cacheLista = { t: Date.now(), dados: arr.filter((a) => a && a.id != null).map(normAnime) };
    } catch (e) {
        if (cacheLista.dados) return cacheLista.dados;
        throw e;
    }
    return cacheLista.dados;
}

async function detalheAnime(id) {
    try { return normAnime(await request('/anime/' + encodeURIComponent(id))); }
    catch (e) {
        const hit = (await listaAnimes().catch(() => [])).find((a) => a.id === String(id));
        if (!hit) throw e;
        return hit;
    }
}

async function urlEpisodio(token) {
    if (!token) throw new ErroApi('Este episódio não tem vídeo cadastrado.', 404);
    try {
        const d = await request('/play/' + encodeURIComponent(token), { retries: 2 });
        const u = urlOk(d && d.url);
        if (!u) throw new ErroApi('A API não devolveu um link de vídeo válido.', 502);
        return u;
    } catch (e) {
        if (e.status === 404) throw new ErroApi('Este episódio ainda não está disponível na API (token inválido).', 404);
        throw e;
    }
}

/**
 * Probe leve — NÃO baixa, NÃO grava em disco, NÃO bloqueia o envio.
 * Usa GET + "Range: bytes=0-0" (idêntico ao <video> do navegador).
 * Só marca "certain" quando o servidor responde 4xx explícito.
 * Timeout e 5xx são ignorados — o link vai do mesmo jeito.
 */
async function probeLink(url) {
    try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 6000);
        try {
            const res = await http(url, {
                signal: ctrl.signal,
                redirect: 'follow',
                headers: { 'User-Agent': UA, Range: 'bytes=0-0', Accept: 'video/mp4,video/*;q=0.9,*/*;q=0.8' },
            });
            try { await res.body?.cancel?.(); } catch { /* descarta 1 byte */ }
            return {
                ok: res.status >= 200 && res.status < 400,
                status: res.status,
                certain: res.status >= 400 && res.status < 500,
            };
        } finally { clearTimeout(t); }
    } catch {
        return { ok: false, status: 0, certain: false };
    }
}

/* ---------------- Sessão por usuário/chat ---------------- */
const sessoes = new Map();
function sessao(chave) {
    const s = sessoes.get(chave);
    if (s && Date.now() - s.t > TTL_SESSAO) { sessoes.delete(chave); return null; }
    return s || null;
}
function salvaSessao(chave, patch) {
    const s = { ...(sessao(chave) || {}), ...patch, t: Date.now() };
    sessoes.set(chave, s);
    if (sessoes.size > 500) for (const [k, v] of sessoes) if (Date.now() - v.t > TTL_SESSAO) sessoes.delete(k);
    return s;
}

/* ---------------- Textos ---------------- */
function textoLista(titulo, lista, p) {
    const mostra = lista.slice(0, POR_LISTA);
    const linhas = mostra.map((a, i) => `*${i + 1}.* ${corta(a.titulo, 48)}${a.dublado ? ' 🇧🇷' : ''} _(${a.total} ep.)_`);
    const resto = lista.length - mostra.length;
    return `🎌 *${titulo}*\n\n${linhas.join('\n')}` +
        (resto > 0 ? `\n\n_…e mais ${resto}. Refine a busca para ver outros._` : '') +
        `\n\n👉 *${p}${CMD} <número>* abre um · *${p}${CMD} <título> <ep>* vai direto ao link.`;
}

function textoEpisodios(anime, pagina, p) {
    const eps = anime.episodios;
    if (!eps.length) return '📭 Este anime ainda não tem episódios.';
    const paginas = Math.max(1, Math.ceil(eps.length / POR_PAGINA_EPS));
    const pg = Math.min(Math.max(1, pagina), paginas);
    const fatia = eps.slice((pg - 1) * POR_PAGINA_EPS, pg * POR_PAGINA_EPS);
    return `📺 *Episódios* (página ${pg}/${paginas})\n\n` +
        fatia.map((e) => `• *${e.numero}* – ${corta(e.titulo, 40)}`).join('\n') +
        `\n\n▶ *${p}${CMD} ep <número>* recebe o link` +
        (paginas > 1 ? `\n📄 *${p}${CMD} eps <página>* para ver mais` : '');
}

function ajuda(p) {
    return `🎌 *ANIMES GRÁTIS* _(modo link)_\n\n` +
        `*Atalhos rápidos:*\n` +
        `🔎 *${p}${CMD} <título>* – detalhes do anime\n` +
        `▶ *${p}${CMD} <título> <ep>* – link do episódio\n` +
        `🎲 *${p}${CMD} aleatorio* – anime aleatório\n` +
        `🔢 *${p}${CMD} <número>* – abrir da última lista\n\n` +
        `*Subcomandos:*\n` +
        `🔍 *${p}${CMD} buscar <nome>* – lista resultados\n` +
        `ℹ *${p}${CMD} info <id|nome>* – detalhes\n` +
        `🎬 *${p}${CMD} play <nome> <ep>* – link do ep\n` +
        `📄 *${p}${CMD} eps [página]* – episódios (após abrir)\n` +
        `▶ *${p}${CMD} ep <n>* – link do ep (após abrir)\n` +
        `⏭ *${p}${CMD} prox* / *ant* – navegar\n` +
        `📚 *${p}${CMD} lista* – todos os animes\n` +
        `🔥 *${p}${CMD} alta* · 🆕 *novos* · 🇧🇷 *dublados*\n` +
        `🏷 *${p}${CMD} generos* · *genero <nome>*\n\n` +
        `_Links abrem direto no navegador do celular._`;
}

/* ---------------- Comando ---------------- */
module.exports = {
    nome: CMD,
    descricao: 'Busca animes e envia o LINK dos episódios (API Animes Grátis)',
    categoria: 'download',
    aliases: ['animesgratis'],
    exemplo: '!animes naruto',

    executar: async (sock, msg, args, extra) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const chave = `${from}:${sender}`;
        const p = (extra && extra.config && extra.config.prefix) || '!';

        const dizer = (text) => sock.sendMessage(from, { text: text + footer() }, { quoted: msg });
        const reagir = (emoji) => sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {});

        async function mostrarLista(titulo, lista) {
            if (!lista.length) return dizer('😕 Nada encontrado. Tente outro termo.');
            salvaSessao(chave, { resultados: lista.slice(0, POR_LISTA) });
            return dizer(textoLista(titulo, lista, p));
        }

        async function buscar(termos) {
            const palavras = norm(termos.join(' ')).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            return mostrarLista(`Resultados para "${termos.join(' ')}"`, achados);
        }

        async function mostrarAnime(a) {
            salvaSessao(chave, { anime: a, ultimoEp: null });
            const info = `🎌 *${a.titulo}*\n` +
                `🏷 ${a.generos.join(', ') || 'Sem gênero'}\n` +
                `📺 ${a.episodios.length} episódios · ${a.dublado ? 'Dublado' : 'Legendado'}\n\n` +
                `${corta(a.sinopse || 'Sem sinopse.', 600)}`;
            if (a.capa) {
                await sock.sendMessage(from, { image: { url: a.capa }, caption: info + footer() }, { quoted: msg })
                    .catch(() => dizer(info));
            } else await dizer(info);
            if (a.episodios.length) await dizer(textoEpisodios(a, 1, p));
        }

        async function abrir(n) {
            const s = sessao(chave);
            if (!s || !s.resultados) return dizer(`❓ Faça uma busca antes: *${p}${CMD} <nome>*`);
            const item = s.resultados[n - 1];
            if (!item) return dizer(`❌ Número inválido. Escolha de 1 a ${s.resultados.length}.`);
            await reagir('⏳');
            const a = await detalheAnime(item.id);
            await mostrarAnime(a);
            return reagir('✅');
        }

        // !animes <título> -> detalhes (1 resultado) ou lista (múltiplos)
        async function abrirPorTitulo(termos) {
            const palavras = norm(termos.join(' ')).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            if (!achados.length) return dizer(`😕 Nada encontrado para "*${termos.join(' ')}*".`);
            if (achados.length === 1) {
                salvaSessao(chave, { resultados: achados });
                const a = await detalheAnime(achados[0].id);
                await mostrarAnime(a);
                return;
            }
            return mostrarLista(`Resultados para "${termos.join(' ')}"`, achados);
        }

        // !animes <título> <ep> (ou !animes play <título> <ep>) -> link direto
        async function abrirTituloEEnviarEp(titulo, epNum) {
            const palavras = norm(titulo).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            if (!achados.length) return dizer(`😕 Nada encontrado para "*${titulo}*".`);
            if (achados.length > 1) {
                salvaSessao(chave, { resultados: achados.slice(0, POR_LISTA) });
                const linhas = achados.slice(0, POR_LISTA).map((a, i) => `*${i + 1}.* ${corta(a.titulo, 48)}`).join('\n');
                return dizer(`🔎 *"${titulo}"* retornou ${achados.length} resultados:\n\n${linhas}\n\n👉 Seja mais específico: *${p}${CMD} <título completo> ${epNum}*\nOu abra um (*${p}${CMD} <número>*) e depois *${p}${CMD} ep ${epNum}*`);
            }
            const a = await detalheAnime(achados[0].id);
            salvaSessao(chave, { anime: a, resultados: achados, ultimoEp: null });
            return enviarLinkEp(epNum);
        }

        // !animes info <id|nome>
        async function infoDetalhes(alvo) {
            const todos = await listaAnimes();
            let hit = todos.find((a) => a.id === String(alvo));
            if (!hit) {
                const q = norm(alvo);
                hit = todos.find((a) => norm(a.titulo) === q) || todos.find((a) => norm(a.titulo).includes(q));
            }
            if (!hit) return dizer(`❌ Anime "*${alvo}*" não encontrado.`);
            const a = await detalheAnime(hit.id);
            salvaSessao(chave, { resultados: [hit] });
            await mostrarAnime(a);
        }

        // Envia o LINK do episódio (sessão do anime já aberta)
        async function enviarLinkEp(numero) {
            const s = sessao(chave);
            if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>* e depois *${p}${CMD} ep <número>*.`);
            const ep = s.anime.episodios.find((e) => e.numero === numero);
            if (!ep) return dizer(`❌ Episódio ${numero} não existe. Veja *${p}${CMD} eps*.`);

            await reagir('⏳');
            const urlVideo = await urlEpisodio(ep.video);
            salvaSessao(chave, { ultimoEp: ep.numero });

            const probe = await probeLink(urlVideo);

            const nomeEp = /^Epis[oó]dio/i.test(ep.titulo)
                ? `Episódio ${ep.numero}`
                : `Episódio ${ep.numero} – ${ep.titulo}`;

            let texto = `🎌 *${s.anime.titulo}*\n` +
                `📺 *${nomeEp}*\n\n` +
                `🔗 *Link para assistir:*\n${urlVideo}\n\n` +
                `_Abra no navegador do celular (Chrome, Firefox, Samsung Internet)._`;

            if (probe.certain) {
                texto += `\n\n⚠️ _Aviso: o servidor de vídeo respondeu ${probe.status} — o link pode estar fora do ar._`;
            }

            await dizer(texto);
            return reagir('✅');
        }

        const despachar = async () => {
            // ---------- Sem argumentos: home ----------
            if (!args.length) {
                const todos = await listaAnimes();
                const alta = todos.filter((a) => a.emAlta);
                const base = alta.length ? alta : todos;
                salvaSessao(chave, { resultados: base.slice(0, POR_LISTA) });
                return dizer(ajuda(p) + '\n\n' + textoLista(alta.length ? 'Em alta' : 'Animes', base, p));
            }

            const sub = norm(args[0]);
            const resto = args.slice(1);
            const ultimo = args[args.length - 1];
            const ultimoEhNumero = /^\d+$/.test(ultimo);

            // ---------- Subcomandos explícitos ----------
            if (sub === 'ajuda' || sub === 'help') return dizer(ajuda(p));

            if (sub === 'buscar' || sub === 'b' || sub === 'search') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} buscar <nome>*`);
                return buscar(resto);
            }

            if (sub === 'info' || sub === 'i') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} info <id|nome>*`);
                return infoDetalhes(resto.join(' '));
            }

            if (sub === 'lista') {
                await sock.sendMessage(from, { text: '⏳ Carregando catálogo...' }, { quoted: msg });
                return mostrarLista('Todos os animes', await listaAnimes());
            }

            if (sub === 'alta') return mostrarLista('Em alta', (await listaAnimes()).filter((a) => a.emAlta));
            if (sub === 'novos') return mostrarLista('Atualizados recentemente',
                [...(await listaAnimes())].sort((a, b) => (Date.parse(b.atualizado) || 0) - (Date.parse(a.atualizado) || 0)));
            if (sub === 'dublados') return mostrarLista('Dublados', (await listaAnimes()).filter((a) => a.dublado));

            if (sub === 'generos') {
                const cont = new Map();
                (await listaAnimes()).forEach((a) => a.generos.forEach((g) => cont.set(g, (cont.get(g) || 0) + 1)));
                const txt = [...cont].sort((a, b) => b[1] - a[1]).map(([g, n]) => `• ${g} _(${n})_`).join('\n');
                return dizer(`🏷 *Gêneros*\n\n${txt}\n\n👉 *${p}${CMD} genero <nome>*`);
            }
            if (sub === 'genero') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} genero <nome>* (veja *${p}${CMD} generos*)`);
                const g = norm(resto.join(' '));
                return mostrarLista(`Gênero: ${resto.join(' ')}`,
                    (await listaAnimes()).filter((a) => a.generos.some((x) => norm(x) === g)));
            }

            // ---------- Anime aleatório ----------
            if (sub === 'aleatorio' || sub === 'random' || sub === 'rnd' || sub === 'rand') {
                const todos = await listaAnimes();
                if (!todos.length) return dizer('😕 Sem animes no catálogo.');
                const escolhido = todos[Math.floor(Math.random() * todos.length)];
                const completa = await detalheAnime(escolhido.id).catch(() => escolhido);
                await reagir('🎲');
                await mostrarAnime(completa);
                return reagir('✅');
            }

            // ---------- Sessão: eps, ep, prox, ant ----------
            if (sub === 'eps') {
                const s = sessao(chave);
                if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>*.`);
                return dizer(textoEpisodios(s.anime, parseInt(resto[0], 10) || 1, p));
            }
            if (sub === 'ep') {
                const n = parseInt(resto[0], 10);
                if (!Number.isFinite(n)) return dizer(`❓ Use: *${p}${CMD} ep <número>*`);
                return enviarLinkEp(n);
            }
            if (sub === 'prox' || sub === 'ant') {
                const s = sessao(chave);
                if (!s || !s.anime || s.ultimoEp == null) return dizer(`❓ Abra um episódio primeiro: *${p}${CMD} ep <número>*.`);
                const eps = s.anime.episodios;
                const i = eps.findIndex((e) => e.numero === s.ultimoEp) + (sub === 'prox' ? 1 : -1);
                if (!eps[i]) return dizer(sub === 'prox' ? '🏁 Você já está no último episódio.' : '⏮ Este é o primeiro episódio.');
                return enviarLinkEp(eps[i].numero);
            }

            // ---------- !animes play <nome> <ep> (compat) ----------
            if (sub === 'play' || sub === 'assistir' || sub === 'p') {
                if (resto.length < 2 || !/^\d+$/.test(resto[resto.length - 1])) {
                    return dizer(`❓ Use: *${p}${CMD} play <nome> <ep>*`);
                }
                const epNum = parseInt(resto[resto.length - 1], 10);
                const titulo = resto.slice(0, -1).join(' ');
                return abrirTituloEEnviarEp(titulo, epNum);
            }

            // ---------- Atalho: !animes <título> <ep> ----------
            if (args.length >= 2 && ultimoEhNumero) {
                const epNum = parseInt(ultimo, 10);
                const titulo = args.slice(0, -1).join(' ');
                return abrirTituloEEnviarEp(titulo, epNum);
            }

            // ---------- Atalho: !animes <número> (abrir da última lista) ----------
            if (args.length === 1 && ultimoEhNumero) {
                const s0 = sessao(chave);
                const n = parseInt(ultimo, 10);
                if (s0 && s0.resultados && n >= 1 && n <= s0.resultados.length) return abrir(n);
                // Se não está na lista, cai no fallback (busca pelo número como título — ex.: anime "86")
            }

            // ---------- Default: !animes <título> -> detalhes ou lista ----------
            return abrirPorTitulo(args);
        };

        try {
            await despachar();
        } catch (e) {
            console.error(`[${CMD}]`, e);
            const indisponivel = e && e.status === 404;
            return dizer(`⚠ *${indisponivel ? 'Indisponível' : 'Não foi possível concluir'}:* ${(e && e.message) || 'Erro inesperado.'}` +
                (indisponivel ? '' : '\n_Tente novamente em instantes._'));
        }
    },
};
/* CarsaiBot - carsai - CarsaiDev */: emoji, key: msg.key } }).catch(() => {});

        async function mostrarLista(titulo, lista) {
            if (!lista.length) return dizer('😕 Nada encontrado. Tente outro termo.');
            salvaSessao(chave, { resultados: lista.slice(0, POR_LISTA) });
            return dizer(textoLista(titulo, lista, p));
        }

        async function buscar(termos) {
            const palavras = norm(termos.join(' ')).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            return mostrarLista(`Resultados para "${termos.join(' ')}"`, achados);
        }

        async function mostrarAnime(a) {
            salvaSessao(chave, { anime: a, ultimoEp: null });
            const info = `🎌 *${a.titulo}*\n` +
                `🏷 ${a.generos.join(', ') || 'Sem gênero'}\n` +
                `📺 ${a.episodios.length} episódios · ${a.dublado ? 'Dublado' : 'Legendado'}\n\n` +
                `${corta(a.sinopse || 'Sem sinopse.', 600)}`;
            if (a.capa) {
                await sock.sendMessage(from, { image: { url: a.capa }, caption: info + footer() }, { quoted: msg })
                    .catch(() => dizer(info));
            } else await dizer(info);
            if (a.episodios.length) await dizer(textoEpisodios(a, 1, p));
        }

        async function abrir(n) {
            const s = sessao(chave);
            if (!s || !s.resultados) return dizer(`❓ Faça uma busca antes: *${p}${CMD} <nome>*`);
            const item = s.resultados[n - 1];
            if (!item) return dizer(`❌ Número inválido. Escolha de 1 a ${s.resultados.length}.`);
            await reagir('⏳');
            const a = await detalheAnime(item.id);
            await mostrarAnime(a);
            return reagir('✅');
        }

        // !animes <título> -> detalhes (1 resultado) ou lista (múltiplos)
        async function abrirPorTitulo(termos) {
            const palavras = norm(termos.join(' ')).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            if (!achados.length) return dizer(`😕 Nada encontrado para "*${termos.join(' ')}*".`);
            if (achados.length === 1) {
                salvaSessao(chave, { resultados: achados });
                const a = await detalheAnime(achados[0].id);
                await mostrarAnime(a);
                return;
            }
            return mostrarLista(`Resultados para "${termos.join(' ')}"`, achados);
        }

        // !animes <título> <ep> (ou !animes play <título> <ep>) -> link direto
        async function abrirTituloEEnviarEp(titulo, epNum) {
            const palavras = norm(titulo).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            if (!achados.length) return dizer(`😕 Nada encontrado para "*${titulo}*".`);
            if (achados.length > 1) {
                salvaSessao(chave, { resultados: achados.slice(0, POR_LISTA) });
                const linhas = achados.slice(0, POR_LISTA).map((a, i) => `*${i + 1}.* ${corta(a.titulo, 48)}`).join('\n');
                return dizer(`🔎 *"${titulo}"* retornou ${achados.length} resultados:\n\n${linhas}\n\n👉 Seja mais específico: *${p}${CMD} <título completo> ${epNum}*\nOu abra um (*${p}${CMD} <número>*) e depois *${p}${CMD} ep ${epNum}*`);
            }
            const a = await detalheAnime(achados[0].id);
            salvaSessao(chave, { anime: a, resultados: achados, ultimoEp: null });
            return enviarLinkEp(epNum);
        }

        // !animes info <id|nome>
        async function infoDetalhes(alvo) {
            const todos = await listaAnimes();
            let hit = todos.find((a) => a.id === String(alvo));
            if (!hit) {
                const q = norm(alvo);
                hit = todos.find((a) => norm(a.titulo) === q) || todos.find((a) => norm(a.titulo).includes(q));
            }
            if (!hit) return dizer(`❌ Anime "*${alvo}*" não encontrado.`);
            const a = await detalheAnime(hit.id);
            salvaSessao(chave, { resultados: [hit] });
            await mostrarAnime(a);
        }

        // Envia o LINK do episódio (sessão do anime já aberta)
        async function enviarLinkEp(numero) {
            const s = sessao(chave);
            if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>* e depois *${p}${CMD} ep <número>*.`);
            const ep = s.anime.episodios.find((e) => e.numero === numero);
            if (!ep) return dizer(`❌ Episódio ${numero} não existe. Veja *${p}${CMD} eps*.`);

            await reagir('⏳');
            const urlVideo = await urlEpisodio(ep.video);
            salvaSessao(chave, { ultimoEp: ep.numero });

            const probe = await probeLink(urlVideo);

            const nomeEp = /^Epis[oó]dio/i.test(ep.titulo)
                ? `Episódio ${ep.numero}`
                : `Episódio ${ep.numero} – ${ep.titulo}`;

            let texto = `🎌 *${s.anime.titulo}*\n` +
                `📺 *${nomeEp}*\n\n` +
                `🔗 *Link para assistir:*\n${urlVideo}\n\n` +
                `_Abra no navegador do celular (Chrome, Firefox, Samsung Internet)._`;

            if (probe.certain) {
                texto += `\n\n⚠️ _Aviso: o servidor de vídeo respondeu ${probe.status} — o link pode estar fora do ar._`;
            }

            await dizer(texto);
            return reagir('✅');
        }

        const despachar = async () => {
            // ---------- Sem argumentos: home ----------
            if (!args.length) {
                const todos = await listaAnimes();
                const alta = todos.filter((a) => a.emAlta);
                const base = alta.length ? alta : todos;
                salvaSessao(chave, { resultados: base.slice(0, POR_LISTA) });
                return dizer(ajuda(p) + '\n\n' + textoLista(alta.length ? 'Em alta' : 'Animes', base, p));
            }

            const sub = norm(args[0]);
            const resto = args.slice(1);
            const ultimo = args[args.length - 1];
            const ultimoEhNumero = /^\d+$/.test(ultimo);

            // ---------- Subcomandos explícitos ----------
            if (sub === 'ajuda' || sub === 'help') return dizer(ajuda(p));

            if (sub === 'buscar' || sub === 'b' || sub === 'search') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} buscar <nome>*`);
                return buscar(resto);
            }

            if (sub === 'info' || sub === 'i') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} info <id|nome>*`);
                return infoDetalhes(resto.join(' '));
            }

            if (sub === 'lista') {
                await sock.sendMessage(from, { text: '⏳ Carregando catálogo...' }, { quoted: msg });
                return mostrarLista('Todos os animes', await listaAnimes());
            }

            if (sub === 'alta') return mostrarLista('Em alta', (await listaAnimes()).filter((a) => a.emAlta));
            if (sub === 'novos') return mostrarLista('Atualizados recentemente',
                [...(await listaAnimes())].sort((a, b) => (Date.parse(b.atualizado) || 0) - (Date.parse(a.atualizado) || 0)));
            if (sub === 'dublados') return mostrarLista('Dublados', (await listaAnimes()).filter((a) => a.dublado));

            if (sub === 'generos') {
                const cont = new Map();
                (await listaAnimes()).forEach((a) => a.generos.forEach((g) => cont.set(g, (cont.get(g) || 0) + 1)));
                const txt = [...cont].sort((a, b) => b[1] - a[1]).map(([g, n]) => `• ${g} _(${n})_`).join('\n');
                return dizer(`🏷 *Gêneros*\n\n${txt}\n\n👉 *${p}${CMD} genero <nome>*`);
            }
            if (sub === 'genero') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} genero <nome>* (veja *${p}${CMD} generos*)`);
                const g = norm(resto.join(' '));
                return mostrarLista(`Gênero: ${resto.join(' ')}`,
                    (await listaAnimes()).filter((a) => a.generos.some((x) => norm(x) === g)));
            }

            // ---------- Anime aleatório ----------
            if (sub === 'aleatorio' || sub === 'random' || sub === 'rnd' || sub === 'rand') {
                const todos = await listaAnimes();
                if (!todos.length) return dizer('😕 Sem animes no catálogo.');
                const escolhido = todos[Math.floor(Math.random() * todos.length)];
                const completa = await detalheAnime(escolhido.id).catch(() => escolhido);
                await reagir('🎲');
                await mostrarAnime(completa);
                return reagir('✅');
            }

            // ---------- Sessão: eps, ep, prox, ant ----------
            if (sub === 'eps') {
                const s = sessao(chave);
                if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>*.`);
                return dizer(textoEpisodios(s.anime, parseInt(resto[0], 10) || 1, p));
            }
            if (sub === 'ep') {
                const n = parseInt(resto[0], 10);
                if (!Number.isFinite(n)) return dizer(`❓ Use: *${p}${CMD} ep <número>*`);
                return enviarLinkEp(n);
            }
            if (sub === 'prox' || sub === 'ant') {
                const s = sessao(chave);
                if (!s || !s.anime || s.ultimoEp == null) return dizer(`❓ Abra um episódio primeiro: *${p}${CMD} ep <número>*.`);
                const eps = s.anime.episodios;
                const i = eps.findIndex((e) => e.numero === s.ultimoEp) + (sub === 'prox' ? 1 : -1);
                if (!eps[i]) return dizer(sub === 'prox' ? '🏁 Você já está no último episódio.' : '⏮ Este é o primeiro episódio.');
                return enviarLinkEp(eps[i].numero);
            }

            // ---------- !animes play <nome> <ep> (compat) ----------
            if (sub === 'play' || sub === 'assistir' || sub === 'p') {
                if (resto.length < 2 || !/^\d+$/.test(resto[resto.length - 1])) {
                    return dizer(`❓ Use: *${p}${CMD} play <nome> <ep>*`);
                }
                const epNum = parseInt(resto[resto.length - 1], 10);
                const titulo = resto.slice(0, -1).join(' ');
                return abrirTituloEEnviarEp(titulo, epNum);
            }

            // ---------- Atalho: !animes <título> <ep> ----------
            if (args.length >= 2 && ultimoEhNumero) {
                const epNum = parseInt(ultimo, 10);
                const titulo = args.slice(0, -1).join(' ');
                return abrirTituloEEnviarEp(titulo, epNum);
            }

            // ---------- Atalho: !animes <número> (abrir da última lista) ----------
            if (args.length === 1 && ultimoEhNumero) {
                const s0 = sessao(chave);
                const n = parseInt(ultimo, 10);
                if (s0 && s0.resultados && n >= 1 && n <= s0.resultados.length) return abrir(n);
                // Se não está na lista, cai no fallback (busca pelo número como título — ex.: anime "86")
            }

            // ---------- Default: !animes <título> -> detalhes ou lista ----------
            return abrirPorTitulo(args);
        };

        try {
            await despachar();
        } catch (e) {
            console.error(`[${CMD}]`, e);
            const indisponivel = e && e.status === 404;
            return dizer(`⚠ *${indisponivel ? 'Indisponível' : 'Não foi possível concluir'}:* ${(e && e.message) || 'Erro inesperado.'}` +
                (indisponivel ? '' : '\n_Tente novamente em instantes._'));
        }
    },
};
/* CarsaiBot - carsai - CarsaiDev *//**
 * commands/animes.js - Animes Grátis para CarsaiBot (MODO LINK)
 *
 * Envia APENAS o link do episódio para assistir no navegador.
 * NÃO baixa, NÃO usa ffmpeg, NÃO consome disco (servidor com pouca RAM/disco).
 *
 * Atalhos rápidos:
 *   !animes <título>              -> detalhes do anime (com imagem)
 *   !animes <título> <ep>         -> link direto do episódio
 *   !animes aleatorio             -> anime aleatório
 *   !animes <número>              -> abrir item da última lista
 *
 * Subcomandos explícitos:
 *   !animes busca <termo>         -> lista de resultados
 *   !animes info <id|nome>        -> detalhes (com imagem)
 *   !animes play <nome> <ep>      -> link do episódio (compat)
 *   !animes eps [página]          -> episódios (após abrir)
 *   !animes ep <n>                -> link do ep (após abrir)
 *   !animes prox | ant            -> próximo / anterior
 *   !animes lista | alta | novos | dublados | generos | genero <nome>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const CMD = 'animes';
const API = (process.env.ANIMES_API || 'https://apigratuita-animesgratis-derq.vercel.app').replace(/\/+$/, '');
const TIMEOUT_MS = 20000;
const TTL_LISTA = 10 * 60 * 1000;
const TTL_SESSAO = 20 * 60 * 1000;
const POR_LISTA = 15;
const POR_PAGINA_EPS = 40;

// User-Agent de navegador (archive.org bloqueia UA vazio/curl em alguns nós)
const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

const http = (...a) => (global.fetch ? global.fetch(...a) : require('node-fetch')(...a));

/* ---------------- Utilidades ---------------- */
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const limpa = (s) => String(s ?? '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
const corta = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const urlOk = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class ErroApi extends Error {
    constructor(msg, status = 0) { super(msg); this.status = status; }
}

/* ---------------- API ---------------- */
async function request(path, { retries = 1 } = {}) {
    let ultimo;
    for (let i = 0; i <= retries; i++) {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
        try {
            const res = await http(API + path, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
            if (!res.ok) {
                let detalhe = '';
                try { const j = await res.json(); detalhe = j && j.erro ? String(j.erro) : ''; } catch { /* sem JSON */ }
                throw new ErroApi(detalhe || `A API respondeu com erro ${res.status}.`, res.status);
            }
            return await res.json();
        } catch (e) {
            ultimo = e instanceof ErroApi ? e : new ErroApi(
                e.name === 'AbortError' ? 'A API demorou demais para responder.' : (e.message || 'Falha ao acessar a API.')
            );
            if (ultimo.status >= 400 && ultimo.status < 500) break;
            if (i < retries) await sleep(500 * (i + 1));
        } finally { clearTimeout(t); }
    }
    throw ultimo;
}

function normAnime(a) {
    const eps = Array.isArray(a.episodios) ? a.episodios : [];
    const datas = eps.map((e) => e.criadoEm || e.data).filter(Boolean).sort();
    const titulo = limpa(a.titulo || a.animeTitulo || 'Sem título');
    return {
        id: String(a.id),
        titulo,
        capa: urlOk(a.capa),
        sinopse: limpa(a.sinopse),
        generos: Array.isArray(a.generos) ? a.generos.map(String) : [],
        emAlta: !!a.emAlta,
        dublado: /dublad/i.test(titulo),
        total: Number(a.totalEpisodios) || eps.length,
        atualizado: datas.length ? datas[datas.length - 1] : a.criadoEm || '',
        episodios: eps.map((e) => {
            const n = Number(e.numero ?? e.episodio ?? 0) || 0;
            return { id: String(e.id), numero: n, titulo: limpa(e.titulo) || `Episódio ${n}`, video: e.video ? String(e.video) : '' };
        }).sort((x, y) => x.numero - y.numero),
    };
}

let cacheLista = { t: 0, dados: null };
async function listaAnimes() {
    if (cacheLista.dados && Date.now() - cacheLista.t < TTL_LISTA) return cacheLista.dados;
    try {
        const d = await request('/animes');
        const arr = Array.isArray(d) ? d : Array.isArray(d && d.animes) ? d.animes : [];
        cacheLista = { t: Date.now(), dados: arr.filter((a) => a && a.id != null).map(normAnime) };
    } catch (e) {
        if (cacheLista.dados) return cacheLista.dados;
        throw e;
    }
    return cacheLista.dados;
}

async function detalheAnime(id) {
    try { return normAnime(await request('/anime/' + encodeURIComponent(id))); }
    catch (e) {
        const hit = (await listaAnimes().catch(() => [])).find((a) => a.id === String(id));
        if (!hit) throw e;
        return hit;
    }
}

async function urlEpisodio(token) {
    if (!token) throw new ErroApi('Este episódio não tem vídeo cadastrado.', 404);
    try {
        const d = await request('/play/' + encodeURIComponent(token), { retries: 2 });
        const u = urlOk(d && d.url);
        if (!u) throw new ErroApi('A API não devolveu um link de vídeo válido.', 502);
        return u;
    } catch (e) {
        if (e.status === 404) throw new ErroApi('Este episódio ainda não está disponível na API (token inválido).', 404);
        throw e;
    }
}

/**
 * Probe leve — NÃO baixa, NÃO grava em disco, NÃO bloqueia o envio.
 * Usa GET + "Range: bytes=0-0" (idêntico ao <video> do navegador).
 * Só marca "certain" quando o servidor responde 4xx explícito.
 * Timeout e 5xx são ignorados — o link vai do mesmo jeito.
 */
async function probeLink(url) {
    try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 6000);
        try {
            const res = await http(url, {
                signal: ctrl.signal,
                redirect: 'follow',
                headers: { 'User-Agent': UA, Range: 'bytes=0-0', Accept: 'video/mp4,video/*;q=0.9,*/*;q=0.8' },
            });
            try { await res.body?.cancel?.(); } catch { /* descarta 1 byte */ }
            return {
                ok: res.status >= 200 && res.status < 400,
                status: res.status,
                certain: res.status >= 400 && res.status < 500,
            };
        } finally { clearTimeout(t); }
    } catch {
        return { ok: false, status: 0, certain: false };
    }
}

/* ---------------- Sessão por usuário/chat ---------------- */
const sessoes = new Map();
function sessao(chave) {
    const s = sessoes.get(chave);
    if (s && Date.now() - s.t > TTL_SESSAO) { sessoes.delete(chave); return null; }
    return s || null;
}
function salvaSessao(chave, patch) {
    const s = { ...(sessao(chave) || {}), ...patch, t: Date.now() };
    sessoes.set(chave, s);
    if (sessoes.size > 500) for (const [k, v] of sessoes) if (Date.now() - v.t > TTL_SESSAO) sessoes.delete(k);
    return s;
}

/* ---------------- Textos ---------------- */
function textoLista(titulo, lista, p) {
    const mostra = lista.slice(0, POR_LISTA);
    const linhas = mostra.map((a, i) => `*${i + 1}.* ${corta(a.titulo, 48)}${a.dublado ? ' 🇧🇷' : ''} _(${a.total} ep.)_`);
    const resto = lista.length - mostra.length;
    return `🎌 *${titulo}*\n\n${linhas.join('\n')}` +
        (resto > 0 ? `\n\n_…e mais ${resto}. Refine a busca para ver outros._` : '') +
        `\n\n👉 *${p}${CMD} <número>* abre um · *${p}${CMD} <título> <ep>* vai direto ao link.`;
}

function textoEpisodios(anime, pagina, p) {
    const eps = anime.episodios;
    if (!eps.length) return '📭 Este anime ainda não tem episódios.';
    const paginas = Math.max(1, Math.ceil(eps.length / POR_PAGINA_EPS));
    const pg = Math.min(Math.max(1, pagina), paginas);
    const fatia = eps.slice((pg - 1) * POR_PAGINA_EPS, pg * POR_PAGINA_EPS);
    return `📺 *Episódios* (página ${pg}/${paginas})\n\n` +
        fatia.map((e) => `• *${e.numero}* – ${corta(e.titulo, 40)}`).join('\n') +
        `\n\n▶ *${p}${CMD} ep <número>* recebe o link` +
        (paginas > 1 ? `\n📄 *${p}${CMD} eps <página>* para ver mais` : '');
}

function ajuda(p) {
    return `🎌 *ANIMES GRÁTIS* _(modo link)_\n\n` +
        `*Atalhos rápidos:*\n` +
        `🔎 *${p}${CMD} <título>* – detalhes do anime\n` +
        `▶ *${p}${CMD} <título> <ep>* – link do episódio\n` +
        `🎲 *${p}${CMD} aleatorio* – anime aleatório\n` +
        `🔢 *${p}${CMD} <número>* – abrir da última lista\n\n` +
        `*Subcomandos:*\n` +
        `🔍 *${p}${CMD} buscar <nome>* – lista resultados\n` +
        `ℹ *${p}${CMD} info <id|nome>* – detalhes\n` +
        `🎬 *${p}${CMD} play <nome> <ep>* – link do ep\n` +
        `📄 *${p}${CMD} eps [página]* – episódios (após abrir)\n` +
        `▶ *${p}${CMD} ep <n>* – link do ep (após abrir)\n` +
        `⏭ *${p}${CMD} prox* / *ant* – navegar\n` +
        `📚 *${p}${CMD} lista* – todos os animes\n` +
        `🔥 *${p}${CMD} alta* · 🆕 *novos* · 🇧🇷 *dublados*\n` +
        `🏷 *${p}${CMD} generos* · *genero <nome>*\n\n` +
        `_Links abrem direto no navegador do celular._`;
}

/* ---------------- Comando ---------------- */
module.exports = {
    nome: CMD,
    descricao: 'Busca animes e envia o LINK dos episódios (API Animes Grátis)',
    categoria: 'download',
    aliases: ['animesgratis'],
    exemplo: '!animes naruto',

    executar: async (sock, msg, args, extra) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const chave = `${from}:${sender}`;
        const p = (extra && extra.config && extra.config.prefix) || '!';

        const dizer = (text) => sock.sendMessage(from, { text: text + footer() }, { quoted: msg });
        const reagir = (emoji) => sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {});

        async function mostrarLista(titulo, lista) {
            if (!lista.length) return dizer('😕 Nada encontrado. Tente outro termo.');
            salvaSessao(chave, { resultados: lista.slice(0, POR_LISTA) });
            return dizer(textoLista(titulo, lista, p));
        }

        async function buscar(termos) {
            const palavras = norm(termos.join(' ')).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            return mostrarLista(`Resultados para "${termos.join(' ')}"`, achados);
        }

        async function mostrarAnime(a) {
            salvaSessao(chave, { anime: a, ultimoEp: null });
            const info = `🎌 *${a.titulo}*\n` +
                `🏷 ${a.generos.join(', ') || 'Sem gênero'}\n` +
                `📺 ${a.episodios.length} episódios · ${a.dublado ? 'Dublado' : 'Legendado'}\n\n` +
                `${corta(a.sinopse || 'Sem sinopse.', 600)}`;
            if (a.capa) {
                await sock.sendMessage(from, { image: { url: a.capa }, caption: info + footer() }, { quoted: msg })
                    .catch(() => dizer(info));
            } else await dizer(info);
            if (a.episodios.length) await dizer(textoEpisodios(a, 1, p));
        }

        async function abrir(n) {
            const s = sessao(chave);
            if (!s || !s.resultados) return dizer(`❓ Faça uma busca antes: *${p}${CMD} <nome>*`);
            const item = s.resultados[n - 1];
            if (!item) return dizer(`❌ Número inválido. Escolha de 1 a ${s.resultados.length}.`);
            await reagir('⏳');
            const a = await detalheAnime(item.id);
            await mostrarAnime(a);
            return reagir('✅');
        }

        // !animes <título> -> detalhes (1 resultado) ou lista (múltiplos)
        async function abrirPorTitulo(termos) {
            const palavras = norm(termos.join(' ')).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            if (!achados.length) return dizer(`😕 Nada encontrado para "*${termos.join(' ')}*".`);
            if (achados.length === 1) {
                salvaSessao(chave, { resultados: achados });
                const a = await detalheAnime(achados[0].id);
                await mostrarAnime(a);
                return;
            }
            return mostrarLista(`Resultados para "${termos.join(' ')}"`, achados);
        }

        // !animes <título> <ep> (ou !animes play <título> <ep>) -> link direto
        async function abrirTituloEEnviarEp(titulo, epNum) {
            const palavras = norm(titulo).split(/\s+/);
            const achados = (await listaAnimes()).filter((a) => {
                const t = norm(a.titulo);
                return palavras.every((w) => t.includes(w));
            });
            if (!achados.length) return dizer(`😕 Nada encontrado para "*${titulo}*".`);
            if (achados.length > 1) {
                salvaSessao(chave, { resultados: achados.slice(0, POR_LISTA) });
                const linhas = achados.slice(0, POR_LISTA).map((a, i) => `*${i + 1}.* ${corta(a.titulo, 48)}`).join('\n');
                return dizer(`🔎 *"${titulo}"* retornou ${achados.length} resultados:\n\n${linhas}\n\n👉 Seja mais específico: *${p}${CMD} <título completo> ${epNum}*\nOu abra um (*${p}${CMD} <número>*) e depois *${p}${CMD} ep ${epNum}*`);
            }
            const a = await detalheAnime(achados[0].id);
            salvaSessao(chave, { anime: a, resultados: achados, ultimoEp: null });
            return enviarLinkEp(epNum);
        }

        // !animes info <id|nome>
        async function infoDetalhes(alvo) {
            const todos = await listaAnimes();
            let hit = todos.find((a) => a.id === String(alvo));
            if (!hit) {
                const q = norm(alvo);
                hit = todos.find((a) => norm(a.titulo) === q) || todos.find((a) => norm(a.titulo).includes(q));
            }
            if (!hit) return dizer(`❌ Anime "*${alvo}*" não encontrado.`);
            const a = await detalheAnime(hit.id);
            salvaSessao(chave, { resultados: [hit] });
            await mostrarAnime(a);
        }

        // Envia o LINK do episódio (sessão do anime já aberta)
        async function enviarLinkEp(numero) {
            const s = sessao(chave);
            if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>* e depois *${p}${CMD} ep <número>*.`);
            const ep = s.anime.episodios.find((e) => e.numero === numero);
            if (!ep) return dizer(`❌ Episódio ${numero} não existe. Veja *${p}${CMD} eps*.`);

            await reagir('⏳');
            const urlVideo = await urlEpisodio(ep.video);
            salvaSessao(chave, { ultimoEp: ep.numero });

            const probe = await probeLink(urlVideo);

            const nomeEp = /^Epis[oó]dio/i.test(ep.titulo)
                ? `Episódio ${ep.numero}`
                : `Episódio ${ep.numero} – ${ep.titulo}`;

            let texto = `🎌 *${s.anime.titulo}*\n` +
                `📺 *${nomeEp}*\n\n` +
                `🔗 *Link para assistir:*\n${urlVideo}\n\n` +
                `_Abra no navegador do celular (Chrome, Firefox, Samsung Internet)._`;

            if (probe.certain) {
                texto += `\n\n⚠️ _Aviso: o servidor de vídeo respondeu ${probe.status} — o link pode estar fora do ar._`;
            }

            await dizer(texto);
            return reagir('✅');
        }

        const despachar = async () => {
            // ---------- Sem argumentos: home ----------
            if (!args.length) {
                const todos = await listaAnimes();
                const alta = todos.filter((a) => a.emAlta);
                const base = alta.length ? alta : todos;
                salvaSessao(chave, { resultados: base.slice(0, POR_LISTA) });
                return dizer(ajuda(p) + '\n\n' + textoLista(alta.length ? 'Em alta' : 'Animes', base, p));
            }

            const sub = norm(args[0]);
            const resto = args.slice(1);
            const ultimo = args[args.length - 1];
            const ultimoEhNumero = /^\d+$/.test(ultimo);

            // ---------- Subcomandos explícitos ----------
            if (sub === 'ajuda' || sub === 'help') return dizer(ajuda(p));

            if (sub === 'buscar' || sub === 'b' || sub === 'search') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} buscar <nome>*`);
                return buscar(resto);
            }

            if (sub === 'info' || sub === 'i') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} info <id|nome>*`);
                return infoDetalhes(resto.join(' '));
            }

            if (sub === 'lista') {
                await sock.sendMessage(from, { text: '⏳ Carregando catálogo...' }, { quoted: msg });
                return mostrarLista('Todos os animes', await listaAnimes());
            }

            if (sub === 'alta') return mostrarLista('Em alta', (await listaAnimes()).filter((a) => a.emAlta));
            if (sub === 'novos') return mostrarLista('Atualizados recentemente',
                [...(await listaAnimes())].sort((a, b) => (Date.parse(b.atualizado) || 0) - (Date.parse(a.atualizado) || 0)));
            if (sub === 'dublados') return mostrarLista('Dublados', (await listaAnimes()).filter((a) => a.dublado));

            if (sub === 'generos') {
                const cont = new Map();
                (await listaAnimes()).forEach((a) => a.generos.forEach((g) => cont.set(g, (cont.get(g) || 0) + 1)));
                const txt = [...cont].sort((a, b) => b[1] - a[1]).map(([g, n]) => `• ${g} _(${n})_`).join('\n');
                return dizer(`🏷 *Gêneros*\n\n${txt}\n\n👉 *${p}${CMD} genero <nome>*`);
            }
            if (sub === 'genero') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} genero <nome>* (veja *${p}${CMD} generos*)`);
                const g = norm(resto.join(' '));
                return mostrarLista(`Gênero: ${resto.join(' ')}`,
                    (await listaAnimes()).filter((a) => a.generos.some((x) => norm(x) === g)));
            }

            // ---------- Anime aleatório ----------
            if (sub === 'aleatorio' || sub === 'random' || sub === 'rnd' || sub === 'rand') {
                const todos = await listaAnimes();
                if (!todos.length) return dizer('😕 Sem animes no catálogo.');
                const escolhido = todos[Math.floor(Math.random() * todos.length)];
                const completa = await detalheAnime(escolhido.id).catch(() => escolhido);
                await reagir('🎲');
                await mostrarAnime(completa);
                return reagir('✅');
            }

            // ---------- Sessão: eps, ep, prox, ant ----------
            if (sub === 'eps') {
                const s = sessao(chave);
                if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>*.`);
                return dizer(textoEpisodios(s.anime, parseInt(resto[0], 10) || 1, p));
            }
            if (sub === 'ep') {
                const n = parseInt(resto[0], 10);
                if (!Number.isFinite(n)) return dizer(`❓ Use: *${p}${CMD} ep <número>*`);
                return enviarLinkEp(n);
            }
            if (sub === 'prox' || sub === 'ant') {
                const s = sessao(chave);
                if (!s || !s.anime || s.ultimoEp == null) return dizer(`❓ Abra um episódio primeiro: *${p}${CMD} ep <número>*.`);
                const eps = s.anime.episodios;
                const i = eps.findIndex((e) => e.numero === s.ultimoEp) + (sub === 'prox' ? 1 : -1);
                if (!eps[i]) return dizer(sub === 'prox' ? '🏁 Você já está no último episódio.' : '⏮ Este é o primeiro episódio.');
                return enviarLinkEp(eps[i].numero);
            }

            // ---------- !animes play <nome> <ep> (compat) ----------
            if (sub === 'play' || sub === 'assistir' || sub === 'p') {
                if (resto.length < 2 || !/^\d+$/.test(resto[resto.length - 1])) {
                    return dizer(`❓ Use: *${p}${CMD} play <nome> <ep>*`);
                }
                const epNum = parseInt(resto[resto.length - 1], 10);
                const titulo = resto.slice(0, -1).join(' ');
                return abrirTituloEEnviarEp(titulo, epNum);
            }

            // ---------- Atalho: !animes <título> <ep> ----------
            if (args.length >= 2 && ultimoEhNumero) {
                const epNum = parseInt(ultimo, 10);
                const titulo = args.slice(0, -1).join(' ');
                return abrirTituloEEnviarEp(titulo, epNum);
            }

            // ---------- Atalho: !animes <número> (abrir da última lista) ----------
            if (args.length === 1 && ultimoEhNumero) {
                const s0 = sessao(chave);
                const n = parseInt(ultimo, 10);
                if (s0 && s0.resultados && n >= 1 && n <= s0.resultados.length) return abrir(n);
                // Se não está na lista, cai no fallback (busca pelo número como título — ex.: anime "86")
            }

            // ---------- Default: !animes <título> -> detalhes ou lista ----------
            return abrirPorTitulo(args);
        };

        try {
            await despachar();
        } catch (e) {
            console.error(`[${CMD}]`, e);
            const indisponivel = e && e.status === 404;
            return dizer(`⚠ *${indisponivel ? 'Indisponível' : 'Não foi possível concluir'}:* ${(e && e.message) || 'Erro inesperado.'}` +
                (indisponivel ? '' : '\n_Tente novamente em instantes._'));
        }
    },
};
/* CarsaiBot - carsai - CarsaiDev */
