/**
 * commands/logs.js - Últimos eventos/logs do bot no chat (apenas donos)
 *
 * Mostra o ring buffer de eventos (o mesmo do painel web):
 *   !logs          -> últimos 20 eventos
 *   !logs 50       -> últimos 50 eventos
 *   !logs erro     -> só erros/warnings
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const stats = require('../lib/stats');
const owners = require('../lib/owners');
const { footer } = require('../lib/utils');

const ICONE = { info: 'ℹ️', warning: '⚠️', error: '❌', success: '✅' };

module.exports = {
    nome: "logs",
    descricao: "Mostra os últimos eventos/logs do bot (apenas donos)",
    categoria: "dono",
    aliases: ["log", "eventos", "registo"],
    exemplo: "!logs 30",
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;
        const { sender, altSender } = owners.getSenderIdentifiers(msg);

        if (!owners.isOwner(sender, altSender)) {
            return sock.sendMessage(from, { text: `❌ Comando restrito aos donos do bot.${footer()}` }, { quoted: msg });
        }

        const filtro = (commandArgs[0] || '').toLowerCase();
        let limite = 20;
        let soErros = false;

        if (filtro) {
            if (/^\d+$/.test(filtro)) {
                limite = Math.min(parseInt(filtro, 10), 60);
            } else if (['erro', 'erros', 'error', 'problemas'].includes(filtro)) {
                soErros = true;
                limite = 30;
            }
        }

        try {
            let logs = stats.getLogs(250); // pega mais para poder filtrar
            if (soErros) logs = logs.filter(l => l.level === 'error' || l.level === 'warning');
            logs = logs.slice(-limite);

            if (logs.length === 0) {
                return sock.sendMessage(from, {
                    text: `📭 Nenhum evento registado ainda ${soErros ? '(sem erros/warnings) ' : ''}— o bot está em paz! 😌${footer()}`
                }, { quoted: msg });
            }

            let texto = `📋 *Últimos ${logs.length} eventos* ${soErros ? '(só erros/avisos)' : ''}\n\n`;
            for (const l of logs) {
                const hora = new Date(l.t).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                texto += `${ICONE[l.level] || '•'} \`${hora}\` ${l.text}\n`;
            }
            texto += `\n_Ring buffer em memória (reinício limpa). Painel web mostra ao vivo._${footer()}`;

            return sock.sendMessage(from, { text: texto.slice(0, 6000) }, { quoted: msg });
        } catch (e) {
            return sock.sendMessage(from, {
                text: `❌ Erro ao ler logs: ${e.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
