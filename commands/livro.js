/**
 * commands/livro.js - Busca de livros (API pública: Open Library)
 *
 * Uso:
 *   !livro saramago             — busca livros por termo/autor
 *   !livro Ensaio sobre a Cegueira
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer, caixaMulti } = require('../lib/utils');

module.exports = {
    nome: "livro",
    descricao: "Busca livros na Open Library (título, autor, tema)",
    categoria: "informacao",
    aliases: ["books", "buscalivro", "livros", "biblioteca"],
    exemplo: "!livro José Saramago",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const q = args.join(' ').trim();

        if (!q) {
            return sock.sendMessage(from, {
                text: `📚 *Busca de livros*\n\n*Uso:* !livro <título, autor ou tema>\n*Exemplos:*\n• !livro José Saramago\n• !livro poesia moçambicana\n\n🌐 Fonte: Open Library (openlibrary.org)${footer()}`
            }, { quoted: msg });
        }

        try {
            const resp = await axios.get('https://openlibrary.org/search.json', {
                params: { q, limit: 6, fields: 'title,author_name,first_publish_year,publisher,language,key' },
                timeout: 20000,
            });
            const docs = resp.data?.docs || [];
            if (!docs.length) {
                return sock.sendMessage(from, { text: `❌ Nenhum livro encontrado para "${q}".${footer()}` }, { quoted: msg });
            }

            const linhas = docs.map((d, i) => {
                const autores = (d.author_name || []).slice(0, 2).join(', ') || 'Autor desconhecido';
                const ano = d.first_publish_year ? ` • ${d.first_publish_year}` : '';
                return `*${i + 1}.* 📖 *${d.title}*\n   ✍️ ${autores}${ano}`;
            }).join('\n\n');

            const texto = `${caixaMulti(['📚 *RESULTADOS PARA*', q.substring(0, 30)])}\n\n${linhas}\n\n🔍 ${resp.data.numFound} resultado(s)${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao buscar livros: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - CarsaiDev */
