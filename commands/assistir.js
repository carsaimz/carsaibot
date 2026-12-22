const axios = require('axios');

module.exports = {
    nome: "assistir",
    aliases: ["gratis", "classicos"],
    descricao: "Filmes em domínio público ou licença aberta (Internet Archive)",
    categoria: "pesquisa",
    exemplo: "!assistir Nosferatu",
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;
        const responder = text => sock.sendMessage(fromJid, { text }, { quoted: msg });
        // Remove caracteres que quebram a sintaxe de busca
        const query = commandArgs.join(' ').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();

        if (!query) return responder("🎞️ *Como usar:*\n!assistir <título original>\n\nEx.: !assistir Nosferatu");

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
            console.error("Erro no comando assistir:", error.message);
            await responder("❌ Erro na busca. Tente novamente.");
        }
    }
};
