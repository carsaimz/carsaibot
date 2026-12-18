/**
 * commands/pais.js - Informações de países (APIs públicas: CountriesNow + World Bank)
 *
 * Uso: !pais <nome>   ex: !pais Moçambique
 *
 * Devolve capital, região, renda, população (Banco Mundial) e envia a
 * bandeira (flagcdn.com). Tudo sem chave de API.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

function fmtPop(n) {
    if (!Number.isFinite(Number(n))) return '-';
    const v = Number(n);
    if (v >= 1e9) return `${(v / 1e9).toFixed(2)} mil milhões`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(1)} milhões`;
    return v.toLocaleString('pt-PT');
}

module.exports = {
    nome: "pais",
    descricao: "Informações de um país (capital, população, bandeira)",
    categoria: "pesquisa",
    aliases: ["paises", "country", "país"],
    exemplo: "!pais Moçambique",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args.length) {
            return sock.sendMessage(from, {
                text: `🌍 *Informações de Países*\n\n*Uso:* !pais <nome>\n\n*Exemplos:*\n• !pais Moçambique\n• !pais Brasil\n• !pais Japão${footer()}`
            }, { quoted: msg });
        }

        const nome = args.join(' ');
        await sock.sendMessage(from, { text: `🌍 A pesquisar *${nome}*...` }, { quoted: msg });

        try {
            // 1) Nome -> capital + códigos ISO (CountriesNow)
            //    A API passou a exigir GET em /capital/q?country=... — o antigo
            //    POST /capital responde 301 e o axios perde o corpo no redirect.
            const base = await axios.get('https://countriesnow.space/api/v0.1/countries/capital/q',
                { params: { country: nome }, timeout: 15000 });
            if (base.data?.error || !base.data?.data) {
                throw new Error('País não encontrado');
            }
            const d = base.data.data;
            const iso3 = d.iso3 || d.iso2 || '';

            // 2) Região, renda e população (Banco Mundial, com ISO3)
            let regiao = '-', renda = '-', populacao = '-';
            try {
                const wb = await axios.get(`https://api.worldbank.org/v2/country/${iso3}?format=json`, { timeout: 15000 });
                const info = Array.isArray(wb.data) ? wb.data[1]?.[0] : null;
                if (info) {
                    regiao = info.region?.value?.trim() || '-';
                    renda = info.incomeLevel?.value?.trim() || '-';
                }
                const pop = await axios.get(
                    `https://api.worldbank.org/v2/country/${iso3}/indicator/SP.POP.TOTL?format=json&mrnev=1`,
                    { timeout: 15000 });
                const popVal = Array.isArray(pop.data) ? pop.data[1]?.[0]?.value : null;
                if (popVal) populacao = `${fmtPop(popVal)} (${pop.data[1][0].date})`;
            } catch (_) { /* Banco Mundial falhou: seguimos com o essencial */ }

            const iso2 = String(d.iso2 || '').toLowerCase();
            const flagUrl = iso2 ? `https://flagcdn.com/w640/${iso2}.png` : null;
            const wiki = `https://pt.wikipedia.org/wiki/${encodeURIComponent(d.name || nome)}`;

            const texto = `🌍 *PAÍS: ${d.name || nome}*\n\n` +
                `🏙️ *Capital:* ${d.capital || '-'}\n` +
                `🌐 *Região:* ${regiao}\n` +
                `💰 *Renda:* ${renda}\n` +
                `👥 *População:* ${populacao}\n` +
                `🔑 *Códigos:* ${d.iso2 || '-'} / ${d.iso3 || '-'}\n` +
                `📚 *Mais:* ${wiki}\n\n` +
                `🛰️ Fontes: CountriesNow • Banco Mundial${footer()}`;

            if (flagUrl) {
                try {
                    const img = await axios.get(flagUrl, { responseType: 'arraybuffer', timeout: 20000 });
                    return await sock.sendMessage(from, { image: Buffer.from(img.data), caption: texto }, { quoted: msg });
                } catch (_) { /* bandeira falhou: envia texto */ }
            }
            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            console.error('[PAIS] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Não encontrei o país *"${nome}"*.\n💡 Tente o nome completo (ex: "Mozambique", "Brasil", "Portugal", "África do Sul").${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
