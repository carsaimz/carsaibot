/**
 * commands/ia.js - IA do CarsaiBot (multi-provedor, com fallback grátis)
 *
 * Usa lib/ai.js: suporta provedores gratuitos (Pollinations, sem chave)
 * e APIs próprias (Gemini, GPT/OpenAI, OpenRouter, FreeLLMAPI, Z.ai...).
 * Configuração no chat: !config ia (só donos).
 *
 * Uso: !ia <pergunta>
 * Ex.: !ia Explique o que é o e-Mola
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const config = require('../configuration');
const ai = require('../lib/ai');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "ia",
    descricao: "Pergunta algo à IA do bot (multi-provedor + fallback grátis)",
    categoria: "pesquisa",
    aliases: ["ai", "gpt", "chatia", "gemini"],
    exemplo: "!ia Explica o que é o M-Pesa",
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;

        if (!commandArgs[0]) {
            const st = ai.statusTexto();
            let texto = `🤖 *IA do ${config.botName}*\n\n*Uso:* !ia <pergunta>\n\n*Exemplos:*\n• !ia Explica o que é o m-Kesh\n• !ia Dá-me ideias de legenda para um post\n• !ia Traduz "bom dia" para inglês\n\n`;
            texto += `⚙️ *Provedor atual:* ${st.nome}\n`;
            texto += `🧠 *Modelo:* ${st.modelo || '(padrão do provedor)'}\n`;
            if (st.precisaChave) texto += `⚠️ Falta a chave de API — o dono pode definir com *!config ia chave SUA_CHAVE*\n`;
            texto += `\n💡 O dono pode mudar de provedor com *!config ia provedor pollinations|gemini|openai|openrouter|freellmapi|zai*${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        const pergunta = commandArgs.join(' ').slice(0, 2000);

        try {
            const r = await ai.ask(pergunta);
            let texto = `🤖 *IA ${config.botName}*\n\n❓ *Pergunta:* ${pergunta}\n\n💬 *Resposta:*\n${r.texto}\n\n`;
            texto += `_provedor: ${r.provedor}${r.usadoFallback ? ' (fallback grátis — o principal falhou)' : ''}_`;
            if (r.usadoFallback && r.erroOriginal) {
                texto += `\n\n⚠️ _O provedor configurado falhou: ${String(r.erroOriginal).slice(0, 150)}_`;
            }
            texto += `\n\n⚠️ Verifique informações importantes — IA pode errar.${footer()}`;
            await sock.sendMessage(from, { text: texto.slice(0, 6000) }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, {
                text: `❌ A IA não respondeu agora.\n\n${e.message.slice(0, 800)}\n\n💡 O dono pode resolver com:\n• *!config ia provedor pollinations* (grátis, sem chave)\n• *!config ia chave SUA_CHAVE* (Gemini/OpenAI/etc)\n• *!config ia testar* para verificar${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
