/**
 * commands/assistir.js — !assistir: procura e devolve os LINKS para assistir AGORA
 *
 * Fluxo (Comando Play — comandoplay.tv):
 *   1. `!assistir <título>`  -> procura no Comando Play e abre o melhor resultado
 *   2. `!assistir <slug>`    -> abre direto (ex.: `!assistir the-boys`), usado pelos
 *      botões de escolha de outros comandos ( filme / serie )
 *   3. Filme: extrai os servidores do código-fonte (watch.brstream.cc/watch?v=...)
 *      e resolve os embeds (embedplay.icu tem os players reais nos botões)
 *   4. Série: envia BOTÕES por temporada -> a lista de episódios com os links
 *      sai pelo comando !serie (id `cmd:serie <slug> temp <n>`)
 *
 * Enquanto isso, a busca antiga de filmes em domínio público (Internet Archive)
 * continua disponível em !dominiopublico (aliases !gratis !classicos).
 * Aliases: !ver !comandoplay !cp
 * 🔧 CarsaiDev - CarsaiBot
 */

const { sendButtons } = require('../lib/buttons');
const cp = require('../lib/comandoplay');

module.exports = {
    nome: "assistir",
    aliases: ["ver", "comandoplay", "cp"],
    descricao: "Procura um filme/série no Comando Play e devolve os links para assistir",
    categoria: "pesquisa",
    exemplo: "!assistir Oppenheimer",
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;
        const responder = (t) => sock.sendMessage(fromJid, { text: t }, { quoted: msg });
        const args = (commandArgs || []).join(' ').trim();

        if (!args) {
            return responder(
                "▶️ *Como usar:*\n!assistir <título>\n\nExemplos:\n" +
                "• !assistir Oppenheimer\n• !assistir The Boys\n\n" +
                "Procura no Comando Play e devolve o link direto para assistir no navegador.\n" +
                "Séries: toque no botão da temporada para receber episódio a episódio."
            );
        }

        // Escolha por botão de outro comando: vem um slug limpo (ex.: "the-boys")
        const pareceSlug = /^[a-z0-9]+(-[a-z0-9]+)+$/.test(args);

        try {
            await responder('🔍 Procurando no Comando Play...');

            let alvo = null;
            if (pareceSlug) {
                alvo = { slug: args, titulo: args.replace(/-/g, ' '), url: `${cp.BASE}/${args}/` };
                // Confirma que a página existe
                try { await cp.pagina(alvo.url); } catch { alvo = null; }
            }
            if (!alvo) {
                const resultados = await cp.buscar(args, 8);
                if (!resultados.length) {
                    return responder(`❌ Não encontrei "${args}" no Comando Play.\n💡 Tente o título em português ou o original em inglês.`);
                }
                const melhor = cp.melhorResultado(resultados, args, '', '');
                if (!melhor) return responder(`❌ Não encontrei "${args}" no Comando Play.`);
                alvo = melhor;
            }

            // Página de detalhe para saber o tipo
            const html = await cp.pagina(alvo.url);
            const mapaSerie = cp.extrairMapas(html);

            if (mapaSerie) {
                /* ─────────── SÉRIE: botões por temporada ─────────── */
                const temps = Object.keys(mapaSerie.streaming)
                    .map(k => parseInt(k.match(/^s(\d+)_/)[1], 10))
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .sort((a, b) => a - b);
                const totalEps = Object.values(mapaSerie.streaming).length;

                let texto = `📺 *${alvo.titulo}* — no Comando Play\n`;
                texto += `${temps.length} temporada(s), ${totalEps} episódio(s) no total.\n\n`;
                texto += temps.map(t => `  • Temporada ${t}`).join('\n');
                texto += `\n\n🔗 https://comandoplay.tv/${alvo.slug}/`;

                const botoes = temps.slice(0, 6).map(t => ({
                    id: `cmd:serie ${alvo.slug} temp ${t}`,
                    label: `Temporada ${t}`,
                }));

                // Se a busca veio por título, oferece outros resultados por botão
                if (!pareceSlug) {
                    const outros = await cp.buscar(args, 8).catch(() => []);
                    for (const r of outros) {
                        if (botoes.length >= 9) break;
                        if (r.slug === alvo.slug) continue;
                        botoes.push({ id: `cmd:assistir ${r.slug}`, label: `Não é? ${corte(r.titulo, 16)}` });
                    }
                }
                return sendButtons(sock, fromJid, texto, botoes, 'Toque na temporada para ver os episódios', { quoted: msg });
            }

            /* ─────────── FILME: servidores diretos ─────────── */
            const filme = await cp.detalhesFilme(alvo.url);
            if (!filme.servidores.length) {
                return responder(`❌ *${alvo.titulo}* está no Comando Play, mas não tem servidor de visualização aberto agora.\n🔗 https://comandoplay.tv/${alvo.slug}/`);
            }

            let texto = `🎬 *${alvo.titulo}* — ASSISTIR\n\n`;
            filme.servidores.forEach((s, i) => {
                const melhor = s.resolvido && /watch\.brstream\.cc/i.test(s.resolvido.url) ? s.resolvido : (s.resolvido || s);
                texto += `▶️ ${filme.servidores.length > 1 ? `Servidor ${i + 1}: ` : ''}${melhor.url}\n`;
            });
            texto += `\n🔗 Página: https://comandoplay.tv/${alvo.slug}/`;

            // Alternativas para escolher por botão (se a busca veio por título)
            let botoes = [];
            if (!pareceSlug) {
                const outros = (await cp.buscar(args, 5).catch(() => [])) || [];
                botoes = outros
                    .filter(r => r.slug !== alvo.slug)
                    .slice(0, 5)
                    .map(r => ({ id: `cmd:assistir ${r.slug}`, label: corte(r.titulo, 22) }));
            }

            if (botoes.length) {
                return sendButtons(sock, fromJid, texto, botoes, 'Não é este? Toque em outro', { quoted: msg });
            }
            return responder(texto);
        } catch (e) {
            console.error('[assistir] erro:', e.message);
            return responder('❌ O Comando Play não respondeu agora (possível bloqueio do site). Tente daqui a pouco.');
        }
    }
};

function corte(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
}
