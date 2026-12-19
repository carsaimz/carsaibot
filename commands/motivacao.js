/**
 * commands/motivacao.js - Frases motivacionais (coleção local, rotação diária)
 *
 * Uso:
 *   !motivacao         — frase do dia
 *   !motivacao outra   — outra frase aleatória
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const FRASES = [
    'Sonhos não têm prazo. Começa hoje o que vais agradecer amanhã.',
    'Disciplina é escolher entre o que queres agora e o que queres mais.',
    'A tua origem não define o teu destino — o teu esforço define o caminho.',
    'Pequenos passos diários vencem grandes promessas de segunda-feira.',
    'O medo avisa, mas não decide. Decide-te tu.',
    'Quem já venceu a preguiça de hoje já ganhou o dia.',
    'Não esperes pela motivação: ela chega a caminho da ação.',
    'Fracassar a aprendê é avançar; desistir é ficar.',
    'Acredita no teu processo, mesmo nos dias silenciosos.',
    'Compara-te a quem eras ontem, não a quem os outros parecem ser hoje.',
    'A sorte é quando a preparação encontra a oportunidade.',
    'Ensina o que sabes: ensinar é a melhor forma de aprender.',
    'Se é difícil para todos, então é uma oportunidade para poucos.',
    'Foco no que controlas: o esforço, a atitude e a próxima hora.',
    'O tempo passa de qualquer forma — gasta-o a construir.',
];

module.exports = {
    nome: 'motivacao',
    descricao: 'Frase motivacional para começar o dia bem',
    categoria: 'diversao',
    aliases: ['motivação', 'frase', 'inspiracao'],
    exemplo: '!motivacao',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const frase = (args[0] || '').toLowerCase() === 'outra'
            ? aleatorio(FRASES)
            : FRASES[Math.floor(Date.now() / 86400000) % FRASES.length];
        await sock.sendMessage(from, {
            text: `🚀 *Motivação*\n\n"${frase}"\n\n💪 *CarsaiBot* — dia bom para ti!${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
