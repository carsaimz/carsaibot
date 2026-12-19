/**
 * commands/agua.js - Quanta água deves beber por dia
 *
 * Uso: !agua <peso kg>   ex: !agua 65
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'agua',
    descricao: 'Calcula a quantidade de água recomendada por dia',
    categoria: 'saude',
    aliases: ['hidratacao', 'beber agua'],
    exemplo: '!agua 65',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const peso = Number(args[0]);
        if (!peso || peso < 10 || peso > 300) {
            return sock.sendMessage(from, {
                text: `💧 *Hidratação diária*\n\nUso: *!agua <peso kg>*\nEx: !agua 65\n\nRegra prática: ~35 ml por kg de peso (mais em calor ou exercício).${footer()}`
            }, { quoted: msg });
        }
        const ml = Math.round(peso * 35);
        const copos = Math.round(ml / 250);
        await sock.sendMessage(from, {
            text: `💧 *Hidratação para ${peso} kg*\n\n• Meta diária: *${(ml / 1000).toFixed(1)} litros* (~${ml} ml)\n• Isso são ~*${copos} copos* de 250 ml\n\n☀️ Dia quente ou exercício? Aumenta ~20%.\n💡 Truque: um copo ao acordar e um antes de cada refeição.${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
