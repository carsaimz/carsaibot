/**
 * commands/clima.js - Consulta o clima usando OpenWeatherMap
 *
 * Uso: !clima <cidade>   ex: !clima Maputo
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const config = require('../configuration');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "clima",
    descricao: "Consulta o clima de uma cidade",
    categoria: "pesquisa",
    aliases: ["tempo", "weather"],
    exemplo: "!clima <cidade>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args.length) {
            return sock.sendMessage(from, {
                text: `🌦️ *Consulta de Clima*\n\n*Uso:* ${'!'}clima <cidade>\n\n*Exemplos:*\n├ !clima Maputo\n├ !clima Beira\n└ !clima Nampula${footer()}`
            }, { quoted: msg });
        }

        const cidade = args.join(' ');
        await sock.sendMessage(from, { text: `🌦️ Consultando clima de *${cidade}*...` }, { quoted: msg });

        try {
            const resp = await axios.get(
                `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cidade)}&appid=${config.openWeatherKey}&units=metric&lang=pt_br`,
                { timeout: 20000 }
            );
            const d = resp.data;

            const texto = `🌡️ *Clima em ${d.name}, ${d.sys?.country || ''}*

☁️ *Condição:* ${d.weather?.[0]?.description || '-'}
🌡️ *Temperatura:* ${Math.round(d.main?.temp)}°C (sensação ${Math.round(d.main?.feels_like)}°C)
📉 *Mínima/Máxima:* ${Math.round(d.main?.temp_min)}°C / ${Math.round(d.main?.temp_max)}°C
💧 *Umidade:* ${d.main?.humidity}%
💨 *Vento:* ${(d.wind?.speed * 3.6).toFixed(1)} km/h
🌧️ *Nuvens:* ${d.clouds?.all}%
🌅 *Nascer do sol:* ${new Date(d.sys?.sunrise * 1000).toLocaleTimeString('pt-BR')}
🌇 *Pôr do sol:* ${new Date(d.sys?.sunset * 1000).toLocaleTimeString('pt-BR')}${footer()}`;

            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            console.error('[CLIMA] Erro:', error.message);
            const msg404 = error.response?.status === 404
                ? `❌ Cidade "${cidade}" não encontrada. Verifique o nome (ex: "Maputo", "Beira").`
                : error.response?.status === 401
                    ? `❌ Chave de API do OpenWeather inválida. Configure OPENWEATHER_KEY ou edite configuration.js.`
                    : `❌ Erro ao consultar clima: ${error.message}`;
            await sock.sendMessage(from, { text: `${msg404}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
