/**
 * commands/hijri.js - Calendário islâmico (Hijri) via API pública aladhan.com
 *
 * Uso:
 *   !hijri            — data de hoje em Hijri (Maputo)
 *   !hijri 25-12-2026 — conversão de uma data gregoriana específica
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer, caixaMulti } = require('../lib/utils');
const moment = require('moment-timezone');
const config = require('../configuration');

const FUSO = config.timezone || 'Africa/Maputo';

module.exports = {
    nome: "hijri",
    descricao: "Data islâmica (calendário Hijri) de hoje ou de uma data",
    categoria: "religiao",
    aliases: ["hijridate", "calendarioislamico", "calendarioislâmico", "dataislamica"],
    exemplo: "!hijri",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const arg = (args[0] || '').trim();

        // Data específica: DD-MM-YYYY
        let endpoint = null;
        const m = arg.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
        if (m) {
            endpoint = `https://api.aladhan.com/v1/gToH/${m[1]}-${m[2]}-${m[3]}`;
        }

        try {
            let h;
            if (endpoint) {
                const resp = await axios.get(endpoint, { timeout: 20000 });
                h = resp.data?.data?.hijri;
            } else {
                const hoje = moment().tz(FUSO).format('DD-MM-YYYY');
                const resp = await axios.get(`https://api.aladhan.com/v1/gToH/${hoje}`, { timeout: 20000 });
                h = resp.data?.data?.hijri;
            }

            if (!h) throw new Error('Resposta inválida da API');

            const meses = {
                Muharram: 'Muḥarram', Safar: 'Ṣafar', 'Rabi al-awwal': 'Rabīʿ al-Awwal',
                'Rabi al-thani': 'Rabīʿ al-Thānī', 'Jumada al-awwal': 'Jumādā al-Ūlā',
                'Jumada al-thani': 'Jumādā al-Ākhirah', Rajab: 'Rajab',
                "Sha'ban": "Shaʿbān", Ramadan: 'Ramaḍān', Shawwal: 'Shawwāl',
                "Dhu al-Qi'dah": 'Dhū al-Qiʿdah', 'Dhu al-Hijjah': 'Dhū al-Ḥijjah',
            };
            const mes = h.month?.en ? (meses[h.month.en] || h.month.en) : '?';
            const feriados = Array.isArray(h.holidays) && h.holidays.length ? `\n🎉 Feriados: ${h.holidays.join(', ')}` : '';
            const gregoriano = m ? `${m[1]}-${m[2]}-${m[3]}` : moment().tz(FUSO).format('DD/MM/YYYY');

            const texto = `${caixaMulti(['🌙 *CALENDÁRIO HIJRI*'])}\n\n` +
                `📅 *Data islâmica:* ${h.day} de ${mes} de ${h.year} AH\n` +
                `📆 *Gregoriana:* ${gregoriano}\n` +
                `🕋 ${h.designation?.expanded || 'Anno Hegirae'}${feriados}\n\n` +
                `💡 ${h.weekday?.en || ''} — dia ${h.day} de ${mes}${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao consultar o calendário Hijri: ${error.message}\n💡 Formato da data: !hijri 25-12-2026${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - CarsaiDev */
