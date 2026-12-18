/**
 * commands/qibla.js - Direção da Qibla (Meca) via API pública aladhan.com
 *
 * Uso:
 *   !qibla                 — a partir de Maputo (padrão)
 *   !qibla Maputo          — a partir de uma cidade
 *   !qibla -25.97 32.58    — por coordenadas
 *
 * Devolve o grau da bússola (0-360°, 0 = Norte) e uma orientação em texto.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer, caixaMulti } = require('../lib/utils');

// Reaproveita as cidades embutidas do comando salat
const { CIDADES, normalizar } = (() => {
    try { return require('./salat'); } catch (_) { return { CIDADES: {}, normalizar: t => t }; }
})();

const MECA = { lat: 21.4225, lon: 39.8262 };

async function geocodificar(cidade) {
    const resp = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: { q: cidade, format: 'json', limit: 1, 'accept-language': 'pt' },
        timeout: 15000,
        headers: { 'User-Agent': 'CarsaiBot/0.1.0 (bot de WhatsApp; contacto: carsaimz)' },
    });
    const r = resp.data?.[0];
    if (!r) return null;
    return { lat: parseFloat(r.lat), lon: parseFloat(r.lon), nome: r.display_name.split(',').slice(0, 2).join(', ') };
}

// Cálculo local da qibla (fórmula do grande círculo) como fallback da API
function qiblaLocal(lat, lon) {
    const φ1 = lat * Math.PI / 180, φ2 = MECA.lat * Math.PI / 180;
    const Δλ = (MECA.lon - lon) * Math.PI / 180;
    const y = Math.sin(Δλ);
    const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ);
    let grau = Math.atan2(y, x) * 180 / Math.PI;
    grau = (grau + 360) % 360;
    return grau;
}

function pontoCardeal(grau) {
    const pontos = ['Norte', 'Nordeste', 'Este', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste'];
    return pontos[Math.round(((grau % 360) / 45)) % 8];
}

module.exports = {
    nome: "qibla",
    descricao: "Direção da Qibla (Meca) a partir da sua cidade (Aladhan)",
    categoria: "religiao",
    aliases: ["quibla", "kibla", "meca", "direcaodameca"],
    exemplo: "!qibla Maputo",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        let local = { lat: -25.9692, lon: 32.5732 };
        let nomeLocal = 'Maputo (padrão)';

        if (args.length) {
            if (args.length >= 2 && /^-?\d+(\.\d+)?$/.test(args[0]) && /^-?\d+(\.\d+)?$/.test(args[1])) {
                local = { lat: parseFloat(args[0]), lon: parseFloat(args[1]) };
                nomeLocal = `${args[0]}, ${args[1]}`;
            } else {
                const chave = normalizar(args.join(' ')).replace(/ /g, '_');
                const embutida = CIDADES?.[chave] || CIDADES?.[normalizar(args[0])];
                if (embutida) {
                    local = embutida;
                    nomeLocal = embutida.nome;
                } else {
                    local = await geocodificar(args.join(' ')).catch(() => null);
                    if (!local) {
                        return sock.sendMessage(from, {
                            text: `❌ Não encontrei "${args.join(' ')}". Use uma cidade conhecida ou coordenadas: !qibla -25.97 32.58${footer()}`
                        }, { quoted: msg });
                    }
                    nomeLocal = local.nome;
                }
            }
        }

        try {
            let grau = null;
            try {
                const resp = await axios.get(`https://api.aladhan.com/v1/qibla/${local.lat}/${local.lon}`, { timeout: 20000 });
                grau = resp.data?.data?.direction;
            } catch (_) { /* cai para o cálculo local */ }
            if (typeof grau !== 'number') grau = qiblaLocal(local.lat, local.lon);

            const seta = grau >= 315 || grau < 45 ? '⬆️' : grau < 135 ? '➡️' : grau < 225 ? '⬇️' : '⬅️';
            const texto = `${caixaMulti(['🧭 *QIBLA — DIREÇÃO DE MECA*', nomeLocal])}\n\n` +
                `🕋 *Direção:* ${grau.toFixed(1)}° ${seta} (${pontoCardeal(grau)})\n` +
                `📍 A partir de: ${local.lat.toFixed(4)}, ${local.lon.toFixed(4)}\n\n` +
                `💡 0° = Norte • 90° = Este • 180° = Sul • 270° = Oeste. Use uma bússola e gire até o ângulo indicado.${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao calcular a Qibla: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - CarsaiDev */
