/**
 * commands/lembrete.js - Lembretes privados com o bot
 *
 * Uso: !lembrete <minutos> <texto>
 * Ex.: !lembrete 30 Reuniao com a equipa
 *
 * O lembrete vive em memória (enquanto o bot estiver ligado).
 * Máximo: 24 horas. 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');

const MAX_MINUTOS = 24 * 60;

module.exports = {
    nome: "lembrete",
    descricao: "Cria um lembrete (minutos + texto) neste chat",
    categoria: "utilidades",
    aliases: ["lembreter", "reminder", "lembrar"],
    exemplo: "!lembrete 30 Beber agua",
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;

        if (commandArgs.length < 2 || isNaN(Number(commandArgs[0]))) {
            return sock.sendMessage(from, {
                text: `⏰ *Como usar o lembrete*\n\n• !lembrete <minutos> <texto>\n\n*Exemplos:*\n• !lembrete 30 Reunião com a equipa\n• !lembrete 120 Estudar para o teste\n\n⏱️ Máximo: ${MAX_MINUTOS / 60} horas.${footer()}`
            }, { quoted: msg });
        }

        const minutos = Number(commandArgs[0]);
        const texto = commandArgs.slice(1).join(' ');

        if (minutos <= 0 || minutos > MAX_MINUTOS) {
            return sock.sendMessage(from, {
                text: `❌ Os minutos devem estar entre 1 e ${MAX_MINUTOS} (24 horas).${footer()}`
            }, { quoted: msg });
        }

        await sock.sendMessage(from, {
            text: `⏰ *Lembrete criado!*\n\n📝 ${texto}\n⏱️ Vou avisar em *${minutos} minuto(s)* (às ${new Date(Date.now() + minutos * 60000).toLocaleTimeString('pt', { hour: '2-digit', minute: '2-digit' })}).\n\n⚠️ Nota: se o bot reiniciar antes, o lembrete perde-se.${footer()}`
        }, { quoted: msg });

        setTimeout(() => {
            sock.sendMessage(from, {
                text: `🔔 *LEMBRETE!*\n\n📝 ${texto}\n\n_Este é o lembrete que pediu há ${minutos} minuto(s)._${footer()}`
            }).catch(() => {});
        }, minutos * 60000);
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
