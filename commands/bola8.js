/**
 * commands/bola8.js - Bola mágica 8 (respostas misteriosas)
 *
 * Uso: !bola8 <pergunta>
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const RESPOSTAS = [
    'Com certeza! ✅', 'Sem dúvida nenhuma.', 'Sim, sem hesitar.', 'Tudo indica que sim. 🔮',
    'Os sinais dizem que sim.', 'Muito provável.', 'Talvez… quem sabe? 🤔', 'A resposta é nebulosa.',
    'Pergunta de novo mais tarde.', 'Melhor não contar com isso.', 'Não posso dizer agora.',
    'Não conta com isso. ❌', 'A minha resposta é não.', 'As fontes dizem que não.',
    'Parece que não.', 'Muito duvidoso.', 'Concentra-te e pergunta outra vez.',
    'Depende de ti mais do que do destino.', 'O destino diz: foca-te e verás.',
    'Absolutamente! 🌟',
];

module.exports = {
    nome: 'bola8',
    descricao: 'Bola mágica 8: resposta misteriosa à tua pergunta',
    categoria: 'diversao',
    aliases: ['bola 8', 'bola8magica', '8ball', 'magic8'],
    exemplo: '!bola8 vou passar o exame?',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const pergunta = args.join(' ');
        if (!pergunta) {
            return sock.sendMessage(from, {
                text: `🔮 *Bola Mágica 8*\n\nFaz uma pergunta:\nEx: *!bola8 vou ter sorte hoje?*${footer()}`
            }, { quoted: msg });
        }
        await sock.sendMessage(from, {
            text: `🔮 *Pergunta:* ${pergunta}\n\n🎱 *Resposta:* ${aleatorio(RESPOSTAS)}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
