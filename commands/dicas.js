/**
 * commands/dicas.js - Dicas rápidas (WhatsApp, telemóvel, produtividade)
 *
 * Uso: !dica  (alias !dicas lista tudo)
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const DICAS = [
    '📱 WhatsApp: mantenha pressionada uma mensagem e toque em "Fixar" para guardá-la no topo do chat.',
    '🔋 Bateria: carregar até 80-90% prolonga a vida útil da bateria mais do que sempre chegar a 100%.',
    '🔒 Segurança: ative a verificação em duas etapas no WhatsApp (Configurações > Conta).',
    '💾 Espaço: no WhatsApp, Limpeza de armazenamento apaga vídeos reencaminhados em massa.',
    '🌙 Olhos: modo escuro depois das 20h cansa menos a vista e gasta menos bateria (LCD).',
    '✈️ Voos: faça check-in e baixe o bilhete para o telemóvel antes de sair de casa.',
    '💬 Produtividade: escreva as 3 tarefas mais importantes do dia antes de abrir as redes.',
    '🧠 Estudo: 25 minutos de foco + 5 de pausa (Pomodoro) rende mais que 3h distraído.',
    '🌊 Praia/rio: beba água mesmo sem sede — calor esconde a desidratação.',
    '💸 Poupança: separe 10% de qualquer dinheiro que receber ANTES de gastar.',
    '📡 Internet: reiniciar o router uma vez por semana limpa travamentos de rede.',
    '🔐 Senhas: use frases com símbolos ("Mesa!Chuva#2026") em vez de datas de nascimento.',
    '📷 Foto: limpe a lente com a camisola antes de fotografar — metade da nitidez está aí.',
    '📞 Chamadas: o modo avião desliga e liga de novo resolve 80% das quedas de rede.',
    '🚗 Viagem: água, lanterna e cabo de carregamento são o kit mínimo do carro.',
    '🌧️ Chuvada: não atravesse água corrente acima do tornozelo — correnteza engana.',
    '🛒 Mercado: faça a lista e coma antes de sair — fome custa dinheiro.',
    '📚 Línguas: 10 palavras novas por dia = 3.650 palavras num ano.',
    '⏰ Sono: dormir e acordar a horas parecidas (mesmo fim de semana) melhora a energia.',
    '🤝 Carreira: ajude sem cobrar — a reputação é o CV que não se imprime.',
];

module.exports = {
    nome: 'dica',
    descricao: 'Dica rápida do dia (telemóvel, segurança, vida)',
    categoria: 'diversao',
    aliases: ['dicas', 'tip', 'truque'],
    exemplo: '!dica',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        if ((args[0] || '').toLowerCase() === 'lista') {
            return sock.sendMessage(from, {
                text: `💡 *Todas as dicas (${DICAS.length}):*\n\n${DICAS.join('\n\n')}${footer()}`
            }, { quoted: msg });
        }
        const idx = (args[0] || '').toLowerCase() === 'outra'
            ? Math.floor(Math.random() * DICAS.length)
            : Math.floor(Date.now() / 86400000) % DICAS.length;
        await sock.sendMessage(from, {
            text: `💡 *Dica do dia*\n\n${DICAS[idx]}\n\nOutra: *!dica outra*${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
