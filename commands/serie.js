/**
 * commands/serie.js — !serie: TMDB + Comando Play (temporadas e episódios)
 *
 * 1) Busca a série no TMDB e envia as informações completas (com poster);
 * 2) Procura a MESMA série no Comando Play (comandoplay.tv) — casa por título
 *    normalizado (e IMDb de reserva);
 * 3) Extrai do código-fonte o mapa `var streaming` (s<temp>_<ep> -> URL do
 *    player https://watch.brstream.cc/watch?v=...) e o `var download`;
 * 4) Envia BOTÕES com as temporadas: !serie <slug> temp <n>
 * 5) Ao tocar o botão, lista os episódios da temporada com o link direto de
 *    assistir de cada um (resolvendo embedplay.icu -> watch.brstream.cc) e o
 *    link de download quando existir.
 *
 * Sessão curta em memória: depois do primeiro !serie, pode usar !serie temp 2.
 * Aliases: !series !tv !tvshow
 * 🔧 CarsaiDev - CarsaiBot
 */

const config = require('../configuration');
const axios = require('axios');
const { sendButtons, sendImageButtons } = require('../lib/buttons');
const cp = require('../lib/comandoplay');

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TTL_SESSAO = 20 * 60 * 1000;
const EP_POR_MENSAGEM = 40;

/* Sessão por chat: última série aberta (para `!serie temp N` sem slug) */
const sessao = new Map(); // fromJid -> { slug, titulo, t }

function guardarSessao(jid, slug, titulo) {
    sessao.set(jid, { slug, titulo, t: Date.now() });
}

function lerSessao(jid) {
    const s = sessao.get(jid);
    if (s && Date.now() - s.t < TTL_SESSAO) return s;
    sessao.delete(jid);
    return null;
}

module.exports = {
    nome: "serie",
    aliases: ["series", "tv", "tvshow"],
    descricao: "Info de séries (TMDB) + temporadas e episódios do Comando Play",
    categoria: "pesquisa",
    exemplo: "!serie Breaking Bad",
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;
        const responder = (t) => sock.sendMessage(fromJid, { text: t }, { quoted: msg });
        const args = (commandArgs || []).slice();

        /* ─────────── Subcomando: !serie <slug> temp <n>  (ou  !serie temp <n>) ─────────── */
        let slugAlvo = null;
        let tempAlvo = null;

        const iTemp = args.findIndex(a => /^(temp(orada)?)$/i.test(a));
        if (iTemp !== -1 && args[iTemp + 1] && !isNaN(parseInt(args[iTemp + 1], 10))) {
            tempAlvo = String(parseInt(args[iTemp + 1], 10));
            // resto antes de "temp" é o slug (opcional) — sem acentos, para bater com o slug do site
            const antes = args.slice(0, iTemp).join(' ')
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
            if (antes) slugAlvo = antes;
            if (!slugAlvo) {
                const s = lerSessao(fromJid);
                if (!s) {
                    return responder("❓ Diga de que série: `!serie <nome> temp <n>` — ou abra uma série primeiro com `!serie <nome>`.");
                }
                slugAlvo = s.slug;
            }
            return enviarTemporada(sock, msg, fromJid, slugAlvo, tempAlvo, responder);
        }

        if (!args[0]) {
            const s = lerSessao(fromJid);
            if (s) {
                return responder(`📺 Série aberta: *${s.titulo}*\n` +
                    `• Episódios de uma temporada: \`!serie temp <n>\`\n` +
                    `• De novo com detalhes: \`!serie ${s.titulo}\``);
            }
            return responder(
                "📺 *Como usar:*\n!serie <nome da série>\n\nExemplos:\n" +
                "• !serie Game of Thrones\n• !serie The Boys\n• !serie Wandinha\n\n" +
                "Depois toque no botão da TEMPORADA para receber a lista de episódios com os links para assistir."
            );
        }

        const query = args.join(' ').trim();
        const apiKey = config.tmdbApiKey;

        if (!apiKey) {
            return responder("❌ API Key do TMDB não configurada. Adicione a chave no configuration.js (tmdbApiKey).");
        }

        try {
            /* ─────────── 1) TMDB ─────────── */
            const search = await axios.get(
                `https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&language=pt-BR&query=${encodeURIComponent(query)}`,
                { timeout: 15000 }
            );
            const resultados = (search.data.results || []).sort((a, b) => b.popularity - a.popularity);
            if (!resultados.length) return responder(`❌ Nenhuma série encontrada para "${query}".`);

            const serie = resultados[0];
            const details = (await axios.get(
                `https://api.themoviedb.org/3/tv/${serie.id}?api_key=${apiKey}&language=pt-BR&append_to_response=credits,content_ratings,external_ids`,
                { timeout: 15000 }
            )).data;

            /* ─────────── 2) Comando Play ─────────── */
            let cpSerie = null;
            let melhor = null;
            try {
                const resultadosCP = await cp.buscar(details.name || query, 8);
                melhor = cp.melhorResultado(resultadosCP, details.name || query,
                    (details.first_air_date || '').slice(0, 4), details.external_ids?.imdb_id || '');
                if (melhor) cpSerie = await cp.detalhesSerie(melhor.url);
            } catch (e) {
                console.error('[serie] Comando Play indisponível:', e.message);
            }

            /* ─────────── 3) Mensagem TMDB ─────────── */
            let mensagem = `📺 *${details.name}*`;
            if (details.original_name !== details.name) mensagem += `\n*Título Original:* ${details.original_name}`;
            if (details.first_air_date) {
                const ano = new Date(details.first_air_date).getFullYear();
                mensagem += `\n📅 *Estreia:* ${ano}`;
                if (details.status === 'Ended' && details.last_air_date) {
                    mensagem += ` - ${new Date(details.last_air_date).getFullYear()}`;
                } else if (details.status === 'Returning Series') {
                    mensagem += ' - Atual';
                }
            }
            mensagem += '\n\n';
            if (details.overview) {
                mensagem += `📝 *Sinopse:* ${details.overview.length > 350 ? details.overview.slice(0, 350) + '...' : details.overview}\n\n`;
            }
            if (details.vote_average) {
                const est = Math.round(details.vote_average / 2);
                mensagem += `⭐ *Avaliação:* ${details.vote_average.toFixed(1)}/10`;
                if (details.vote_count) mensagem += ` (${formatarNumero(details.vote_count)} votos)`;
                mensagem += `\n${'★'.repeat(est)}${'☆'.repeat(5 - est)}\n`;
            }
            if (details.genres?.length) mensagem += `🎭 *Gêneros:* ${details.genres.map(g => g.name).join(', ')}\n`;
            mensagem += `📊 *Status:* ${traduzirStatus(details.status)}\n`;
            if (details.number_of_seasons) {
                mensagem += `📚 *Temporadas:* ${details.number_of_seasons}`;
                if (details.number_of_episodes) mensagem += ` (${details.number_of_episodes} episódios)`;
                mensagem += '\n';
            }
            if (details.episode_run_time?.length) mensagem += `⏱️ *Duração/ep:* ${details.episode_run_time[0]}min\n`;
            if (details.networks?.length) mensagem += `📡 *Canal:* ${details.networks.map(n => n.name).join(', ')}\n`;
            if (details.created_by?.length) mensagem += `✍️ *Criado por:* ${details.created_by.map(c => c.name).join(', ')}\n`;
            if (details.credits?.cast?.length) {
                const elenco = details.credits.cast.slice(0, 4).map(a => a.name).join(', ');
                mensagem += `👥 *Elenco:* ${elenco}${details.credits.cast.length > 4 ? '...' : ''}\n`;
            }

            /* ─────────── 4) Bloco Comando Play + botões de temporada ─────────── */
            if (cpSerie && melhor) {
                guardarSessao(fromJid, melhor.slug, cpTitulo(details, melhor));
                const temps = Object.keys(cpSerie.temporadas).map(Number).sort((a, b) => a - b);
                mensagem += `\n🍿 *ASSISTIR — Comando Play* (${cpSerie.totalEpisodios} episódios):\n`;
                mensagem += temps.map(t => `  • T${t}: ${cpSerie.temporadas[t].length} eps`).join('\n') + '\n';

                const botoesTemp = temps.slice(0, 10).map(t => ({
                    id: `cmd:serie ${melhor.slug} temp ${t}`,
                    label: corte(`T${t} · ${cpSerie.temporadas[t].length} eps`, 24),
                }));

                mensagem += `\n🔗 Página: https://comandoplay.tv/${melhor.slug}/`;
                mensagem += `\n🔗 *Mais info:* https://www.themoviedb.org/tv/${serie.id}`;

                const posterUrl = details.poster_path ? `${TMDB_IMG}${details.poster_path}` : null;
                if (botoesTemp.length) {
                    if (posterUrl) {
                        await sendImageButtons(sock, fromJid, { url: posterUrl }, mensagem, botoesTemp,
                            'Escolha a temporada para ver os episódios', { quoted: msg });
                    } else {
                        await sendButtons(sock, fromJid, mensagem, botoesTemp,
                            'Escolha a temporada para ver os episódios', { quoted: msg });
                    }
                } else if (posterUrl) {
                    await sock.sendMessage(fromJid, { image: { url: posterUrl }, caption: mensagem }, { quoted: msg });
                } else {
                    await responder(mensagem);
                }
                return;
            }

            /* Comando Play indisponível / série não encontrada lá */
            mensagem += `\n🍿 Não achei esta série no Comando Play agora.`;
            mensagem += `\n🔗 *Mais info:* https://www.themoviedb.org/tv/${serie.id}`;
            const posterUrl = details.poster_path ? `${TMDB_IMG}${details.poster_path}` : null;
            if (posterUrl) {
                await sock.sendMessage(fromJid, { image: { url: posterUrl }, caption: mensagem }, { quoted: msg });
            } else {
                await responder(mensagem);
            }
        } catch (error) {
            console.error("Erro no comando série:", error.message);
            await responder("❌ Erro ao buscar a série. Tente novamente.");
        }
    }
};

/* ─────────── Lista de episódios de uma temporada ─────────── */
async function enviarTemporada(sock, msg, fromJid, slug, temp, responder) {
    await responder(`⏳ A carregar episódios de ${slug.replace(/-/g, ' ')} — T${temp}...`);

    let resultado;
    try {
        resultado = await cp.episodiosResolvidos(`https://comandoplay.tv/${slug}/`, temp, { max: EP_POR_MENSAGEM });
    } catch (e) {
        return responder(`❌ Não consegui abrir a série no Comando Play: ${e.message}`);
    }
    if (!resultado || !resultado.episodios.length) {
        return responder(`❌ Não encontrei a temporada ${temp} de "${slug.replace(/-/g, ' ')}" no Comando Play.`);
    }

    guardarSessao(fromJid, slug, slug.replace(/-/g, ' '));

    let mensagem = `📺 *${slug.replace(/-/g, ' ')}* — Temporada ${temp}\n`;
    mensagem += `${resultado.episodios.length} episódio(s):\n\n`;
    for (const ep of resultado.episodios) {
        mensagem += `▶️ *E${ep.ep}* ${ep.url}\n`;
        if (ep.urlDownload) mensagem += `   ⬇️ ${ep.urlDownload}\n`;
    }
    if (resultado.episodios.length >= EP_POR_MENSAGEM) {
        mensagem += `\n⚠️ Lista limitada a ${EP_POR_MENSAGEM} episódios.\n`;
    }
    mensagem += `\n🔗 https://comandoplay.tv/${slug}/\n\n💡 Outra temporada: \`!serie temp <n>\``;

    // Botões das outras temporadas (se soubermos quais existem)
    let botoesOutras = [];
    try {
        const serie = await cp.detalhesSerie(`https://comandoplay.tv/${slug}/`);
        if (serie) {
            botoesOutras = Object.keys(serie.temporadas)
                .map(Number)
                .filter(t => t !== Number(temp))
                .sort((a, b) => a - b)
                .slice(0, 6)
                .map(t => ({ id: `cmd:serie ${slug} temp ${t}`, label: `Temporada ${t}` }));
        }
    } catch { /* botões são bónus */ }

    if (botoesOutras.length) {
        await sendButtons(sock, fromJid, mensagem, botoesOutras, 'Outra temporada?', { quoted: msg });
    } else {
        await responder(mensagem);
    }
}

/* ─────────── Auxiliares ─────────── */
function cpTitulo(details, melhor) {
    return `${details.name || melhor.titulo}`;
}

function corte(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
}

function formatarNumero(num) {
    if (!num) return "0";
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace('.', ',') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace('.', ',') + 'K';
    return num.toString();
}

function traduzirStatus(status) {
    const mapa = {
        'Returning Series': 'Em andamento',
        'Ended': 'Concluída',
        'Canceled': 'Cancelada',
        'In Production': 'Em produção',
        'Pilot': 'Piloto',
    };
    return mapa[status] || status;
}
