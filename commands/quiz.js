/**
 * commands/quiz.js - Perguntas de cultura geral (API pública: opentdb.com)
 *
 * Uso:
 *   !quiz                 — pergunta aleatória (EN, com resposta após 20s de silêncio… ou !quiz resposta)
 *   !quiz resposta        — mostra a resposta
 *   !quiz pt              — pergunta da banca local em português
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio, getJSON } = require('../lib/api');

const BANCA_PT = [
    { q: 'Qual é a capital de Moçambique?', o: ['Maputo', 'Beira', 'Nampula', 'Matola'], a: 0 },
    { q: 'Qual é a moeda de Moçambique?', o: ['Metical', 'Kwanza', 'Rand', 'Cedi'], a: 0 },
    { q: 'Quantos países tem a comunidade SADC (aproximadamente)?', o: ['16', '5', '54', '30'], a: 0 },
    { q: 'Quem foi o primeiro presidente de Moçambique?', o: ['Samora Machel', 'Joaquim Chissano', 'Eduardo Mondlane', 'Armando Guebuza'], a: 0 },
    { q: 'Em que ano Moçambique alcançou a independência?', o: ['1975', '1965', '1990', '1974'], a: 0 },
    { q: 'Qual é o rio mais importante que atravessa Moçambique?', o: ['Zambeze', 'Nilo', 'Congo', 'Limpopo'], a: 0 },
    { q: 'A ilha de Moçambique fica em que província?', o: ['Nampula', 'Sofala', 'Gaza', 'Cabo Delgado'], a: 0 },
    { q: 'Qual é a língua oficial de Moçambique?', o: ['Português', 'Inglês', 'Francês', 'Espanhol'], a: 0 },
    { q: 'Que mar rodeia a costa de Moçambique?', o: ['Índico', 'Atlântico', 'Pacífico', 'Vermelho'], a: 0 },
    { q: 'Qual destes é um parque natural de Moçambique?', o: ['Gorongosa', 'Serengeti', 'Kruger', 'Chobe'], a: 0 },
    { q: 'Qual é o maior grupo étnico em Moçambique?', o: ['Makua', 'Zulu', 'Hausa', 'Mai-Mai'], a: 0 },
    { q: 'Qual é o nome do banco central de Moçambique?', o: ['Banco de Moçambique', 'BMO Bank', 'Standard Bank', 'Nedbank'], a: 0 },
];

const aberta = new Map(); // chat -> { resposta, opcoes, idx }

module.exports = {
    nome: 'quiz',
    descricao: 'Quiz de cultura geral (responde com !quiz <letra>)',
    categoria: 'jogos',
    aliases: ['trivia', 'perguntas'],
    exemplo: '!quiz',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const sub = (args[0] || '').toLowerCase();

        // Responder com !quiz a/b/c/d  ou  !quiz resposta
        const atual = aberta.get(from);
        if (atual) {
            const letraMap = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
            const respIdx = letraMap[sub];
            if (respIdx !== undefined) {
                aberta.delete(from);
                const certo = respIdx === atual.resposta;
                return sock.sendMessage(from, {
                    text: certo
                        ? `✅ *Correto!* ${atual.texto}`
                        : `❌ *Errado!* A resposta certa era *${'ABCD'[atual.resposta]}) ${atual.opcoes[atual.resposta]}*\n\n${atual.texto}`
                }, { quoted: msg });
            }
        }

        if (sub === 'resposta') {
            if (!atual) return sock.sendMessage(from, { text: `❌ Não há pergunta aberta. Peça com *!quiz*.${footer()}` }, { quoted: msg });
            aberta.delete(from);
            return sock.sendMessage(from, {
                text: `💡 *Resposta:* ${'ABCD'[atual.resposta]}) ${atual.opcoes[atual.resposta]}\n\n${atual.texto}`
            }, { quoted: msg });
        }

        // Pergunta nova: PT local (60%) ou OpenTDB (EN)
        if (sub === 'pt' || Math.random() < 0.6) {
            const q = aleatorio(BANCA_PT);
            const montada = {
                texto: `📚 *${q.q}*`,
                opcoes: q.o,
                resposta: q.a,
            };
            aberta.set(from, montada);
            return sock.sendMessage(from, {
                text: `${montada.texto}\n\nA) ${q.o[0]}\nB) ${q.o[1]}\nC) ${q.o[2]}\nD) ${q.o[3]}\n\n💬 Responde com *!quiz A/B/C/D*${footer()}`
            }, { quoted: msg });
        }

        try {
            const d = await getJSON('https://opentdb.com/api.php?amount=1&type=multiple', {
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36' },
            });
            const r = d?.results?.[0];
            if (!r) throw new Error('sem resultado');
            const corretas = [r.correct_answer, ...r.incorrect_answers];
            const opcoes = corretas.slice(0, 4).sort(() => Math.random() - 0.5);
            const montada = {
                texto: `🌍 (${r.category}) ${String(r.question).replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&')}`,
                opcoes,
                resposta: opcoes.indexOf(r.correct_answer),
            };
            aberta.set(from, montada);
            await sock.sendMessage(from, {
                text: `${montada.texto}\n\nA) ${opcoes[0]}\nB) ${opcoes[1]}\nC) ${opcoes[2]}\nD) ${opcoes[3]}\n\n💬 Responde com *!quiz A/B/C/D* ou *!quiz resposta*${footer()}`
            }, { quoted: msg });
        } catch (e) {
            // Fallback garante: se a API EN falhar, pergunta PT sempre funciona
            const q = aleatorio(BANCA_PT);
            const montada = { texto: `📚 *${q.q}*`, opcoes: q.o, resposta: q.a };
            aberta.set(from, montada);
            await sock.sendMessage(from, {
                text: `${montada.texto}\n\nA) ${q.o[0]}\nB) ${q.o[1]}\nC) ${q.o[2]}\nD) ${q.o[3]}\n\n💬 Responde com *!quiz A/B/C/D*${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
