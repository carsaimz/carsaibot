/**
 * commands/dashboard.js - Analíticas do bot no chat (apenas donos)
 *
 * Resumo das mesmas métricas do painel web (carsaibot.freesrv.com):
 *   - Tempo ligado, estado da conexão
 *   - Mensagens recebidas (privado/grupo/canal) e enviadas
 *   - Comandos mais usados
 *   - Erros, memória, canais registados, donos
 *
 * Uso: !dashboard
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const os = require('os');
const config = require('../configuration');
const stats = require('../lib/stats');
const owners = require('../lib/owners');
const channels = require('../lib/channels');
const { footer } = require('../lib/utils');

function formatarDuracao(segundos) {
    const d = Math.floor(segundos / 86400);
    const h = Math.floor((segundos % 86400) / 3600);
    const m = Math.floor((segundos % 3600) / 60);
    const s = Math.floor(segundos % 60);
    const partes = [];
    if (d) partes.push(`${d}d`);
    if (h) partes.push(`${h}h`);
    if (m) partes.push(`${m}m`);
    partes.push(`${s}s`);
    return partes.join(' ');
}

module.exports = {
    nome: "dashboard",
    descricao: "Analíticas completas do bot (apenas donos)",
    categoria: "dono",
    aliases: ["analiticas", "analytics", "estatisticas", "stats"],
    exemplo: "!dashboard",
    executar: async (sock, msg, args, extra) => {
        const from = msg.key.remoteJid;
        const { sender, altSender } = owners.getSenderIdentifiers(msg);

        if (!owners.isOwner(sender, altSender)) {
            return sock.sendMessage(from, { text: `❌ Comando restrito aos donos do bot.${footer()}` }, { quoted: msg });
        }

        try {
            const snap = await stats.getSnapshot();
            const bot = snap.botStatus || {};
            const mem = snap.memory || {};

            let texto = `📊 *DASHBOARD — ${config.botName}*\n\n`;

            // Conexão
            texto += `🔌 *Conexão:* ${bot.status || 'desconhecido'}\n`;
            if (bot.user?.id) texto += `📱 *Ligado como:* +${String(bot.user.id).split(':')[0].split('@')[0]}\n`;
            texto += `⏱️ *Uptime:* ${formatarDuracao(snap.uptimeSec)}\n\n`;

            // Mensagens
            const mi = snap.messagesIn || {};
            texto += `💬 *Mensagens recebidas:* ${snap.totalIn}\n`;
            texto += `   • Privado: ${mi.privado || 0} | Grupos: ${mi.grupo || 0} | Canais: ${mi.canal || 0}\n`;
            texto += `📤 *Mensagens enviadas:* ${snap.messagesOut || 0}\n`;
            texto += `❌ *Erros:* ${snap.errors || 0}\n\n`;

            // Últimas 12h
            const serie = (snap.hourSeries || []).slice(-12);
            const total12 = serie.reduce((a, b) => a + (b.count || 0), 0);
            const pico = serie.reduce((a, b) => ((b.count || 0) > (a.count || 0) ? b : a), serie[0] || { hora: '-', count: 0 });
            texto += `📈 *Últimas 12h:* ${total12} msgs | pico ${pico.count} @ ${pico.hora}\n\n`;

            // Top comandos
            const top = snap.topCommands || [];
            texto += `🏆 *Comandos mais usados:*\n`;
            if (top.length === 0) texto += `   (ainda nenhum comando usado)\n`;
            top.forEach((c, i) => { texto += `   ${i + 1}. !${c.nome} — ${c.count}x\n`; });
            texto += `\n`;

            // Sistema
            texto += `🧠 *Memória:* ${mem.heapUsedMB || 0} MB heap / ${mem.rssMB || 0} MB RSS\n`;
            texto += `⚙️ *Node:* ${snap.nodeVersion} (${snap.platform})\n`;

            // Bot
            texto += `👥 *Donos:* ${owners.getOwners().length}\n`;
            texto += `📢 *Canais registados:* ${channels.lerCanais().length}\n`;
            const totalCmds = extra?.state?.commands?.size || 0;
            texto += `🧩 *Comandos carregados:* ${totalCmds || '—'}\n`;
            texto += `💾 *Servidor:* ${os.hostname() || '-'}\n\n`;

            texto += `🌐 *Painel web:* ${config.dashboard.publicUrl}\n`;
            texto += `_Métricas completas e gráficos no painel (comando !logs para os últimos eventos)._${footer()}`;

            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (e) {
            return sock.sendMessage(from, {
                text: `❌ Erro ao gerar o dashboard: ${e.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
