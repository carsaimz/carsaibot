/**
 * commands/nunca.js - "Eu nunca…" (jogo de grupo)
 *
 * Uso: !nunca
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const FRASES = [
    '…eu nunca dormi com o telemóvel a cair na cara. 😅',
    '…eu nunca comi arroz com feijão ao pequeno-almoço.',
    '…eu nunca respondi "estou a caminho" ainda na cama.',
    '…eu nunca cantei no duche com o microfone de champô.',
    '…eu nunca disse "só 5 minutos" e fiquei 2 horas.',
    '…eu nunca fingi que estava a ouvir enquanto via o tempo passar.',
    '…eu nunca mandei print para o chat errado.',
    '…eu nunca guardei comida no bolso para mais tarde.',
    '…eu nunca corri atrás de um chapéu levado pelo vento.',
    '…eu nunca usei calcinha/meia furada por preguiça de lavar.',
    '…eu nunca dei bom dia a alguém e não me lembrei do nome.',
    '…eu nunca saí de casa e voltei 3 vezes por esquecimento.',
    '…eu nunca testei se o ferro está quente com a mão.',
    '…eu nunca disse "ultima mensagem, depois durmo" às 3h.',
    '…eu nunca neguei ter comida escondida no quarto.',
    '…eu nunca pratiquei uma conversa difícil no espelho.',
    '…eu nunca ri de piada no chat sem entender a piada.',
    '…eu nunca prometi fazer exercício e desisti no mesmo dia.',
    '…eu nunca mandei áudio de 10 minutos e pedi desculpa depois.',
    '…eu nunca li o regulamento todo antes de aceitar.',
];

module.exports = {
    nome: 'nunca',
    descricao: 'Jogo "Eu nunca…" para revelar segredos (brincadeira)',
    categoria: 'diversao',
    aliases: ['eununca', 'i never'],
    exemplo: '!nunca',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        await sock.sendMessage(from, {
            text: `🙋 *EU NUNCA…*\n\n${aleatorio(FRASES)}\n\nQuem JÁ fez, marca com ✋ no chat!${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
