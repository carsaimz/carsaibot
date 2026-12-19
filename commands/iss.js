/**
 * commands/iss.js - Posição atual da Estação Espacial Internacional
 * (API pública: wheretheiss.at)
 *
 * Uso: !iss
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'iss',
    descricao: 'Onde está agora a Estação Espacial Internacional',
    categoria: 'ciencia',
    aliases: ['estacao', 'station'],
    exemplo: '!iss',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://api.wheretheiss.at/v1/satellites/25544');
            const lat = Number(d.latitude).toFixed(2);
            const lon = Number(d.longitude).toFixed(2);
            const alt = Number(d.altitude).toFixed(1);
            const vel = Math.round(Number(d.velocity));
            const link = `https://www.google.com/maps?q=${lat},${lon}`;
            await sock.sendMessage(from, {
                text: `🛰️ *ISS — Estação Espacial Internacional*\n\n• Latitude: *${lat}°*\n• Longitude: *${lon}°*\n• Altitude: *${alt} km*\n• Velocidade: *${vel} km/h*\n\n🗺️ Ver no mapa: ${link}\n\n(Ela dá uma volta à Terra a cada ~92 minutos!)${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
