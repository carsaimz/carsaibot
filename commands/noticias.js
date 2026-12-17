/**
 * commands/noticias.js - Últimas notícias via NewsAPI
 *
 * Uso: !noticias [categoria]  (ex: !noticias tech)
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const config = require('../configuration');
const { footer } = require('../lib/utils');

const categorias = ['geral', 'tech', 'esportes', 'negocios', 'saude', 'ciencia', 'entretenimento'];
const mapa = {
    tech: 'technology', tecnologia: 'technology',
    esportes: 'sports', negocio: 'business', negocios: 'business',
    saude: 'health', ciencia: 'science', entretenimento: 'entertainment'
};

module.exports = {
    nome: "noticias",
    descricao: "Últimas notícias do mundo",
    categoria: "pesquisa",
    aliases: ["news", "jornal"],
    exemplo: "!noticias [tech/esportes/negocios]",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const categoria = (args[0] || 'geral').toLowerCase();
        const catApi = mapa[categoria] || (categorias.includes(categoria) && categoria) || 'general';

        await sock.sendMessage(from, { text: "📰 Buscando notícias... aguarde!" }, { quoted: msg });

        try {
            const resp = await axios.get(
                `https://newsapi.org/v2/top-headlines?category=${catApi}&language=pt&pageSize=6&apiKey=${config.newsApiKey}`,
                { timeout: 20000 }
            );
            const artigos = (resp.data.articles || []).filter(a => a.title);

            if (!artigos.length) {
                return sock.sendMessage(from, { text: `❌ Nenhuma notícia encontrada agora. Tente mais tarde.${footer()}` }, { quoted: msg });
            }

            let texto = `📰 *NOTÍCIAS (${categoria.toUpperCase()})*\n\n`;
            artigos.forEach((a, i) => {
                texto += `${i + 1}. *${a.title.replace(/\s+-\s+[^-]+$/, '')}*\n`;
                if (a.description) texto += `   ${a.description.substring(0, 100)}...\n`;
                texto += `   🌐 ${a.url}\n\n`;
            });
            texto += `📅 Atualizado: ${new Date().toLocaleString('pt-BR')}${footer()}`;

            await sock.sendMessage(from, { text: texto.substring(0, 4000) }, { quoted: msg });
        } catch (error) {
            console.error('[NOTICIAS] Erro:', error.message);
            const msgErro = error.response?.status === 401
                ? '❌ Chave NewsAPI inválida ou expirada. Configure NEWSAPI_KEY.'
                : `❌ Erro ao buscar notícias: ${error.message}`;
            await sock.sendMessage(from, { text: `${msgErro}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
