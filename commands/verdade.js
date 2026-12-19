/**
 * commands/verdade.js - Verdade ou desafio: só "Verdade" (perguntas)
 *
 * Uso:
 *   !verdade            — pergunta aleatória
 *   !desafio            — (comando separado) desafio
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const PERGUNTAS = [
    'Qual é o teu medo mais ridículo?',
    'Já falaste com alguém que não gostavas só por educação? Quem?',
    'Qual foi a última mentirinha branca que contaste?',
    'Qual é o hábito teu que a tua família sempre reclama?',
    'Já mandaste mensagem para a pessoa errada? O que aconteceu?',
    'Qual foi a nota mais baixa que já tiveste na escola?',
    'Qual é a tua música vergonhosa que só ouves no privado?',
    'Já fingiste que sabias algo que não sabias? Onde?',
    'Qual foi a coisa mais barata mas melhor que já comeste?',
    'Quem, aqui no chat, seria o melhor detective?',
    'Qual é o teu plano de emergência para fim do mundo (sério, tens um?)',
    'Já dormiste num lugar estranho? Onde?',
    'Qual foi o teu pior corte de cabelo?',
    'Que aplicação do telemóvel usas mais do que devias?',
    'Já riste a sério num momento sério? Conta.',
    'Qual é o teu talento inútil mais forte?',
    'Se pudesses mudar um hábito teu logo hoje, qual seria?',
    'Qual foi a despesa mais tola que já fizeste?',
    'Já te esqueceste de alguém importante num aniversário? Quem?',
    'Qual é o teu sonho mais improvável que ainda manténs?',
];

module.exports = {
    nome: 'verdade',
    descricao: 'Verdade ou desafio: pergunta aleatória',
    categoria: 'diversao',
    aliases: ['truth'],
    exemplo: '!verdade',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const user = msg.pushName || 'Alguém';
        await sock.sendMessage(from, {
            text: `🎯 *VERDADE para ${user}*\n\n${aleatorio(PERGUNTAS)}\n\n(Folga proibida 😄 — usa *!desafio* se preferir aço.)${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
