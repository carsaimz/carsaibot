/**
 * commands/desafio.js - Verdade ou desafio: só "Desafio" (ações)
 *
 * Uso: !desafio
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const DESAFIOS = [
    'Envia uma foto do teu ambiente agora (sem arrumar nada!).',
    'Escreve "sou grande, mas humilde" na tua história.',
    'Canta o refrão da tua música favorita em texto — com emoção.',
    'Manda uma mensagem de elogio sincero para 3 pessoas agora.',
    'Diz 5 palavras que rima com "Moçambique" sem pausa.',
    'Muda o nome do teu contacto para "Rei/Queen 👑" por 1 hora.',
    'Envia o teu emoji favorito e explica porquê em 1 frase.',
    'Faz uma piada agora — se ninguém rir, bebe um copo de água.',
    'Conte até 10 em inglês… e depois ao contrário, aqui no chat.',
    'Envia uma frase motivacional tua (sem copiar, senão falhou!).',
    'Responde à última mensagem que recebeste com 3 emojis.',
    'Mostra o nível da tua bateria — quem tiver menos 20% perde.',
    'Diz o alfabeto de trás para frente até 3 erros.',
    'Manda 10 capturas… mentira! Só 1 foto do teu ecrã principal.',
    'Imita um animal famoso em áudio por 3 segundos.',
    'Diz o nome completo de 5 países africanos em 10 segundos.',
    'Envia a última foto que tiraste (sem envergonhar ninguém).',
    'Confessa quantos chats não lidos tens agora.',
    'Faz o som do teu toque de chamada… com a boca.',
    'Diz "obrigado" a alguém que te ajudou esta semana — e prova (print).',
];

module.exports = {
    nome: 'desafio',
    descricao: 'Verdade ou desafio: desafio aleatório',
    categoria: 'diversao',
    aliases: ['dare', 'vdd'],
    exemplo: '!desafio',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const user = msg.pushName || 'Alguém';
        await sock.sendMessage(from, {
            text: `🔥 *DESAFIO para ${user}*\n\n${aleatorio(DESAFIOS)}\n\nCumpre em 2 minutos ou fica com a vergonha eterna 😄${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
