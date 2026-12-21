/**
 * commands/animes.js - Comando de animes grátis (AnimesGrátis API)
 *
 * ⚠️ Sobre a verificação de links:
 *   O archive.org responde de forma diferente para HEAD vs GET+Range.
 *   O navegador usa GET+Range (o <video> faz isso automaticamente), então
 *   é isso que o bot usa para sondar. HEAD é só fallback.
 *   E mesmo se a sonda falhar, o link É ENVIADO (a sonda pode errar).
 *
 * 🔧 Adaptado por CarsaiBot
 */
const { footer } = require('../lib/utils');
const axios = require('axios');

const API = "https://apigratuita-animesgratis-derq.vercel.app";

const MAX_FILE_BYTES    = 100 * 1024 * 1024; // 100 MB
const VIDEO_DIRECT_LIMIT = 16 * 1024 * 1024; // 16 MB

// User-Agent de navegador — muitos CDNs bloqueiam UA vazio/curl
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

const cache = { lista: null, animes: {} };

const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const titulo = a => a.titulo || a.animeTitulo || "Sem título";
const numEp = e => Number(e.numero ?? e.episodio ?? 0);
const nomeEp = e => e.titulo || ("Episódio " + numEp(e));
const ehM3u8 = url => /\.m3u8(\?|$)/i.test(url);
const fmtMB = bytes => (bytes / 1048576).toFixed(1) + " MB";

async function api(path) {
    const { data } = await axios.get(API + path, { timeout: 20000 });
    return data;
}

async function getLista() {
    if (!cache.lista) {
        const d = await api("/animes");
        cache.lista = d.animes || [];
    }
    return cache.lista;
}

async function getAnime(id) {
    if (!cache.animes[id]) {
        try {
            cache.animes[id] = await api("/anime/" + encodeURIComponent(id));
        } catch (e) {
            const hit = (await getLista()).find(a => a.id === id);
            if (!hit) throw e;
            cache.animes[id] = hit;
        }
    }
    return cache.animes[id];
}

const getPlay = token => api("/play/" + encodeURIComponent(token));

async function resolverAnime(arg) {
    const lista = await getLista();
    let hit = lista.find(a => String(a.id) === String(arg));
    if (hit) return getAnime(hit.id);
    const q = norm(arg);
    hit = lista.find(a => norm(titulo(a)) === q);
    if (hit) return getAnime(hit.id);
    hit = lista.find(a => norm(titulo(a)).includes(q));
    if (hit) return getAnime(hit.id);
    return null;
}

/**
 * Sonda o vídeo de forma confiável.
 *  1) GET com Range: bytes=0-0  (igual o <video> do navegador faz)
 *  2) Fallback: HEAD (se o GET for bloqueado ou der timeout)
 *
 * Retorna { alive, size, status }.
 *   alive = true  -> 2xx/3xx (inclui 206 Partial Content do archive.org)
 *   size          -> extraído de Content-Range ("bytes 0-0/TAMANHO")
 *                    ou de Content-Length
 */
async function probeVideo(url) {
    // ---- 1) GET com Range (mais confiável) ----
    try {
        const res = await axios.get(url, {
            timeout: 12000,
            maxRedirects: 8,
            validateStatus: () => true,
            responseType: "arraybuffer",
            headers: {
                "User-Agent": BROWSER_UA,
                "Range": "bytes=0-0",
                "Accept": "video/mp4,video/*;q=0.9,*/*;q=0.8"
            }
        });

        if (res.status >= 200 && res.status < 400) {
            // 206 Partial Content (esperado) ou 200 OK
            let size = 0;
            const cr = res.headers["content-range"]; // "bytes 0-0/12345678"
            if (cr) {
                const m = String(cr).match(/\/(\d+)\s*$/);
                if (m) size = Number(m[1]);
            }
            if (!size) size = Number(res.headers["content-length"] || 0);
            return { alive: true, size, status: res.status };
        }
        if (res.status === 405) {
            // archive.org devolve 405 para HEAD/GET em alguns nós — tenta HEAD
            return probeHead(url);
        }
        return { alive: false, size: 0, status: res.status };
    } catch {
        // timeout / erro de rede — tenta HEAD como última tentativa
        return probeHead(url);
    }
}

async function probeHead(url) {
    try {
        const res = await axios.head(url, {
            timeout: 8000,
            maxRedirects: 8,
            validateStatus: () => true,
            headers: { "User-Agent": BROWSER_UA }
        });
        if (res.status >= 200 && res.status < 400) {
            return {
                alive: true,
                size: Number(res.headers["content-length"] || 0),
                status: res.status
            };
        }
        return { alive: false, size: 0, status: res.status };
    } catch {
        return { alive: false, size: 0, status: 0 };
    }
}

async function tentarEnviarMidia(sock, from, url, caption, msg, tamanho) {
    const opts = { quoted: msg };
    const comoVideo = tamanho > 0 && tamanho <= VIDEO_DIRECT_LIMIT;

    try {
        if (comoVideo) {
            await sock.sendMessage(from, {
                video: { url },
                caption,
                mimetype: "video/mp4"
            }, opts);
        } else {
            await sock.sendMessage(from, {
                document: { url },
                mimetype: "video/mp4",
                fileName: `anime_ep${Date.now()}.mp4`,
                caption: caption + `\n\n📎 Enviado como documento (arquivo grande).`
            }, opts);
        }
        return true;
    } catch (e) {
        console.error("[animes] falha ao enviar mídia:", e.message);
        return false;
    }
}

module.exports = {
    nome: "animes",
    descricao: "Animes grátis: lista, busca, episódios e player",
    categoria: "download",
    aliases: ["ag"],
    exemplo: "!animes buscar naruto",

    executar: async (sock, msg, args, extra) => {
        const from = msg.key.remoteJid;
        const sub = (args[0] || "").toLowerCase();

        try {
            // ---------- SEM ARG / HOME ----------
            if (!sub || sub === "home") {
                await sock.sendMessage(from, { text: "⏳ Carregando catálogo..." }, { quoted: msg });
                const lista = await getLista();
                const destaque = lista.find(a => a.emAlta) || lista[0];
                const top = lista.slice(0, 10).map((a, i) => {
                    const n = a.totalEpisodios ?? (a.episodios || []).length;
                    return `${i + 1}. *${titulo(a)}*${n ? ` · ${n} eps` : ""}`;
                }).join("\n");

                let texto = `📺 *ANIMES GRÁTIS*\n\n`;
                if (destaque) {
                    texto += `🔥 *Em alta:* ${titulo(destaque)}\n`;
                    if (destaque.sinopse) {
                        const s = destaque.sinopse;
                        texto += `_${s.slice(0, 200)}${s.length > 200 ? "..." : ""}_\n`;
                    }
                    texto += `\n`;
                }
                texto += `*Top da lista:*\n${top}\n\n`;
                texto += `*Comandos:*\n`;
                texto += `• !animes lista — todos os animes\n`;
                texto += `• !animes buscar <nome> — buscar\n`;
                texto += `• !animes info <id|nome> — detalhes\n`;
                texto += `• !animes eps <id|nome> — episódios\n`;
                texto += `• !animes play <nome> <ep> — envia o link do vídeo\n`;
                texto += `• !animes play <nome> <ep> arquivo — tenta enviar o vídeo (<= 100MB)`;
                return sock.sendMessage(from, { text: texto + footer() }, { quoted: msg });
            }

            // ---------- LISTA ----------
            if (sub === "lista") {
                await sock.sendMessage(from, { text: "⏳ Carregando catálogo..." }, { quoted: msg });
                const lista = await getLista();
                const linhas = lista.map((a, i) => {
                    const n = a.totalEpisodios ?? (a.episodios || []).length;
                    return `${i + 1}. *${titulo(a)}*${n ? ` (${n} eps)` : ""}\n   🆔 ${a.id}`;
                }).join("\n");
                return sock.sendMessage(from, {
                    text: `📺 *TODOS OS ANIMES* (${lista.length})\n\n${linhas}\n\n_Use !animes info <id> ou !animes eps <nome>_` + footer()
                }, { quoted: msg });
            }

            // ---------- BUSCAR ----------
            if (sub === "buscar" || sub === "search" || sub === "b") {
                const termo = args.slice(1).join(" ");
                if (!termo) {
                    return sock.sendMessage(from, {
                        text: "❓ Use: !animes buscar <nome>" + footer()
                    }, { quoted: msg });
                }
                const lista = await getLista();
                const q = norm(termo);
                const res = lista.filter(a => norm(titulo(a)).includes(q));
                if (!res.length) {
                    return sock.sendMessage(from, {
                        text: `❌ Nenhum anime encontrado para "*${termo}*".` + footer()
                    }, { quoted: msg });
                }
                const linhas = res.slice(0, 20).map((a, i) => {
                    const n = a.totalEpisodios ?? (a.episodios || []).length;
                    return `${i + 1}. *${titulo(a)}*${n ? ` (${n} eps)` : ""}\n   🆔 ${a.id}`;
                }).join("\n");
                return sock.sendMessage(from, {
                    text: `🔍 *Resultados (${res.length})* para "${termo}":\n\n${linhas}\n\n_Use !animes info <id> para detalhes_` + footer()
                }, { quoted: msg });
            }

            // ---------- INFO ----------
            if (sub === "info" || sub === "i") {
                const alvo = args.slice(1).join(" ");
                if (!alvo) {
                    return sock.sendMessage(from, {
                        text: "❓ Use: !animes info <id|nome>" + footer()
                    }, { quoted: msg });
                }
                const a = await resolverAnime(alvo);
                if (!a) {
                    return sock.sendMessage(from, {
                        text: `❌ Anime "*${alvo}*" não encontrado.` + footer()
                    }, { quoted: msg });
                }
                const eps = [...(a.episodios || [])].sort((x, y) => numEp(x) - numEp(y));
                let texto = `📺 *${titulo(a)}*\n\n`;
                if (a.generos?.length) texto += `🎭 Gêneros: ${a.generos.join(", ")}\n`;
                if (a.totalEpisodios || eps.length) texto += `📼 Episódios: ${a.totalEpisodios ?? eps.length}\n`;
                texto += `🆔 ${a.id}\n\n`;
                if (a.sinopse) texto += `📝 *Sinopse:*\n${a.sinopse}\n\n`;
                texto += `_Use !animes eps ${a.id} para ver episódios_`;

                const opts = { quoted: msg };
                if (a.capa) {
                    return sock.sendMessage(from, {
                        image: { url: a.capa },
                        caption: texto + footer()
                    }, opts);
                }
                return sock.sendMessage(from, { text: texto + footer() }, opts);
            }

            // ---------- EPISÓDIOS ----------
            if (sub === "eps" || sub === "ep" || sub === "episodios") {
                const alvo = args.slice(1).join(" ");
                if (!alvo) {
                    return sock.sendMessage(from, {
                        text: "❓ Use: !animes eps <id|nome>" + footer()
                    }, { quoted: msg });
                }
                const a = await resolverAnime(alvo);
                if (!a) {
                    return sock.sendMessage(from, {
                        text: `❌ Anime "*${alvo}*" não encontrado.` + footer()
                    }, { quoted: msg });
                }
                const eps = [...(a.episodios || [])].sort((x, y) => numEp(x) - numEp(y));
                if (!eps.length) {
                    return sock.sendMessage(from, {
                        text: `⚠️ *${titulo(a)}* não tem episódios disponíveis.` + footer()
                    }, { quoted: msg });
                }
                const linhas = eps.slice(0, 50).map(e =>
                    `• Ep ${numEp(e)} — ${nomeEp(e)}`
                ).join("\n");
                return sock.sendMessage(from, {
                    text: `📼 *${titulo(a)}* (${eps.length} eps)\n\n${linhas}\n\n_Use !animes play ${titulo(a)} <número do ep>_` + footer()
                }, { quoted: msg });
            }

            // ---------- PLAY ----------
            if (sub === "play" || sub === "assistir" || sub === "p") {
                let resto = args.slice(1);
                let modo = "link";
                const ultimo = (resto[resto.length - 1] || "").toLowerCase();
                if (["arquivo", "file", "vid", "video", "mp4"].includes(ultimo)) {
                    modo = "arquivo";
                    resto = resto.slice(0, -1);
                }

                if (resto.length < 2) {
                    return sock.sendMessage(from, {
                        text: "❓ Use: !animes play <nome do anime> <número do ep> [arquivo]" + footer()
                    }, { quoted: msg });
                }

                const epNumero = Number(resto[resto.length - 1]);
                if (!epNumero || epNumero < 1) {
                    return sock.sendMessage(from, {
                        text: "❌ Informe o número do episódio. Ex: !animes play naruto 1" + footer()
                    }, { quoted: msg });
                }

                const nomeAnime = resto.slice(0, -1).join(" ");
                const a = await resolverAnime(nomeAnime);
                if (!a) {
                    return sock.sendMessage(from, {
                        text: `❌ Anime "*${nomeAnime}*" não encontrado.` + footer()
                    }, { quoted: msg });
                }

                const eps = [...(a.episodios || [])].sort((x, y) => numEp(x) - numEp(y));
                const ep = eps.find(e => numEp(e) === epNumero);
                if (!ep) {
                    return sock.sendMessage(from, {
                        text: `❌ Episódio ${epNumero} não encontrado. Disponíveis: ${eps.map(numEp).join(", ").slice(0, 200)}` + footer()
                    }, { quoted: msg });
                }

                await sock.sendMessage(from, { text: "⏳ Obtendo link do vídeo..." }, { quoted: msg });

                const { url } = await getPlay(ep.video);
                if (!url) throw new Error("API não retornou link");

                const legenda = `▶️ *${titulo(a)}* — ${nomeEp(ep)}`;

                // ---- Sonda o vídeo (igual o navegador: GET + Range) ----
                // NÃO bloqueia se a sonda falhar — o link vai mesmo assim.
                const probe = await probeVideo(url);

                // HLS (.m3u8) nunca reproduz no WhatsApp — sempre link
                if (ehM3u8(url)) {
                    return sock.sendMessage(from, {
                        text: `${legenda}\n\n🔗 *Link (HLS .m3u8):*\n${url}\n\n⚠️ Este episódio é streaming HLS. Abra o link em um player compatível (VLC, MX Player) ou navegador.` + footer()
                    }, { quoted: msg });
                }

                // ---- MODO PADRÃO: só link ----
                if (modo === "link") {
                    const aviso = probe.alive
                        ? ""
                        : `\n\n⚠️ _Não consegui pré-verificar o link (status ${probe.status}). Ele pode funcionar mesmo assim — tente abrir no navegador._`;
                    return sock.sendMessage(from, {
                        text: `${legenda}\n\n🔗 *Link:*\n${url}${aviso}\n\n_Dica: adicione "arquivo" no fim p/ receber o vídeo (<= 100MB)._` + footer()
                    }, { quoted: msg });
                }

                // ---- MODO ARQUIVO ----
                const size = probe.size;

                if (size > MAX_FILE_BYTES) {
                    return sock.sendMessage(from, {
                        text: `${legenda}\n\n⚠️ Vídeo com ~${fmtMB(size)} — acima do limite de 100MB do WhatsApp. Enviando só o link.\n\n🔗 *Link:*\n${url}` + footer()
                    }, { quoted: msg });
                }

                if (size > VIDEO_DIRECT_LIMIT) {
                    await sock.sendMessage(from, {
                        text: `📤 Vídeo grande (~${fmtMB(size)}). Enviando como documento — pode demorar um pouco...`
                    }, { quoted: msg });
                } else if (size > 0) {
                    await sock.sendMessage(from, {
                        text: `📤 Enviando vídeo (~${fmtMB(size)})...`
                    }, { quoted: msg });
                } else {
                    await sock.sendMessage(from, {
                        text: `📤 Enviando vídeo...`
                    }, { quoted: msg });
                }

                const enviado = await tentarEnviarMidia(sock, from, url, legenda + footer(), msg, size);
                if (enviado) return;

                // Fallback: link
                return sock.sendMessage(from, {
                    text: `${legenda}\n\n⚠️ Não foi possível enviar o arquivo diretamente. Segue o link:\n\n🔗 *Link:*\n${url}` + footer()
                }, { quoted: msg });
            }

            // Sub desconhecido
            return sock.sendMessage(from, {
                text: `❓ Subcomando "*${sub}*" inválido.\n\nUse: !animes, !animes lista, !animes buscar <nome>, !animes info <nome>, !animes eps <nome>, !animes play <nome> <ep> [arquivo]` + footer()
            }, { quoted: msg });

        } catch (err) {
            console.error("[animes]", err);
            return sock.sendMessage(from, {
                text: `❌ Erro: ${err.message}` + footer()
            }, { quoted: msg });
        }
    }
};
