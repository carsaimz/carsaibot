/**
 * commands/animes.js - Animes Grátis para CarsaiBot
 *
 * Mesma lógica do player HTML "Animes Grátis", mas dentro do WhatsApp:
 *   GET /animes -> lista | GET /anime/{id} -> episódios | GET /play/{token} -> { url }
 * Como o link do .mp4 não toca no WhatsApp, o bot baixa o vídeo com um "navegador
 * simulado" (User-Agent de Chrome, Referer, cookies, redirects e Range, igual ao
 * <video> do navegador), valida o arquivo e envia como vídeo (ou documento se grande).
 * Links .m3u8 (HLS, tratados pelo hls.js no HTML) são convertidos com ffmpeg, se existir.
 *
 * Uso:
 *   !animes                      -> ajuda + em alta
 *   !animes <texto>              -> busca
 *   !animes <número>             -> abre o anime da lista (senão, busca)
 *   !animes buscar <texto>       -> força busca (ex.: buscar 86)
 *   !animes ep <n>               -> baixa e envia o episódio
 *   !animes eps [página]         -> lista episódios
 *   !animes prox | ant           -> próximo / anterior
 *   !animes alta | novos | dublados | generos | genero <nome>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { footer } = require('../lib/utils');

const CMD = 'animes';
const API = (process.env.ANIMES_API || 'https://apigratuita-animesgratis-derq.vercel.app').replace(/\/+$/, '');
const MB = 1024 * 1024;
const LIMITE_VIDEO = (Number(process.env.ANIMES_LIMITE_VIDEO_MB) || 64) * MB; // acima disso vai como documento
const MAX_BYTES = (Number(process.env.ANIMES_MAX_MB) || 1800) * MB;           // WhatsApp aceita até 2 GB
const TIMEOUT_MS = 20000;       // chamadas à API
const STALL_MS = 30000;         // download parado
const MAX_TENTATIVAS = 4;       // retomadas do download
const MAX_SIMULTANEOS = 2;      // downloads ao mesmo tempo no bot
const TTL_LISTA = 10 * 60 * 1000;
const TTL_SESSAO = 20 * 60 * 1000;
const POR_LISTA = 15;
const POR_PAGINA_EPS = 40;
const TMP = path.join(os.tmpdir(), 'carsai-animes');
const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

const http = (...a) => (global.fetch ? global.fetch(...a) : require('node-fetch')(...a));

/* ---------------- Utilidades ---------------- */
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const limpa = (s) => String(s ?? '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
const corta = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const urlOk = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '');
const mb = (b) => (b / MB).toFixed(b < 10 * MB ? 1 : 0) + ' MB';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class ErroApi extends Error {
    constructor(msg, status = 0, fatal = false) { super(msg); this.status = status; this.fatal = fatal; }
}

/* ---------------- API (lógica do HTML) ---------------- */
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
            ultimo = e instanceof ErroApi ? e : new ErroApi(e.name === 'AbortError' ? 'A API demorou demais para responder.' : (e.message || 'Falha ao acessar a API.'));
            if (ultimo.status >= 400 && ultimo.status < 500) break;
            if (i < retries) await sleep(500 * (i + 1));
        } finally { clearTimeout(t); }
    }
    throw ultimo;
}

// title(), epNum() e epName() do HTML
function normAnime(a) {
    const eps = Array.isArray(a.episodios) ? a.episodios : [];
    const datas = eps.map((e) => e.criadoEm || e.data).filter(Boolean).sort();
    const titulo = limpa(a.titulo || a.animeTitulo || 'Sem título');
    return {
        id: String(a.id), titulo, capa: urlOk(a.capa), sinopse: limpa(a.sinopse),
        generos: Array.isArray(a.generos) ? a.generos.map(String) : [],
        emAlta: !!a.emAlta, dublado: /dublad/i.test(titulo),
        total: Number(a.totalEpisodios) || eps.length,
        atualizado: datas.length ? datas[datas.length - 1] : a.criadoEm || '',
        episodios: eps.map((e) => {
            const n = Number(e.numero ?? e.episodio ?? 0) || 0;
            return { id: String(e.id), numero: n, titulo: limpa(e.titulo) || `Episódio ${n}`, video: e.video ? String(e.video) : '' };
        }).sort((x, y) => x.numero - y.numero),
    };
}

let cacheLista = { t: 0, dados: null };
async function listaAnimes() { // GET /animes -> { animes: [...] }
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

async function detalheAnime(id) { // GET /anime/{id}; se falhar, usa o item da lista (como o getAnime do HTML)
    try { return normAnime(await request('/anime/' + encodeURIComponent(id))); }
    catch (e) {
        const hit = (await listaAnimes().catch(() => [])).find((a) => a.id === String(id));
        if (!hit) throw e;
        return hit;
    }
}

async function urlEpisodio(token) { // GET /play/{token} -> { url }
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

/* ---------------- Navegador simulado ---------------- */
function guardaCookies(jar, res, host) {
    const lista = (res.headers.getSetCookie && res.headers.getSetCookie()) || (res.headers.raw && res.headers.raw()['set-cookie']) || [];
    for (const c of lista) {
        const [par] = String(c).split(';');
        const i = par.indexOf('=');
        if (i > 0) { if (!jar.has(host)) jar.set(host, new Map()); jar.get(host).set(par.slice(0, i).trim(), par.slice(i + 1).trim()); }
    }
}

/** GET com cabeçalhos de <video> de um Chrome, seguindo redirects e levando cookies/Referer. */
async function navegar(url, { range, jar, signal }) {
    let atual = url;
    for (let salto = 0; salto < 8; salto++) {
        const u = new URL(atual);
        const cookies = jar.get(u.host);
        const headers = {
            'User-Agent': UA,
            Accept: 'video/webm,video/ogg,video/*;q=0.9,application/ogg;q=0.7,audio/*;q=0.6,*/*;q=0.5',
            'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
            'Accept-Encoding': 'identity',
            Range: range || 'bytes=0-',
            Referer: u.hostname.endsWith('archive.org') ? 'https://archive.org/' : u.origin + '/',
            'Sec-Fetch-Dest': 'video', 'Sec-Fetch-Mode': 'no-cors', 'Sec-Fetch-Site': 'same-origin',
        };
        if (cookies && cookies.size) headers.Cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
        const res = await http(atual, { headers, redirect: 'manual', signal });
        guardaCookies(jar, res, u.host);
        if ([301, 302, 303, 307, 308].includes(res.status) && res.headers.get('location')) {
            try { await res.body?.cancel?.(); } catch { /* ignora */ }
            atual = new URL(res.headers.get('location'), atual).href;
            continue;
        }
        return res;
    }
    throw new ErroApi('Redirecionamentos demais no servidor de vídeo.', 0, true);
}

function erroHttp(status) {
    const msg = status === 401 || status === 403 ? `O servidor de vídeo recusou o acesso (${status}).`
        : status === 404 ? 'O arquivo de vídeo não existe mais no servidor (404).'
        : status === 429 ? 'O servidor de vídeo limitou as requisições (429). Tente em alguns minutos.'
        : `O servidor de vídeo respondeu com erro ${status}.`;
    return new ErroApi(msg, status, status >= 400 && status < 500 && status !== 429);
}

/** Baixa para um arquivo, retomando de onde parou se a conexão cair. */
async function baixar(urlVideo, destino, aoSaberTamanho) {
    const jar = new Map();
    const fh = await fs.promises.open(destino, 'w');
    let escrito = 0, total = null, tentativa = 0, avisou = false;
    try {
        for (;;) {
            const ctrl = new AbortController();
            let timer = setTimeout(() => ctrl.abort(), STALL_MS);
            const rearma = () => { clearTimeout(timer); timer = setTimeout(() => ctrl.abort(), STALL_MS); };
            try {
                const res = await navegar(urlVideo, { range: `bytes=${escrito}-`, jar, signal: ctrl.signal });
                if (res.status === 416 && total && escrito >= total) break;
                if (res.status !== 200 && res.status !== 206) { try { await res.body?.cancel?.(); } catch { /* ignora */ } throw erroHttp(res.status); }
                if (res.status === 200 && escrito > 0) { escrito = 0; await fh.truncate(0); } // servidor ignorou o Range
                const cr = /bytes\s+\d+-\d+\/(\d+)/i.exec(res.headers.get('content-range') || '');
                const cl = Number(res.headers.get('content-length')) || null;
                total = cr ? Number(cr[1]) : cl ? escrito + cl : total;
                if (total && total > MAX_BYTES) { try { await res.body?.cancel?.(); } catch { /* ignora */ } throw new ErroApi(`O arquivo é grande demais (${mb(total)}). Limite: ${mb(MAX_BYTES)}.`, 0, true); }
                if (!avisou) { avisou = true; await aoSaberTamanho(total); }
                for await (const chunk of res.body) {
                    rearma();
                    await fh.write(chunk, 0, chunk.length, escrito);
                    escrito += chunk.length;
                    if (escrito > MAX_BYTES) throw new ErroApi(`O arquivo passou do limite de ${mb(MAX_BYTES)}.`, 0, true);
                }
                if (total && escrito < total) throw new Error('conexão encerrada antes do fim');
                break;
            } catch (e) {
                if (e.name === 'AbortError') e = new ErroApi('O servidor de vídeo parou de responder.');
                if (e.fatal || ++tentativa >= MAX_TENTATIVAS) throw (e instanceof ErroApi ? e : new ErroApi(`Falha no download: ${e.message || e}`));
                await sleep(600 * tentativa);
            } finally { clearTimeout(timer); }
        }
    } finally { await fh.close(); }
    return escrito;
}

/** HLS (.m3u8): o HTML usa hls.js; aqui o ffmpeg junta os segmentos num .mp4. */
function baixarHls(urlVideo, destino) {
    return new Promise((resolve, reject) => {
        const args = ['-y', '-loglevel', 'error', '-user_agent', UA, '-headers', `Referer: ${new URL(urlVideo).origin}/\r\n`,
            '-i', urlVideo, '-c', 'copy', '-bsf:a', 'aac_adtstoasc', '-movflags', '+faststart', '-f', 'mp4', destino];
        const p = spawn(process.env.FFMPEG_PATH || 'ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
        let err = '';
        const t = setTimeout(() => p.kill('SIGKILL'), 40 * 60 * 1000);
        p.stderr.on('data', (d) => { err = (err + d).slice(-400); });
        p.on('error', (e) => { clearTimeout(t); reject(new ErroApi(e.code === 'ENOENT'
            ? 'Este episódio usa HLS (.m3u8) e o ffmpeg não está instalado no servidor do bot.' : `ffmpeg: ${e.message}`, 0, true)); });
        p.on('close', (code) => { clearTimeout(t); code === 0 ? resolve() : reject(new ErroApi(`Falha ao converter o HLS (ffmpeg ${code}). ${err.trim()}`, 0, true)); });
    });
}

/** Confere o que foi baixado de verdade (evita mandar página de erro como "vídeo"). */
async function inspecionar(arquivo) {
    const fh = await fs.promises.open(arquivo, 'r');
    try {
        const buf = Buffer.alloc(16);
        const { bytesRead } = await fh.read(buf, 0, 16, 0);
        const tamanho = (await fh.stat()).size;
        if (!bytesRead || tamanho < 1024) throw new ErroApi('O servidor devolveu um arquivo vazio ou incompleto.', 0, true);
        if (buf.slice(4, 8).toString('latin1') === 'ftyp') return { tipo: 'mp4', mime: 'video/mp4', ext: 'mp4', tamanho };
        if (buf.readUInt32BE(0) === 0x1a45dfa3) return { tipo: 'mkv', mime: 'video/webm', ext: 'webm', tamanho };
        const ini = buf.toString('latin1').trimStart();
        if (ini.startsWith('<') || ini.startsWith('{')) throw new ErroApi('O servidor devolveu uma página em vez do vídeo (acesso bloqueado ou link expirado).', 0, true);
        return { tipo: 'desconhecido', mime: 'video/mp4', ext: 'mp4', tamanho };
    } finally { await fh.close(); }
}

try { // limpa sobras de execuções anteriores
    fs.mkdirSync(TMP, { recursive: true });
    for (const f of fs.readdirSync(TMP)) { const p = path.join(TMP, f); if (Date.now() - fs.statSync(p).mtimeMs > 3600 * 1000) fs.unlinkSync(p); }
} catch { /* sem permissão: tratado ao baixar */ }

/* ---------------- Sessão por usuário/chat ---------------- */
const sessoes = new Map();
const ocupados = new Set();
let ativos = 0;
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
        `\n\n▶ *${p}${CMD} ep <número>* para assistir` +
        (paginas > 1 ? `\n📄 *${p}${CMD} eps <página>* para ver mais` : '');
}

function ajuda(p) {
    return `🎌 *ANIMES GRÁTIS*\n\n` +
        `🔎 *${p}${CMD} <nome>* – buscar (ou *buscar <nome>*)\n` +
        `🔢 *${p}${CMD} <número>* – abrir da lista\n` +
        `▶ *${p}${CMD} ep <n>* – baixar e enviar o episódio\n` +
        `📄 *${p}${CMD} eps [página]* – listar episódios\n` +
        `⏭ *${p}${CMD} prox* / *ant* – navegar\n` +
        `🔥 *${p}${CMD} alta* · 🆕 *novos* · 🇧🇷 *dublados*\n` +
        `🏷 *${p}${CMD} generos* · *genero <nome>*`;
}

/* ---------------- Comando ---------------- */
module.exports = {
    nome: CMD,
    descricao: 'Busca animes e envia episódios (API Animes Grátis)',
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
            const achados = (await listaAnimes()).filter((a) => { const t = norm(a.titulo); return palavras.every((w) => t.includes(w)); });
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

        async function enviarEp(numero) {
            const s = sessao(chave);
            if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>* e depois *${p}${CMD} <número>*.`);
            const ep = s.anime.episodios.find((e) => e.numero === numero);
            if (!ep) return dizer(`❌ Episódio ${numero} não existe. Veja *${p}${CMD} eps*.`);
            if (ocupados.has(chave)) return dizer('⏳ Aguarde o envio anterior terminar.');
            if (ativos >= MAX_SIMULTANEOS) return dizer('⏳ O bot está processando outros episódios. Tente de novo em instantes.');
            ocupados.add(chave); ativos++;
            const destino = path.join(TMP, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.part`);
            let urlVideo = '';
            try {
                await reagir('⏳');
                urlVideo = await urlEpisodio(ep.video); // token inválido -> "Indisponível", sem baixar nada
                salvaSessao(chave, { ultimoEp: ep.numero });
                fs.mkdirSync(TMP, { recursive: true });

                const legenda = `🎌 *${s.anime.titulo}*\n📺 Episódio ${ep.numero}${/^Epis[oó]dio/i.test(ep.titulo) ? '' : ` – ${ep.titulo}`}`;
                if (/\.m3u8(\?|$)/i.test(urlVideo)) {
                    await dizer(`⬇ Convertendo o episódio ${ep.numero} (HLS)… pode levar alguns minutos.`);
                    await baixarHls(urlVideo, destino);
                } else {
                    await baixar(urlVideo, destino, (total) =>
                        dizer(`⬇ Baixando o episódio ${ep.numero}${total ? ` (${mb(total)})` : ''}… pode levar alguns minutos.`));
                }
                const info = await inspecionar(destino);
                await dizer(`📤 Enviando (${mb(info.tamanho)})…`);

                const nomeArq = `${s.anime.titulo} - Ep ${ep.numero}.${info.ext}`.replace(/[\\/:*?"<>|]/g, '');
                const comoDoc = () => sock.sendMessage(from, { document: { url: destino }, mimetype: info.mime, fileName: nomeArq, caption: legenda + footer() }, { quoted: msg });
                let enviado = false;
                if (info.tipo === 'mp4' && info.tamanho <= LIMITE_VIDEO) {
                    try { await sock.sendMessage(from, { video: { url: destino }, mimetype: 'video/mp4', caption: legenda + footer() }, { quoted: msg }); enviado = true; }
                    catch (e) { console.error(`[${CMD}] envio como vídeo falhou:`, e && e.message); }
                }
                if (!enviado) await comoDoc();
                return reagir('✅');
            } catch (e) {
                const indisponivel = e && e.status === 404 && !urlVideo;
                console.error(`[${CMD}] ep ${numero}:`, e && e.message);
                await reagir('❌');
                if (indisponivel) return dizer(`⚠ *Indisponível:* ${e.message}`);
                return dizer(`⚠ *Não consegui enviar o episódio:* ${(e && e.message) || 'erro inesperado.'}` +
                    (urlVideo ? `\n\n🔗 Link direto (abra no navegador do celular):\n${urlVideo}` : ''));
            } finally {
                ocupados.delete(chave); ativos--;
                fs.promises.unlink(destino).catch(() => {});
            }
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
            if (sub === 'novos') return mostrarLista('Atualizados recentemente', [...(await listaAnimes())].sort((a, b) => (Date.parse(b.atualizado) || 0) - (Date.parse(a.atualizado) || 0)));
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
                return mostrarLista(`Gênero: ${resto.join(' ')}`, (await listaAnimes()).filter((a) => a.generos.some((x) => norm(x) === g)));
            }

            if (sub === 'eps') {
                const s = sessao(chave);
                if (!s || !s.anime) return dizer(`❓ Abra um anime primeiro: *${p}${CMD} <nome>*.`);
                return dizer(textoEpisodios(s.anime, parseInt(resto[0], 10) || 1, p));
            }
            if (sub === 'ep') {
                const n = parseInt(resto[0], 10);
                if (!Number.isFinite(n)) return dizer(`❓ Use: *${p}${CMD} ep <número>*`);
                return enviarEp(n);
            }
            if (sub === 'prox' || sub === 'ant') {
                const s = sessao(chave);
                if (!s || !s.anime || s.ultimoEp == null) return dizer(`❓ Abra um episódio primeiro: *${p}${CMD} ep <número>*.`);
                const eps = s.anime.episodios;
                const i = eps.findIndex((e) => e.numero === s.ultimoEp) + (sub === 'prox' ? 1 : -1);
                if (!eps[i]) return dizer(sub === 'prox' ? '🏁 Você já está no último episódio.' : '⏮ Este é o primeiro episódio.');
                return enviarEp(eps[i].numero);
            }

            return buscar(args); // qualquer outra coisa = busca por título
        };

        try {
            await despachar(); // await garante que QUALQUER erro dos subcomandos caia no catch
        } catch (e) {
            console.error(`[${CMD}]`, e);
            const indisponivel = e && e.status === 404;
            return dizer(`⚠ *${indisponivel ? 'Indisponível' : 'Não foi possível concluir'}:* ${(e && e.message) || 'Erro inesperado.'}` +
                (indisponivel ? '' : '\n_Tente novamente em instantes._'));
        }
    },
};
/* CarsaiBot - carsai - CarsaiDev */
