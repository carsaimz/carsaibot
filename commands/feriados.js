/**
 * commands/feriados.js - Feriados públicos (API pública: Nager.Date)
 *
 * Uso: !feriados [país] [ano]
 *   ex: !feriados          (Moçambique, ano atual)
 *       !feriados ZA       (África do Sul)
 *       !feriados PT 2026
 *
 * O Nager.Date não tem Moçambique? TEM! (MZ — verificado).
 * Se o código não existir, mostra códigos úteis (ZA, ZM, ZW, KE, MW, PT, BR...).
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

const SUGESTOES = 'ZA (África do Sul) • ZM (Zâmbia) • ZW (Zimbábue) • MW (Maláui) • KE (Quénia) • TZ (Tanzânia) • PT (Portugal) • BR (Brasil) • AO (Angola)*';

module.exports = {
    nome: "feriados",
    descricao: "Feriados públicos de um país (padrão: Moçambique)",
    categoria: "pesquisa",
    aliases: ["feriado", "holidays", "holiday"],
    exemplo: "!feriados MZ 2026",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        // !feriados [pais] [ano] — aceita "MZ 2026", "2026", "ZA"
        let pais = 'MZ';
        let ano = new Date().getFullYear();
        for (const a of args) {
            if (/^\d{4}$/.test(a)) ano = Number(a);
            else if (/^[A-Za-z]{2}$/.test(a)) pais = a.toUpperCase();
        }

        try {
            const resp = await axios.get(
                `https://date.nager.at/api/v3/PublicHolidays/${ano}/${pais}`,
                { timeout: 15000 }
            );
            const lista = resp.data || [];
            if (!lista.length) throw new Error('sem dados');

            const feriados = lista.slice(0, 15).map(f =>
                `• ${f.date} — *${f.name.replace(/\s*\(Observed\)/i, '')}*`
            ).join('\n');

            const texto = `🎉 *FERIADOS ${pais} — ${ano}*\n\n${feriados}\n\n` +
                `📅 Total: ${lista.length} feriados\n` +
                (lista.length > 15 ? `ℹ️ Mostrando os 15 primeiros.\n` : '') +
                `🛰️ Fonte: date.nager.at${footer()}`;

            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            const naoSuportado = error.response?.status === 404;
            await sock.sendMessage(from, {
                text: naoSuportado
                    ? `❌ O país *${pais}* não tem feriados nesta API.\n\n💡 *Códigos disponíveis (exemplos):*\n${SUGESTOES}\n\n*Uso:* !feriados <código> [ano]\nEx: !feriados ZA 2026${footer()}`
                    : `❌ Erro ao consultar feriados: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
