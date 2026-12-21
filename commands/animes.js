/**
 * commands/animes.js - Animes Grátis para CarsaiBot (MODO LINK)
 *
 * Envia APENAS o link do episódio para assistir no navegador.
 * NÃO baixa, NÃO usa ffmpeg, NÃO consome disco (servidor com pouca RAM/disco).
 *
 * A API continua a mesma do HTML original:
 *   GET /animes           -> { animes: [...] }
 *   GET /anime/{id}       -> anime com "episodios"
 *   GET /play/{token}     -> { url }
 *
 * Uso:
 *   !animes                      -> ajuda + em alta
 *   !animes <texto>              -> busca
 *   !animes <número>             -> abre o anime da lista (senão, busca)
 *   !animes buscar <texto>       -> força busca (ex.: buscar 86)
 *   !animes ep <n>               -> envia o LINK do episódio
 *   !animes eps [página]         -> lista episódios
 *   !animes prox | ant           -> próximo / anterior
 *   !animes alta | novos | dublados | generos | genero <nome>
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

// User-Agent de navegador (o archive.org bloqueia UA vazio/curl em alguns nós)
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
 * Usa GET com "Range: bytes=0-0" (idêntico ao que o <video> do navegador faz)
 * porque o archive.org responde 405/403 em HEAD e isso causava falso negativo.
 *
 * Só marca "certain" quando o servidor responde 4xx explícito (link morto).
 * Timeout e 5xx são ignorados — o link é enviado do mesmo jeito.
 */
async function probeLink(url) {
    try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 6000);
        try {
            const res = await http(url, {
                signal: ctrl.signal,
                redirect: 'follow',
                headers: {
                    'User-Agent': UA,
                    Range: 'bytes=0-0',
                    Accept: 'video/mp4,video/*;q=0.9,*/*;q=0.8',
                },
            });
            try { await res.body?.cancel?.(); } catch { /* descarta o byte */ }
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
        `\n\n👉 Responda com *${p}${CMD} <número>* para abrir.`;
}

function textoEpisodios(anime, pagina, p) {
    const eps = anime.episodios;
    if (!eps.length) return '📭 Este anime ainda não tem episódios.';
    const paginas = Math.max(1, Math.ceil(eps.length / POR_PAGINA_EPS));
    const pg = Math.min(Math.max(1, pagina), paginas);
    const fatia = eps.slice((pg - 1) * POR_PAGINA_EPS, pg * POR_PAGINA_EPS);
    return `📺 *Episódios* (página ${pg}/${paginas})\n\n` +
        fatia.map((e) => `• *${e.numero}* – ${corta(e.titulo, 40)}`).join('\n') +
        `\n\n▶ *${p}${CMD} ep <número>* para receber o link` +
        (paginas > 1 ? `\n📄 *${p}${CMD} eps <página>* para ver mais` : '');
}

function ajuda(p) {
    return `🎌 *ANIMES GRÁTIS* _(modo link)_\n\n` +
        `🔎 *${p}${CMD} <nome>* – buscar\n` +
        `🔢 *${p}${CMD} <número>* – abrir da lista\n` +
        `▶ *${p}${CMD} ep <n>* – receber o LINK do episódio\n` +
        `📄 *${p}${CMD} eps [página]* – listar episódios\n` +
        `⏭ *${p}${CMD} prox* / *ant* – navegar\n` +
        `🔥 *${p}${CMD} alta* · 🆕 *novos* · 🇧🇷 *dublados*\n` +
        `🏷 *${p}${CMD} generos* · *genero <nome>*\n\n` +
        `_Os links abrem direto no navegador do celular — não baixamos arquivos._`;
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

        async function abrir(n) {
            const s = sessao(chave);
            if (!s || !s.resultados) return dizer(`❓ Faça uma busca antes: *${p}${CMD} <nome>*`);
            const item = s.resultados[n - 1];
            if (!item) return dizer(`❌ Número inválido. Escolha de 1 a ${s.resultados.length}.`);
            await reagir('⏳');
            const a = await detalheAnime(item.id);
            salvaSessao(chave, { anime: a, ultimoEp: null });
            const info = `🎌 *${a.titulo}*\n` +
                `🏷 ${a.generos.join(', ') || 'Sem gênero'}\n` +
                `📺 ${a.episodios.length} episódios · ${a.dublado ? 'Dublado' : 'Legendado'}\n\n` +
                `${corta(a.sinopse || 'Sem sinopse.', 600)}`;
            if (a.capa) {
                await sock.sendMessage(from, { image: { url: a.capa }, caption: info + footer() }, { quoted: msg })
                    .catch(() => dizer(info));
            } else await dizer(info);
            await dizer(textoEpisodios(a, 1, p));
            return reagir('✅');
        }

        async function enviarLinkEp(numero) {
            const s = sessao(chave);
            if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>* e depois *${p}${CMD} <número>*.`);
            const ep = s.anime.episodios.find((e) => e.numero === numero);
            if (!ep) return dizer(`❌ Episódio ${numero} não existe. Veja *${p}${CMD} eps*.`);

            await reagir('⏳');
            const urlVideo = await urlEpisodio(ep.video);
            salvaSessao(chave, { ultimoEp: ep.numero });

            // Probe leve (não bloqueia): só avisa se o servidor respondeu 4xx explícito.
            const probe = await probeLink(urlVideo);

            const nomeEp = /^Epis[oó]dio/i.test(ep.titulo)
                ? `Episódio ${ep.numero}`
                : `Episódio ${ep.numero} – ${ep.titulo}`;

            let texto = `🎌 *${s.anime.titulo}*\n` +
                `📺 *${nomeEp}*\n\n` +
                `🔗 *Link para assistir:*\n${urlVideo}\n\n` +
                `_Abra no navegador do celular (Chrome, Firefox, Samsung Internet)._`;

            if (probe.certain) {
                texto += `\n\n⚠️ _Aviso: o servidor de vídeo respondeu ${probe.status} — o link pode estar fora do ar. Tente abrir mesmo assim ou escolha outro episódio._`;
            }

            await dizer(texto);
            return reagir('✅');
        }

        const despachar = async () => {
            if (!args.length) {
                const todos = await listaAnimes();
                const alta = todos.filter((a) => a.emAlta);
                const base = alta.length ? alta : todos;
                salvaSessao(chave, { resultados: base.slice(0, POR_LISTA) });
                return dizer(ajuda(p) + '\n\n' + textoLista(alta.length ? 'Em alta' : 'Animes', base, p));
            }

            const sub = norm(args[0]);
            const resto = args.slice(1);

            // Número = abrir item da última lista; se não existir na lista, vira busca (ex.: o anime "86")
            if (/^\d+$/.test(sub) && args.length === 1) {
                const s0 = sessao(chave);
                const n = parseInt(sub, 10);
                if (s0 && s0.resultados && n >= 1 && n <= s0.resultados.length) return abrir(n);
            }
            if (sub === 'buscar' || sub === 'b') {
                if (!resto.length) return dizer(`❓ Use: *${p}${CMD} buscar <nome>*`);
                return buscar(resto);
            }
            if (sub === 'ajuda' || sub === 'help') return dizer(ajuda(p));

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

            return buscar(args);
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
