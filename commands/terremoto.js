/**
 * commands/terremoto.js - Sismos recentes (API pública: USGS)
 *
 * Uso: !terremoto [magnitude mínima]   ex: !terremoto | !terremoto 5.5
 *
 * Mostra os últimos sismos significativos do mundo (magnitude, local,
 * hora e link do mapa). Fonte oficial do Serviço Geológico dos EUA.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "terremoto",
    descricao: "Sismos recentes no mundo (magnitude, local, hora)",
    categoria: "pesquisa",
    aliases: ["sismo", "sismos", "quake", "terremotos"],
    exemplo: "!terremoto 6",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        const minMag = Math.min(Math.max(parseFloat(args[0]) || 5.5, 1), 10);

        try {
            const resp = await axios.get('https://earthquake.usgs.gov/fdsnws/event/1/query', {
                params: {
                    format: 'geojson',
                    minmagnitude: minMag,
                    orderby: 'time',
                    limit: 10,
                },
                timeout: 25000
            });

            const eventos = resp.data?.features || [];
            if (!eventos.length) {
                return sock.sendMessage(from, {
                    text: `🌍 Nenhum sismo com magnitude ≥ ${minMag} registado recentemente. Boa notícia!${footer()}`
                }, { quoted: msg });
            }

            const lista = eventos.map(f => {
                const p = f.properties;
                const mag = p.mag?.toFixed(1) ?? '?';
                const lugar = p.place?.replace(', ', ' • ') || 'Desconhecido';
                const hora = new Date(p.time).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
                return `• M *${mag}* — ${lugar}\n   🕐 ${hora}`;
            }).join('\n');

            const texto = `🌍 *SISMOS RECENTES (M ≥ ${minMag})*\n\n${lista}\n\n` +
                `⚠️ Em caso de emergência, siga as orientações do INGD/autoridades locais.\n` +
                `🛰️ Fonte: USGS (earthquake.usgs.gov)${footer()}`;

            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            console.error('[TERREMOTO] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao consultar sismos: ${error.message}\n💡 Tente de novo em alguns segundos.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
