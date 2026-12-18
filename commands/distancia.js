/**
 * commands/distancia.js - Distância entre cidades (API pública: Nominatim/OpenStreetMap)
 *
 * Uso: !distancia <cidade1> -> <cidade2>
 *   ex: !distancia Maputo -> Beira
 *
 * Geocodifica as duas cidades no OpenStreetMap e calcula a distância
 * em linha reta (haversine) + estimativa por estrada (~1.25x).
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371; // raio médio da Terra (km)
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
}

async function geocodificar(cidade) {
    const resp = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: { q: cidade, format: 'json', limit: 1, 'accept-language': 'pt' },
        timeout: 20000,
        headers: { 'User-Agent': 'CarsaiBot/0.1 (https://github.com/carsaimz/carsaibot)' }
    });
    if (!resp.data?.length) return null;
    const r = resp.data[0];
    return { nome: r.display_name, lat: parseFloat(r.lat), lon: parseFloat(r.lon) };
}

module.exports = {
    nome: "distancia",
    descricao: "Distância entre duas cidades (use -> entre elas)",
    categoria: "pesquisa",
    aliases: ["distancia2", "distance", "dist"],
    exemplo: "!distancia Maputo -> Beira",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        const entrada = args.join(' ');
        if (!entrada.includes('->') || entrada.length < 5) {
            return sock.sendMessage(from, {
                text: `🗺️ *Distância entre cidades*\n\n*Uso:* !distancia <cidade1> -> <cidade2>\n\n*Exemplos:*\n• !distancia Maputo -> Beira\n• !distancia Nampula -> Pemba\n• !distancia Maputo -> Joanesburgo\n\n💡 A distância é em linha reta + estimativa rodoviária.${footer()}`
            }, { quoted: msg });
        }

        const [c1, c2] = entrada.split('->').map(s => s.trim()).filter(Boolean);
        if (!c1 || !c2) {
            return sock.sendMessage(from, { text: `❌ Formato: !distancia <cidade1> -> <cidade2>${footer()}` }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: `🗺️ Calculando a distância *${c1} → ${c2}*...` }, { quoted: msg });

        try {
            const [a, b] = await Promise.all([geocodificar(c1), geocodificar(c2)]);
            if (!a || !b) {
                const faltando = !a ? c1 : c2;
                return sock.sendMessage(from, {
                    text: `❌ Não encontrei *"${faltando}"* no mapa.\n💡 Verifique a grafia (ex: "Maputo", "Beira", "Nampula").${footer()}`
                }, { quoted: msg });
            }

            const reta = haversineKm(a.lat, a.lon, b.lat, b.lon);
            const estrada = Math.round(reta * 1.25);

            const texto = `🗺️ *DISTÂNCIA: ${c1.toUpperCase()} → ${c2.toUpperCase()}*\n\n` +
                `📏 *Em linha reta:* ${reta.toFixed(0)} km\n` +
                `🛣️ *Estimativa por estrada:* ~${estrada.toLocaleString('pt-PT')} km\n` +
                `✈️ *Tempo de voo estimado:* ~${Math.max(1, Math.round(reta / 800))} h\n\n` +
                `📍 *${c1}:* ${a.nome.split(',').slice(0, 3).join(',')}\n` +
                `📍 *${c2}:* ${b.nome.split(',').slice(0, 3).join(',')}\n\n` +
                `🛰️ Fonte: OpenStreetMap (Nominatim)${footer()}`;

            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            console.error('[DISTANCIA] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao calcular a distância: ${error.message}\n💡 Tente de novo em alguns segundos.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
