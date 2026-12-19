/**
 * commands/ar.js - Qualidade do ar (API pública: Open-Meteo Air Quality)
 *
 * Uso:
 *   !ar              — Maputo
 *   !ar beira        — cidade da lista
 *   !ar -23.55 -46.63 — coordenadas
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

const CIDADES = {
    maputo: [-25.9655, 32.5832, 'Maputo'],
    matola: [-25.9622, 32.4589, 'Matola'],
    beira: [-19.8436, 34.8389, 'Beira'],
    nampula: [-15.1165, 39.2666, 'Nampula'],
    johannesburg: [-26.2041, 28.0473, 'Joanesburgo'],
    lisboa: [38.7223, -9.1393, 'Lisboa'],
};

function rotulo(aqi) {
    if (aqi <= 20) return 'Muito boa 🌿';
    if (aqi <= 40) return 'Boa 😊';
    if (aqi <= 60) return 'Moderada 😐';
    if (aqi <= 80) return 'Fraca 😷';
    if (aqi <= 100) return 'Má 🤧';
    return 'Muito má 🚑';
}

module.exports = {
    nome: 'ar',
    descricao: 'Qualidade do ar (PM2.5, PM10, índice europeu)',
    categoria: 'ciencia',
    aliases: ['qualidadear', 'aire'],
    exemplo: '!ar maputo',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        let lat = -25.9655, lng = 32.5832, nome = 'Maputo';
        if (args.length === 1 && CIDADES[args[0].toLowerCase()]) {
            [lat, lng, nome] = CIDADES[args[0].toLowerCase()];
        } else if (args.length >= 2) {
            const a = Number(args[0]), b = Number(args[1]);
            if (Number.isFinite(a) && Number.isFinite(b)) { lat = a; lng = b; nome = `${a}, ${b}`; }
        }
        try {
            const d = await getJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm2_5,pm10,european_aqi`, {
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36' },
            });
            const c = d?.current;
            if (!c) throw new Error('sem dados');
            const aqi = Math.round(c.european_aqi ?? 0);
            await sock.sendMessage(from, {
                text: `🌫️ *Qualidade do ar — ${nome}*\n\n• Índice europeu: *${aqi}* — ${rotulo(aqi)}\n• PM2.5: ${c.pm2_5 ?? '—'} µg/m³\n• PM10: ${c.pm10 ?? '—'} µg/m³\n\n${aqi > 60 ? '💡 Sensíveis: evite esforço ao ar livre agora.' : '✅ Bom momento para atividades ao ar livre.'}${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
