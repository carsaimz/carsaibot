/**
 * commands/ia.js - IA real (inteligência artificial) via Pollinations
 *
 * API pública e gratuita (sem chave): https://text.pollinations.ai
 * O comando envia a pergunta e devolve a resposta gerada por IA.
 *
 * Uso: !ia <pergunta>
 * Ex.: !ia Explique o que é o e-Mola
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const config = require('../configuration');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "ia",
    descricao: "Pergunta algo a uma IA real (grátis, sem chave)",
    categoria: "pesquisa",
    aliases: ["ai", "gpt", "chatia"],
    exemplo: "!ia Explica o que é o M-Pesa",
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;

        if (!commandArgs[0]) {
            return sock.sendMessage(from, {
                text: `🤖 *IA do ${config.botName}*\n\n*Uso:* !ia <pergunta>\n\n*Exemplos:*\n• !ia Explica o que é o m-Kesh\n• !ia Dá-me ideias de legenda para um post\n• !ia Traduz "bom dia" para inglês\n\n⚠️ As respostas são geradas por IA — verifique informações importantes.${footer()}`
            }, { quoted: msg });
        }

        const pergunta = commandArgs.join(' ').slice(0, 1000);

        try {
            const { data } = await axios.get(
                `https://text.pollinations.ai/${encodeURIComponent(pergunta)}`,
                {
                    params: { model: 'openai', seed: Math.floor(Math.random() * 1000000) },
                    timeout: 90000,
                    transformResponse: [(d) => d],
                    headers: { 'User-Agent': 'Mozilla/5.0 (CarsaiBot)' },
                }
            );

            const resposta = String(data || '').trim().slice(0, 3500) || 'A IA não devolveu resposta. Tente reformular.';
            await sock.sendMessage(from, {
                text: `🤖 *IA CarsaiBot*\n\n❓ *Pergunta:* ${pergunta}\n\n💬 *Resposta:*\n${resposta}${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, {
                text: `❌ A IA não respondeu agora (${e.message}). Aguarde alguns segundos e tente novamente.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
