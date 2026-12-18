/**
 * commands/salat.js - Horários de oração (Salah/Namaz) por cidade
 *                    (API pública: aladhan.com — sem chave)
 *
 * Uso:
 *   !salat                 — horários de Maputo (capital)
 *   !salat Maputo          — horários por cidade
 *   !salat -25.97 32.58    — por coordenadas
 *
 * Cidades de Moçambique e grandes cidades têm coordenadas embutidas;
 * outras cidades são geocodificadas pela API aberta Nominatim.
 * Método de cálculo: 3 (Muslim World League) — ajustado ao hemisfério sul.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer, caixaMulti } = require('../lib/utils');

// Coordenadas embutidas (cidades com mais muçulmanos / Moçambique)
const CIDADES = {
    maputo: { lat: -25.9692, lon: 32.5732, nome: 'Maputo' },
    matola: { lat: -25.8106, lon: 32.4550, nome: 'Matola' },
    beira: { lat: -19.8436, lon: 34.8389, nome: 'Beira' },
    nampula: { lat: -15.1165, lon: 39.2666, nome: 'Nampula' },
    quelimane: { lat: -17.8786, lon: 36.8883, nome: 'Quelimane' },
    tete: { lat: -16.1564, lon: 33.5867, nome: 'Tete' },
    pemba: { lat: -13.0628, lon: 40.5091, nome: 'Pemba' },
    inhambane: { lat: -23.8650, lon: 35.3833, nome: 'Inhambane' },
    xai_xai: { lat: -25.0153, lon: 33.6442, nome: 'Xai-Xai' },
    chimoio: { lat: -19.1164, lon: 33.4833, nome: 'Chimoio' },
    lichinga: { lat: -13.3128, lon: 35.2406, nome: 'Lichinga' },
    angola: { lat: -8.8390, lon: 13.2894, nome: 'Luanda' },
    johannesburg: { lat: -26.2041, lon: 28.0473, nome: 'Joanesburgo' },
    durban: { lat: -29.8587, lon: 31.0218, nome: 'Durban' },
    lisboa: { lat: 38.7223, lon: -9.1393, nome: 'Lisboa' },
    makkah: { lat: 21.4225, lon: 39.8262, nome: 'Meca' },
    medina: { lat: 24.4672, lon: 39.6111, nome: 'Medina' },
};

function normalizar(t) {
    return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}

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

function linhaTempo(t) {
    const ordem = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Sunset', 'Maghrib', 'Isha', 'Imsak', 'Midnight'];
    const rotulos = {
        Fajr: '🌅 Fajr (alvorada)', Sunrise: '🌄 Nascer do sol', Dhuhr: '☀️ Dhuhr (meio-dia)',
        Asr: '🌤️ Asr (tarde)', Sunset: '🌇 Pôr do sol', Maghrib: '🌆 Maghrib (entardecer)',
        Isha: '🌃 Isha (noite)', Imsak: '⏱️ Imsak', Midnight: '🌙 Meia-noite islâmica',
    };
    return ordem.map(k => t[k] ? `${rotulos[k]}: *${t[k]}*` : null).filter(Boolean).join('\n');
}

module.exports = {
    nome: "salat",
    descricao: "Horários de oração muçulmana por cidade (Aladhan)",
    categoria: "religiao",
    aliases: ["salah", "namaz", "oracao", "oracaomuçulmana", "horariodeoracao", "prayer"],
    exemplo: "!salat Maputo",
    // Exportações auxiliares reutilizadas por outros comandos (qibla.js)
    CIDADES,
    normalizar,
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        let local = CIDADES.maputo;
        let nomeLocal = 'Maputo (padrão)';

        if (args.length) {
            // Coordenadas: !salat -25.97 32.58
            if (args.length >= 2 && /^-?\d+(\.\d+)?$/.test(args[0]) && /^-?\d+(\.\d+)?$/.test(args[1])) {
                local = { lat: parseFloat(args[0]), lon: parseFloat(args[1]) };
                nomeLocal = `${args[0]}, ${args[1]}`;
            } else {
                const chave = normalizar(args.join(' ')).replace(/ /g, '_');
                const embutida = CIDADES[chave] || CIDADES[normalizar(args[0])];
                if (embutida) {
                    local = embutida;
                    nomeLocal = embutida.nome;
                } else {
                    await sock.sendMessage(from, { text: `🌍 Procurando as coordenadas de *${args.join(' ')}*...${''}` }, { quoted: msg });
                    local = await geocodificar(args.join(' ')).catch(() => null);
                    if (!local) {
                        return sock.sendMessage(from, {
                            text: `❌ Não encontrei a cidade "${args.join(' ')}".\n💡 Cidades conhecidas: ${Object.values(CIDADES).map(c => c.nome).join(', ')}\n💡 Ou use coordenadas: !salat -25.97 32.58${footer()}`
                        }, { quoted: msg });
                    }
                    nomeLocal = local.nome;
                }
            }
        }

        try {
            const resp = await axios.get('https://api.aladhan.com/v1/timings', {
                params: { latitude: local.lat, longitude: local.lon, method: 3 },
                timeout: 20000,
            });
            const data = resp.data?.data;
            if (!data?.timings) throw new Error('Resposta inválida da API');
            const t = data.timings;
            const hijri = data.date?.hijri;
            const hijriTxt = hijri ? ` — Hijri: ${hijri.day}/${hijri.month?.number}/${hijri.year} AH` : '';

            const texto = `${caixaMulti(['🕌 *HORÁRIOS DE ORAÇÃO*', nomeLocal])}\n\n` +
                linhaTempo(t) + `\n\n📅 ${data.date?.readable || ''}${hijriTxt}\n` +
                `🧭 Método: Muslim World League${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao consultar os horários de oração: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - CarsaiDev */
