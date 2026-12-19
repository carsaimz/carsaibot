/**
 * commands/evangelho.js - Verso aleatório dos 4 Evangelhos (API: bible.helloao.org)
 *
 * Uso:
 *   !evangelho            — verso aleatório de Mateus/Marcos/Lucas/João
 *   !evangelho João 3:16  — referência específica (só nos 4 evangelhos)
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');
const { EVANGELHOS, POPULARES } = require('../lib/biblia-livros');

const NOMES = { MAT: 'Mateus', MRK: 'Marcos', LUK: 'Lucas', JHN: 'João' };

module.exports = {
    nome: 'evangelho',
    descricao: 'Verso aleatório dos Evangelhos (Mateus, Marcos, Lucas, João)',
    categoria: 'religiao',
    aliases: ['gospel', 'boasnovas'],
    exemplo: '!evangelho',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        try {
            let alvo;
            if (args.length) {
                const ref = args.join(' ').match(/^(mateus|marcos|lucas|joao|mt|mc|lc|jn)\s+(\d+):(\d+)$/i);
                if (!ref) {
                    return sock.sendMessage(from, {
                        text: `❌ Use o formato: *!evangelho João 3:16* (só os 4 evangelhos).\n💡 Para o resto da Bíblia: !biblia${footer()}`
                    }, { quoted: msg });
                }
                const mapa = { mateus: 'MAT', mt: 'MAT', marcos: 'MRK', mc: 'MRK', lucas: 'LUK', lc: 'LUK', joao: 'JHN', jn: 'JHN' };
                alvo = {
                    livro: mapa[ref[1].toLowerCase()],
                    cap: Number(ref[2]),
                    v1: Number(ref[3]),
                    nome: NOMES[mapa[ref[1].toLowerCase()]],
                };
            } else {
                // Verso aleatório: de uma passagem clássica dos evangelhos ou
                // de um capítulo/verso sorteado
                const classicas = POPULARES.filter(p => EVANGELHOS.includes(p.livro));
                if (Math.random() < 0.6) {
                    const p = aleatorio(classicas);
                    alvo = { livro: p.livro, cap: p.cap, v1: p.v1, nome: NOMES[p.livro] };
                } else {
                    const livro = aleatorio(EVANGELHOS);
                    const caps = { MAT: 28, MRK: 16, LUK: 24, JHN: 21 };
                    const cap = 1 + Math.floor(Math.random() * caps[livro]);
                    alvo = { livro, cap, v1: 1 + Math.floor(Math.random() * 30), nome: NOMES[livro] };
                }
            }

            const resp = await axios.get(`https://bible.helloao.org/api/por_blj/${alvo.livro}/${alvo.cap}.json`, { timeout: 20000 });
            const versos = (resp.data?.chapter?.content || []).filter(x => x.type === 'verse');
            const verso = versos.find(v => v.number === alvo.v1) ||
                versos[Math.floor(Math.random() * versos.length)];

            if (!verso) {
                return sock.sendMessage(from, {
                    text: `❌ Não encontrei ${alvo.nome} ${alvo.cap}:${alvo.v1}.\n💡 Tente outro versículo.${footer()}`
                }, { quoted: msg });
            }

            await sock.sendMessage(from, {
                text: `✝️ *${alvo.nome} ${alvo.cap}:${verso.number}*\n\n"${String(verso.content?.[0] || '').trim()}"\n\n📚 Bíblia Livre (BLJ) — via bible.helloao.org${footer()}`
            }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao consultar o Evangelho: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
