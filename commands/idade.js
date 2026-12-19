/**
 * commands/idade.js - Calcula idade exata pela data de nascimento
 *
 * Uso: !idade 1994-05-23
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'idade',
    descricao: 'Idade exata (anos, meses, dias) pela data de nascimento',
    categoria: 'utilidades',
    aliases: ['idade exata', 'age'],
    exemplo: '!idade 1994-05-23',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const nasc = new Date(args[0] || '');
        if (isNaN(nasc.getTime()) || nasc > new Date()) {
            return sock.sendMessage(from, {
                text: `🎂 *Idade exata*\n\nUso: *!idade AAAA-MM-DD*\nEx: !idade 1994-05-23${footer()}`
            }, { quoted: msg });
        }
        const hoje = new Date();
        let anos = hoje.getFullYear() - nasc.getFullYear();
        let meses = hoje.getMonth() - nasc.getMonth();
        let dias = hoje.getDate() - nasc.getDate();
        if (dias < 0) { meses--; dias += new Date(hoje.getFullYear(), hoje.getMonth(), 0).getDate(); }
        if (meses < 0) { anos--; meses += 12; }
        const totalDias = Math.floor((hoje - nasc) / 86400000);
        const proximo = new Date(hoje.getFullYear(), nasc.getMonth(), nasc.getDate());
        if (proximo < hoje) proximo.setFullYear(hoje.getFullYear() + 1);
        const falta = Math.ceil((proximo - hoje) / 86400000);
        await sock.sendMessage(from, {
            text: `🎂 *Idade exata*\n\n• ${anos} anos, ${meses} meses e ${dias} dias\n• Total: *${totalDias.toLocaleString('pt-PT')} dias* de vida\n• Próximo aniversário: em *${falta} dias*${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
