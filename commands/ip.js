/**
 * commands/ip.js - Informações de um endereço IP ou domínio (ip-api.com)
 *
 * Uso: !ip 8.8.8.8 | !ip google.com
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "ip",
    descricao: "Consulta informações de IP/domínio",
    categoria: "pesquisa",
    aliases: ["ipinfo", "geoip"],
    exemplo: "!ip <IP ou domínio>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args[0]) {
            return sock.sendMessage(from, {
                text: `🌐 *Consulta de IP*\n\n*Uso:* ${'!'}ip <IP ou domínio>\n\n*Exemplos:*\n├ !ip 8.8.8.8\n└ !ip google.com${footer()}`
            }, { quoted: msg });
        }

        const alvo = args[0].trim();
        await sock.sendMessage(from, { text: `🌐 Consultando *${alvo}*...` }, { quoted: msg });

        try {
            const resp = await axios.get(
                `http://ip-api.com/json/${encodeURIComponent(alvo)}?lang=pt&fields=status,message,country,regionName,city,zip,lat,lon,timezone,isp,org,as,query,reverse`,
                { timeout: 20000 }
            );
            const d = resp.data;

            if (d.status !== 'success') {
                return sock.sendMessage(from, { text: `❌ ${d.message || 'IP/domínio não encontrado.'}${footer()}` }, { quoted: msg });
            }

            await sock.sendMessage(from, {
                text: `🌐 *Informações de IP*

🔍 *IP:* ${d.query}
🏠 *Hostname:* ${d.reverse || 'n/d'}
🌍 *País:* ${d.country}
📍 *Região:* ${d.regionName}
🏙️ *Cidade:* ${d.city}
📮 *CEP:* ${d.zip || 'n/d'}
🧭 *Coordenadas:* ${d.lat}, ${d.lon}
🕐 *Fuso:* ${d.timezone}
🏢 *ISP:* ${d.isp}
💼 *Organização:* ${d.org || 'n/d'}${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[IP] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao consultar IP: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
