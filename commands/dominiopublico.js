/**
 * commands/dominiopublico.js — Filmes em domínio público / licença aberta (Internet Archive)
 *
 * Comando preservado do dono (antes era o !assistir): busca filmes LEGAIS de
 * baixar/ver no Internet Archive (domínio público ou Creative Commons).
 * Aliases: !gratis !classicos
 * 🔧 CarsaiDev - CarsaiBot
 */

const axios = require('axios');

module.exports = {
    nome: "dominiopublico",
    aliases: ["gratis", "classicos"],
    descricao: "Filmes em domínio público ou licença aberta (Internet Archive)",
    categoria: "pesquisa",
    exemplo: "!dominiopublico Nosferatu",
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;
        const responder = text => sock.sendMessage(fromJid, { text }, { quoted: msg });
        // Remove caracteres que quebram a sintaxe de busca
        const query = commandArgs.join(' ').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();

        if (!query) return responder("🎞️ *Como usar:*\n!dominiopublico <título original>\n\nEx.: !dominiopublico Nosferatu\n\n(busca filmes LEGAIS com domínio público ou licença aberta no Internet Archive)");

        try {
            const { data } = await axios.get('https://archive.org/advancedsearch.php', {
                params: {
                    q: `title:(${query.toLowerCase()}) AND mediatype:movies AND collection:feature_films`,
                    'fl[]': ['identifier', 'title', 'year', 'licenseurl'],
                    'sort[]': 'downloads desc',
                    rows: 50,
                    output: 'json'
                },
                timeout: 15000
            });

            // Só itens marcados como domínio público ou Creative Commons
            const filmes = (data.response?.docs || [])
                .filter(f => /creativecommons\.org\/(publicdomain|licenses)\//i.test(f.licenseurl || ''))
                .slice(0, 5);

            if (!filmes.length) return responder(`❌ Nada com licença aberta para "${query}".\n💡 Tente o título original.`);

            const lista = filmes.map(f =>
                `🎬 *${f.title}*${f.year ? ` (${f.year})` : ''}\n▶️ https://archive.org/details/${f.identifier}\n📄 Licença: ${f.licenseurl}`
            ).join('\n\n');

            await responder(lista);
        } catch (error) {
            console.error("Erro no comando dominiopublico:", error.message);
            await responder("❌ Erro na busca. Tente novamente.");
        }
    }
};
