/**
 * commands/bandeira.js - Bandeira de um país (API pública: flagcdn.com)
 *
 * Uso: !bandeira MZ | !bandeira brasil
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON, baixarImagem } = require('../lib/api');
const { footer } = require('../lib/utils');

const NOME_CODIGO = {
    mocambique: 'mz', brasil: 'br', portugal: 'pt', angola: 'ao', africa: 'za',
    'africa do sul': 'za', zimbabue: 'zw', malawi: 'mw', tanzania: 'tz', kenya: 'ke',
    nigeria: 'ng', egipto: 'eg', egito: 'eg', marrocos: 'ma', argelia: 'dz',
    estadosunidos: 'us', usa: 'us', eua: 'us', canadá: 'ca', canada: 'ca',
    inglaterra: 'gb', 'reino unido': 'gb', franca: 'fr', alemanha: 'de', espanha: 'es',
    italia: 'it', japao: 'jp', china: 'cn', india: 'in', australia: 'au',
};

module.exports = {
    nome: 'bandeira',
    descricao: 'Bandeira de um país em alta resolução',
    categoria: 'utilidades',
    aliases: ['flag', 'bandeiras'],
    exemplo: '!bandeira mz',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const entrada = (args.join(' ') || '').toLowerCase().trim();
        if (!entrada) {
            return sock.sendMessage(from, {
                text: `🚩 *Bandeira de um país*\n\nUso: *!bandeira <código ou nome>*\nEx: !bandeira mz | !bandeira brasil${footer()}`
            }, { quoted: msg });
        }
        const codigo = NOME_CODIGO[entrada] || entrada.slice(0, 2).toLowerCase();
        if (!/^[a-z]{2}$/.test(codigo)) {
            return sock.sendMessage(from, {
                text: `❌ Código inválido. Use 2 letras (mz, br, pt) ou um nome da lista.${footer()}`
            }, { quoted: msg });
        }
        try {
            // Nome oficial via CountriesNow (tolerante a falhas)
            let nome = codigo.toUpperCase();
            try {
                const d = await getJSON('https://countriesnow.space/api/v0.1/countries/iso', { method: 'POST', data: { iso: codigo.toUpperCase() } });
                if (d?.data?.name) nome = d.data.name;
            } catch (_) { /* mantém o código */ }
            const img = await baixarImagem(`https://flagcdn.com/w1280/${codigo}.png`);
            await sock.sendMessage(from, {
                image: img,
                caption: `🚩 *${nome}* (${codigo.toUpperCase()})\n\nFonte: flagcdn.com${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Bandeira não encontrada para "${entrada}".${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
