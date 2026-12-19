/**
 * commands/devocional.js - Devocional diário (versículo + reflexão)
 *
 * Uso:
 *   !devocional        — devocional de hoje (muda a cada dia)
 *   !devocional outra  — outro devocional (sorteio)
 *
 * O versículo vem da Bíblia Livre (bible.helloao.org) e a reflexão é
 * uma rotação local escrita para o CarsaiBot.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer } = require('../lib/utils');
const { POPULARES } = require('../lib/biblia-livros');

const REFLEXOES = [
    'Cada dia é uma oportunidade nova. O que ontem falhou, hoje pode ser começado de outra forma.',
    'Não precisas ter força para toda a semana — precisas de força para hoje. O resto vem a tempo.',
    'Gratidão muda o dia antes de mudar a vida. Começa agradecendo por três coisas simples.',
    'Apressar não é avançar. Faz hoje o essencial, com calma e com fé.',
    'Onde não há caminho, o primeiro passo é o caminho. Começa pequeno, mas começa.',
    'Comparação rouba a alegria. O teu ritmo é teu — segue-o sem culpa.',
    'Perdoar não é esquecer; é deixar de carregar. Larga hoje o que já não te pertence.',
    'Quem semeia paciência colhe paz. As coisas boas também demoram porque são construídas.',
    'Diz a verdade com gentileza e cumpre o que prometes: é assim que se constrói nome bom.',
    'Um objetivo sem plano é um desejo. Escreve o próximo passo concreto de hoje.',
    'A tua presença é presente: hoje, escuta alguém com atenção total.',
    'Acalmar a mente não é parar os pensamentos; é escolher onde pousá-los.',
    'Ajuda sem esperar reconhecimento — o bem feito em silêncio volta em paz.',
    'A saúde é um património invisível: bebe água, dorme a tempo, respira fundo.',
];

async function buscarVerso(alvo) {
    const resp = await axios.get(`https://bible.helloao.org/api/por_blj/${alvo.livro}/${alvo.cap}.json`, { timeout: 20000 });
    const versos = (resp.data?.chapter?.content || []).filter(x => x.type === 'verse');
    const fim = alvo.v2 || alvo.v1;
    const pedidos = versos.filter(v => v.number >= alvo.v1 && v.number <= fim);
    return pedidos.map(v => `*${v.number}* ${String(v.content?.[0] || '').trim()}`).join('\n');
}

module.exports = {
    nome: 'devocional',
    descricao: 'Devocional do dia: versículo + reflexão curta',
    categoria: 'religiao',
    aliases: ['devocional do dia', 'reflexao', 'reflexão'],
    exemplo: '!devocional',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        try {
            // Rotação determinística por dia do ano (muda a cada dia);
            // "outra" sorteia à parte para repetir no mesmo dia.
            const hoje = new Date();
            const dia = Math.floor(hoje.getTime() / 86400000);
            const idx = (args[0] || '').toLowerCase() === 'outra'
                ? Math.floor(Math.random() * POPULARES.length)
                : dia % POPULARES.length;
            const refIdx = (args[0] || '').toLowerCase() === 'outra'
                ? Math.floor(Math.random() * REFLEXOES.length)
                : dia % REFLEXOES.length;

            const alvo = POPULARES[idx];
            const textoVersos = await buscarVerso(alvo);
            const reflexao = REFLEXOES[refIdx];
            const data = hoje.toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' });

            await sock.sendMessage(from, {
                text: `🌅 *Devocional — ${data}*\n\n📖 *${alvo.ref}*\n${textoVersos}\n\n💭 *Reflexão:*\n${reflexao}\n\n📚 Bíblia Livre (BLJ)${footer()}`
            }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao montar o devocional: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
