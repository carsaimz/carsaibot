/**
 * commands/animes.js - Comando de animes grátis (AnimesGrátis API)
 *
 * Subcomandos:
 *   !animes                          -> destaque + top 10
 *   !animes lista                    -> catálogo completo
 *   !animes buscar <termo>           -> busca por título
 *   !animes info <id|nome>           -> detalhes do anime
 *   !animes eps  <id|nome>           -> lista de episódios
 *   !animes play <nome> <ep>         -> envia o LINK do vídeo (padrão)
 *   !animes play <nome> <ep> arquivo -> tenta ENVIAR o vídeo (<= 100MB)
 *
 * ⚠️ Nota importante sobre os links:
 *   A API retorna URLs do archive.org. Muitos itens estão sendo removidos
 *   (provavelmente por direitos autorais), então o link pode estar quebrado.
 *   Por isso, o comando agora verifica o status HTTP (HEAD) antes de enviar.
 *
 * 🔧 Adaptado por CarsaiBot
 */
const { footer } = require('../lib/utils');
const axios = require('axios');

const API = "https://apigratuita-animesgratis-derq.vercel.app";

const MAX_FILE_BYTES    = 100 * 1024 * 1024; // 100 MB
const VIDEO_DIRECT_LIMIT = 16 * 1024 * 1024; // 16 MB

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

/**
 * Verifica se o link do vídeo está acessível (status 2xx/3xx).
 * Retorna true se vivo, false se quebrado (404, 403, timeout, etc.).
 */
async function checkLink(url) {
    try {
        const res = await axios.head(url, {
            timeout: 8000,
            maxRedirects: 5,
            validateStatus: () => true, // não lançar em 4xx/5xx
            headers: { "User-Agent": "Mozilla/5.0" }
        });
        return res.status >= 200 && res.status < 400;
    } catch {
        return false;
    }
}

async function getSize(url) {
    try {
        const { headers } = await axios.head(url, {
            timeout: 10000,
            maxRedirects: 5,
            headers: { "User-Agent": "Mozilla/5.0" }
        });
        return Number(headers["content-length"] || 0);
    } catch {
        return 0;
    }
}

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

                // 1) Verifica se o link está VIVO antes de qualquer coisa
                const linkVivo = await checkLink(url);
                if (!linkVivo) {
                    return sock.sendMessage(from, {
                        text: `${legenda}\n\n❌ *Episódio indisponível.*\n\nO link retornado pela API está quebrado (o arquivo provavelmente foi removido do archive.org). Tente outro episódio ou outro anime.` + footer()
                    }, { quoted: msg });
                }

                // 2) HLS (.m3u8) nunca reproduz no WhatsApp — sempre link
                if (ehM3u8(url)) {
                    return sock.sendMessage(from, {
                        text: `${legenda}\n\n🔗 *Link (HLS .m3u8):*\n${url}\n\n⚠️ Este episódio é streaming HLS. Abra o link em um player compatível (VLC, MX Player) ou navegador.` + footer()
                    }, { quoted: msg });
                }

                // 3) MODO PADRÃO: só link (leve)
                if (modo === "link") {
                    return sock.sendMessage(from, {
                        text: `${legenda}\n\n🔗 *Link:*\n${url}\n\n_Dica: adicione "arquivo" no fim p/ receber o vídeo (<= 100MB)._` + footer()
                    }, { quoted: msg });
                }

                // 4) MODO ARQUIVO: verifica tamanho e envia
                const size = await getSize(url);
                if (size > MAX_FILE_BYTES) {
                    return sock.sendMessage(from, {
                        text: `${legenda}\n\n⚠️ Vídeo com ~${fmtMB(size)} — acima do limite de 100MB do WhatsApp. Enviando só o link.\n\n🔗 *Link:*\n${url}` + footer()
                    }, { quoted: msg });
                }

                if (size > VIDEO_DIRECT_LIMIT) {
                    await sock.sendMessage(from, {
                        text: `📤 Vídeo grande (~${fmtMB(size)}). Enviando como documento — pode demorar um pouco...`
                    }, { quoted: msg });
                } else {
                    await sock.sendMessage(from, {
                        text: `📤 Enviando vídeo${size ? ` (~${fmtMB(size)})` : ""}...`
                    }, { quoted: msg });
                }

                const enviado = await tentarEnviarMidia(sock, from, url, legenda + footer(), msg, size);
                if (enviado) return;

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
