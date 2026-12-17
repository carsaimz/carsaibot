/**
 * commands/horoscopo.js - Horóscopo do dia
 *
 * Fonte: horoscope-app-api (pública). O texto vem em inglês e é traduzido
 * para português com o mesmo serviço usado pelo !traduzir (com fallback).
 *
 * Uso: !horoscopo <signo>   ex: !horoscopo leao
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

const signos = {
    aries: 'aries', touro: 'taurus', gemeos: 'gemini',
    cancer: 'cancer', leao: 'leo', virgem: 'virgo',
    libra: 'libra', escorpiao: 'scorpio', sagitario: 'sagittarius',
    capricornio: 'capricorn', aquario: 'aquarius', peixes: 'pisces'
};

const nomesPt = {
    aries: 'Áries ♈', taurus: 'Touro ♉', gemini: 'Gêmeos ♊',
    cancer: 'Câncer ♋', leo: 'Leão ♌', virgo: 'Virgem ♍',
    libra: 'Libra ♎', scorpio: 'Escorpião ♏', sagittarius: 'Sagitário ♐',
    capricorn: 'Capricórnio ♑', aquarius: 'Aquário ♒', pisces: 'Peixes ♓'
};

const cores = ['Vermelho', 'Azul', 'Verde', 'Amarelo', 'Roxo', 'Laranja', 'Rosa', 'Preto', 'Branco', 'Dourado'];
const humores = ['Radiante', 'Tranquilo', 'Produtivo', 'Romântico', 'Energético', 'Reflexivo', 'Criativo', 'Otimista'];

async function traduzir(texto) {
    // Divide em blocos de até 450 chars respeitando frases (limite do serviço)
    const blocos = [];
    let atual = '';
    for (const frase of texto.split(/(?<=[.!?])\s+/)) {
        if ((atual + ' ' + frase).trim().length > 450) {
            if (atual) blocos.push(atual.trim());
            atual = frase.length > 450 ? frase.substring(0, 450) : frase;
        } else {
            atual = (atual + ' ' + frase).trim();
        }
    }
    if (atual) blocos.push(atual.trim());

    const partes = [];
    let traduzido = false;
    for (const bloco of blocos) {
        // 1º tentativa: Google Translate (mesmo endpoint do !traduzir)
        let resultado = null;
        try {
            const r = await axios.get('https://translate.googleapis.com/translate_a/single', {
                params: { client: 'gtx', sl: 'en', tl: 'pt', dt: 't', q: bloco },
                timeout: 12000
            });
            const t = (r.data?.[0] || []).map(p => p?.[0] || '').join('');
            if (t.trim() && !/QUERY LENGTH/i.test(t)) { resultado = t; traduzido = true; }
        } catch (_) { /* tenta fallback */ }

        // 2º tentativa: MyMemory
        if (!resultado) {
            try {
                const r = await axios.get('https://api.mymemory.translated.net/get', {
                    params: { q: bloco, langpair: 'en|pt' },
                    timeout: 12000
                });
                const t = r.data?.responseData?.translatedText;
                if (t && !/INVALID/i.test(t) && !/QUERY LENGTH/i.test(t)) { resultado = t; traduzido = true; }
            } catch (_) { /* desiste */ }
        }

        partes.push(resultado || bloco); // fallback: mantém o inglês
    }

    return { texto: partes.join(' '), traduzido };
}

module.exports = {
    nome: "horoscopo",
    descricao: "Horóscopo do dia",
    categoria: "diversao",
    aliases: ["horoscopo", "signo", "astros"],
    exemplo: "!horoscopo <signo>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args[0]) {
            return sock.sendMessage(from, {
                text: `🔮 *Horóscopo do Dia*\n\n*Uso:* ${'!'}horoscopo <signo>\n\n*Signos:* aries, touro, gemeos, cancer, leao, virgem, libra, escorpiao, sagitario, capricornio, aquario, peixes\n\n*Exemplos:*\n├ !horoscopo leao\n└ !horoscopo peixes${footer()}`
            }, { quoted: msg });
        }

        const signo = signos[args.join('').toLowerCase().replace(/[\s_-]/g, '')];
        if (!signo) {
            return sock.sendMessage(from, { text: `❌ Signo "${args[0]}" não reconhecido.\nSignos: aries, touro, gemeos, cancer, leao, virgem, libra, escorpiao, sagitario, capricornio, aquario, peixes${footer()}` }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: "🔮 Consultando os astros... aguarde!" }, { quoted: msg });

        try {
            const resp = await axios.get(
                `https://horoscope-app-api.vercel.app/api/v1/get-horoscope/daily?sign=${signo}&day=today`,
                { timeout: 20000 }
            );
            const d = resp.data?.data;
            if (!d?.horoscope) throw new Error('resposta vazia da API');

            // Traduz a previsão para português (fallback: texto original)
            const { texto: previsao, traduzido } = await traduzir(d.horoscope);

            // Extras determinísticos pelo dia + signo (diversão)
            const semente = new Date().toISOString().slice(0, 10) + signo;
            let hash = 0;
            for (const c of semente) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;

            await sock.sendMessage(from, {
                text: `🔮 *Horóscopo — ${nomesPt[signo]}*

📅 ${d.date || 'hoje'}

💬 ${previsao}${traduzido ? '' : '\n\n_(texto original em inglês — tradução indisponível agora)_'}

⭐ *Compatibilidade:* ${['Leão', 'Aquário', 'Gêmeos', 'Sagitário'][hash % 4]}
😀 *Humor:* ${humores[hash % humores.length]}
🎨 *Cor do dia:* ${cores[(hash >> 3) % cores.length]}
🔢 *Número da sorte:* ${(hash % 99) + 1}${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[HOROSCOPO] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao consultar horóscopo: ${error.message}\nTente novamente em alguns minutos.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
