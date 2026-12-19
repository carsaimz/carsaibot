/**
 * commands/sol.js - Nascer e pôr do sol (API pública: sunrise-sunset.org)
 *
 * Uso:
 *   !sol              — para Maputo
 *   !sol -23.55 -46.63 — coordenadas personalizadas
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

const CIDADES = {
    maputo: { lat: -25.9655, lng: 32.5832, nome: 'Maputo' },
    matola: { lat: -25.9622, lng: 32.4589, nome: 'Matola' },
    beira: { lat: -19.8436, lng: 34.8389, nome: 'Beira' },
    nampula: { lat: -15.1165, lng: 39.2666, nome: 'Nampula' },
    quelimane: { lat: -17.8786, lng: 36.8883, nome: 'Quelimane' },
    tete: { lat: -16.1564, lng: 33.5867, nome: 'Tete' },
    pemba: { lat: -13.0628, lng: 40.5199, nome: 'Pemba' },
    inhambane: { lat: -23.865, lng: 35.3833, nome: 'Inhambane' },
    chimoio: { lat: -19.1164, lng: 33.4833, nome: 'Chimoio' },
    lichinga: { lat: -13.3128, lng: 35.2406, nome: 'Lichinga' },
    johannesburg: { lat: -26.2041, lng: 28.0473, nome: 'Joanesburgo' },
    lisboa: { lat: 38.7223, lng: -9.1393, nome: 'Lisboa' },
};

function hora(t) {
    if (!t) return '—';
    return new Date(t).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Maputo' });
}

module.exports = {
    nome: 'sol',
    descricao: 'Nascer/pôr do sol e duração do dia (por cidade)',
    categoria: 'ciencia',
    aliases: ['sunrise', 'nascerdosol'],
    exemplo: '!sol beira',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        let loc = CIDADES.maputo;
        if (args.length === 1) {
            loc = CIDADES[args[0].toLowerCase()] || loc;
        } else if (args.length >= 2) {
            const lat = Number(args[0]), lng = Number(args[1]);
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
                loc = { lat, lng, nome: `${lat.toFixed(2)}, ${lng.toFixed(2)}` };
            }
        }
        try {
            const d = await getJSON(`https://api.sunrise-sunset.org/json?lat=${loc.lat}&lng=${loc.lng}&formatted=0&tzid=Africa/Maputo`);
            const r = d?.results;
            if (!r) throw new Error('resposta vazia');
            await sock.sendMessage(from, {
                text: `🌅 *Sol em ${loc.nome}*\n\n• Nascer: *${hora(r.sunrise)}*\n• Pôr: *${hora(r.sunset)}*\n• Meio-dia solar: ${hora(r.solar_noon)}\n• Duração do dia: ${r.day_length?.slice(0, 5) || '—'}\n\n💡 Amanhã: ${hora(r.next_sunrise)}${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
