/**
 * commands/signo.js - Signo do zodíaco por data de nascimento
 *
 * Uso: !signo 1994-05-23
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const SIGNOS = [
    ['Capricórnio', 1, 1, 1, 19], ['Aquário', 1, 20, 2, 18], ['Peixes', 2, 19, 3, 20],
    ['Carneiro', 3, 21, 4, 19], ['Touro', 4, 20, 5, 20], ['Gémeos', 5, 21, 6, 20],
    ['Caranguejo', 6, 21, 7, 22], ['Leão', 7, 23, 8, 22], ['Virgem', 8, 23, 9, 22],
    ['Balança', 9, 23, 10, 22], ['Escorpião', 10, 23, 11, 21], ['Sagitário', 11, 22, 12, 21],
    ['Capricórnio', 12, 22, 12, 31],
];

const TRACOS = {
    Capricórnio: 'Ambicioso e paciente — constância vence pressa.',
    Aquário: 'Inovador e livre — a tua ideia é a de amanhã.',
    Peixes: 'Sensível e criativo — a arte é a tua língua.',
    Carneiro: 'Corajoso e direto — começa e o resto se acomoda.',
    Touro: 'Firme e leal — o teu sim é um contrato.',
    Gémeos: 'Curioso e social — duas cabeças no preço de uma.',
    Caranguejo: 'Protetor e afetuoso — o lar é o teu templo.',
    Leão: 'Generoso e brilhante — quando entras, a sala acende.',
    Virgem: 'Detalhista e confiável — encontras o erro ninguém vê.',
    Balança: 'Justo e diplomata — trazes equilíbrio à mesa.',
    Escorpião: 'Intenso e fiel — profundidade é o teu estilo.',
    Sagitário: 'Aventureiro e otimista — o mundo é o teu mapa.',
};

module.exports = {
    nome: 'signo',
    descricao: 'Signo do zodíaco pela data de nascimento (AAAA-MM-DD)',
    categoria: 'diversao',
    aliases: ['zodiaco', 'horoscopo natal'],
    exemplo: '!signo 1994-05-23',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const data = (args[0] || '').replace(/\D/g, '');
        if (data.length !== 8) {
            return sock.sendMessage(from, {
                text: `⭐ *Signo do zodíaco*\n\nUso: *!signo AAAA-MM-DD*\nEx: !signo 1994-05-23${footer()}`
            }, { quoted: msg });
        }
        const mes = Number(data.slice(4, 6)), dia = Number(data.slice(6, 8));
        if (mes < 1 || mes > 12 || dia < 1 || dia > 31) {
            return sock.sendMessage(from, { text: `❌ Data inválida.${footer()}` }, { quoted: msg });
        }
        const signo = SIGNOS.find(([, m1, d1, m2, d2]) =>
            (mes === m1 && dia >= d1) || (mes === m2 && dia <= d2)) || SIGNOS[0];
        await sock.sendMessage(from, {
            text: `⭐ *Signo: ${signo[0]}*\n\n✨ ${TRACOS[signo[0]]}\n\n🔮 Para o dia: use *!horoscopo*${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
