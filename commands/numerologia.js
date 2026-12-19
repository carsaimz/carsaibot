/**
 * commands/numerologia.js - Número da vida (numerologia clássica)
 *
 * Uso: !numerologia 1994-05-23   (data de nascimento AAAA-MM-DD)
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const SIGNIFICADOS = {
    1: 'Líder — iniciativa e independência. Comece o que ninguém começa.',
    2: 'Mediador — cooperação e sensibilidade. Anda bem em pares.',
    3: 'Comunicador — criatividade e alegria. Ensina e escreve.',
    4: 'Construtor — ordem e trabalho. Sistemas são o teu dom.',
    5: 'Aventureiro — liberdade e mudança. Aprende viajando.',
    6: 'Protetor — família e cuidado. O lar floresce contigo.',
    7: 'Analista — introspeção e estudo. Silêncio é o teu combustível.',
    8: 'Executivo — poder e justiça. Gestiona com ética.',
    9: 'Humanitário — compaixão e serviço. Dá o que gostarias de receber.',
};

function reduzir(n) {
    while (n > 9) n = String(n).split('').reduce((s, d) => s + Number(d), 0);
    return n;
}

module.exports = {
    nome: 'numerologia',
    descricao: 'Número da vida pela data de nascimento (AAA-MM-DD)',
    categoria: 'diversao',
    aliases: ['numerologiavida', 'numerolife'],
    exemplo: '!numerologia 1994-05-23',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const data = (args[0] || '').replace(/\D/g, '');
        if (data.length !== 8) {
            return sock.sendMessage(from, {
                text: `🔢 *Numerologia*\n\nUso: *!numerologia AAAA-MM-DD*\nEx: !numerologia 1994-05-23${footer()}`
            }, { quoted: msg });
        }
        const soma = data.split('').reduce((s, d) => s + Number(d), 0);
        const numero = reduzir(soma);
        await sock.sendMessage(from, {
            text: `🔢 *Número da vida: ${numero}*\n\nSoma da data: ${soma} → reduzido: ${numero}\n\n✨ ${SIGNIFICADOS[numero] || ''}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
