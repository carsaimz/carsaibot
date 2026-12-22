/**
 * commands/filme.js — !filme: TMDB + Comando Play (assistir/baixar)
 *
 * 1) Busca o filme no TMDB e envia as informações completas (com poster);
 * 2) Procura o MESMO filme no Comando Play (comandoplay.tv) — casa o resultado
 *    por título normalizado (e IMDb de reserva);
 * 3) Abre a página de detalhes, extrai os servidores de assistir no código-fonte
 *    (https://watch.brstream.cc/watch?v=...) e resolve os embeds
 *    (embedplay.icu contém os players reais dentro dos botões);
 * 4) Envia os LINKS diretos para assistir no navegador + link de download.
 *
 * Aliases: !movie !filmes !cinema
 * 🔧 CarsaiDev - CarsaiBot
 */

const config = require('../configuration');
const axios = require('axios');
const { sendButtons, sendImageButtons } = require('../lib/buttons');
const cp = require('../lib/comandoplay');

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

module.exports = {
    nome: "filme",
    aliases: ["movie", "filmes", "cinema"],
    descricao: "Info de filmes (TMDB) + links para assistir no Comando Play",
    categoria: "pesquisa",
    exemplo: "!filme Titanic",
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;
        const responder = (t) => sock.sendMessage(fromJid, { text: t }, { quoted: msg });

        if (!commandArgs[0]) {
            return responder(
                "🎬 *Como usar:*\n!filme <nome do filme>\n\nExemplos:\n" +
                "• !filme O Poderoso Chefão\n• !filme Cidade de Deus\n• !filme Interestelar\n\n" +
                "Devolve as infos do TMDB e os links para ASSISTIR no Comando Play."
            );
        }

        const query = commandArgs.join(' ').trim();
        const apiKey = config.tmdbApiKey;

        if (!apiKey) {
            return responder("❌ API Key do TMDB não configurada. Adicione a chave no configuration.js (tmdbApiKey).");
        }

        try {
            /* ─────────── 1) TMDB ─────────── */
            const search = await axios.get(
                `https://api.themoviedb.org/3/search/movie?api_key=${apiKey}&language=pt-BR&query=${encodeURIComponent(query)}`,
                { timeout: 15000 }
            );
            const resultados = (search.data.results || []).sort((a, b) => b.popularity - a.popularity);
            if (!resultados.length) {
                return responder(`❌ Nenhum filme encontrado para "${query}".\n💡 Tente o título original em inglês.`);
            }
            const movie = resultados[0];

            const details = (await axios.get(
                `https://api.themoviedb.org/3/movie/${movie.id}?api_key=${apiKey}&language=pt-BR&append_to_response=credits,release_dates,external_ids`,
                { timeout: 15000 }
            )).data;

            /* ─────────── 2) Comando Play (em paralelo não bloqueia a resposta) ─────────── */
            let cpResultado = null; // { disponivel, servidores, downloads }
            try {
                const resultadosCP = await cp.buscar(details.title || query, 8);
                const melhor = cp.melhorResultado(resultadosCP, details.title || query,
                    (details.release_date || '').slice(0, 4), details.external_ids?.imdb_id || '');
                if (melhor) {
                    const filme = await cp.detalhesFilme(melhor.url);
                    cpResultado = { melhor, ...filme };
                }
            } catch (e) {
                console.error('[filme] Comando Play indisponível:', e.message);
            }

            /* ─────────── 3) Mensagem TMDB (igual antes) ─────────── */
            let mensagem = `🎬 *${details.title}*`;
            if (details.original_title !== details.title) mensagem += `\n*Título Original:* ${details.original_title}`;
            if (details.release_date) mensagem += `\n📅 *Ano:* ${new Date(details.release_date).getFullYear()}`;
            if (details.runtime) {
                const h = Math.floor(details.runtime / 60);
                const m = details.runtime % 60;
                mensagem += ` • ⏱️ *Duração:* ${h}h ${m}min`;
            }
            if (details.release_dates?.results) {
                const br = details.release_dates.results.find(r => r.iso_3166_1 === 'BR');
                if (br?.release_dates[0]?.certification) mensagem += ` • 📊 *Class:* ${br.release_dates[0].certification}`;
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
            if (details.credits?.crew) {
                const dir = details.credits.crew.find(p => p.job === 'Director');
                if (dir) mensagem += `🎥 *Diretor:* ${dir.name}\n`;
            }
            if (details.credits?.cast?.length) {
                const elenco = details.credits.cast.slice(0, 4).map(a => a.name).join(', ');
                mensagem += `👥 *Elenco:* ${elenco}${details.credits.cast.length > 4 ? '...' : ''}\n`;
            }
            if (details.production_companies?.length) mensagem += `🏢 *Produção:* ${details.production_companies[0].name}\n`;
            if (details.budget > 0) mensagem += `💰 *Orçamento:* $${formatarDinheiro(details.budget)}\n`;
            if (details.revenue > 0) mensagem += `📈 *Receita:* $${formatarDinheiro(details.revenue)}\n`;
            if (details.tagline) mensagem += `\n💬 *"${details.tagline}"*\n`;

            /* ─────────── 4) Bloco Comando Play ─────────── */
            if (cpResultado && cpResultado.servidores.length) {
                mensagem += `\n🍿 *ASSISTIR — Comando Play* (clicável):\n`;
                cpResultado.servidores.forEach((s, i) => {
                    const melhor = s.resolvido && /watch\.brstream\.cc/i.test(s.resolvido.url) ? s.resolvido : (s.resolvido || s);
                    mensagem += `▶️ ${cpResultado.servidores.length > 1 ? `${i + 1}) ` : ''}${melhor.url}\n`;
                });
                const dl = cpResultado.downloads && cpResultado.downloads[0];
                if (dl) mensagem += `⬇️ *Download:* ${dl.url}\n`;
                mensagem += `🔗 Página: https://comandoplay.tv/${cpResultado.melhor.slug}/\n`;
            } else if (cpResultado) {
                mensagem += `\n🍿 *${cpResultado.melhor.titulo}* está no Comando Play, mas sem servidor aberto agora.\n🔗 https://comandoplay.tv/${cpResultado.melhor.slug}/\n`;
            } else {
                mensagem += `\n🍿 Não achei este filme no Comando Play agora. Tente: !assistir ${details.original_title || query}\n`;
            }
            mensagem += `\n🔗 *Mais info:* https://www.themoviedb.org/movie/${movie.id}`;

            /* ─────────── 5) Envio (poster + botões de escolha se ambíguo) ─────────── */
            const posterUrl = details.poster_path ? `${TMDB_IMG}${details.poster_path}` : null;
            const outros = (await safe(() => cp.buscar(query, 5))) || [];
            const alternativas = outros
                .filter(r => r.slug !== (cpResultado && cpResultado.melhor.slug))
                .slice(0, 4);

            if (!alternativas.length) {
                if (posterUrl) {
                    await sock.sendMessage(fromJid, { image: { url: posterUrl }, caption: mensagem }, { quoted: msg });
                } else {
                    await responder(mensagem);
                }
                return;
            }

            const botoes = alternativas.map(r => ({
                id: `cmd:assistir ${r.slug}`,
                label: corte(r.titulo, 22),
            }));

            if (posterUrl) {
                await sendImageButtons(sock, fromJid, { url: posterUrl }, mensagem, botoes,
                    'Outro filme? Toque num botão', { quoted: msg });
            } else {
                await sendButtons(sock, fromJid, mensagem, botoes, 'Outro filme? Toque num botão', { quoted: msg });
            }
        } catch (error) {
            console.error("Erro no comando filme:", error.message);
            await responder("❌ Erro ao buscar o filme. Tente novamente.");
        }
    }
};

async function safe(fn) {
    try { return await fn(); } catch { return null; }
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

function formatarDinheiro(valor) {
    if (valor >= 1000000000) return (valor / 1000000000).toFixed(1) + 'B';
    if (valor >= 1000000) return (valor / 1000000).toFixed(1) + 'M';
    if (valor >= 1000) return (valor / 1000).toFixed(1) + 'K';
    return valor.toString();
}
