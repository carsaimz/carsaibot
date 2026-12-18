/**
 * commands/info.js - Informações do sistema + créditos
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const config = require('../configuration');
const os = require('os');
const { footer, caixaMulti } = require('../lib/utils');

module.exports = {
    nome: "info",
    descricao: "Mostra informações do bot e do sistema",
    categoria: "informacao",
    // "sobre" e "about" agora pertencem ao comando dedicado commands/about.js
    aliases: ["sistema", "infosistema"],
    executar: async (sock, msg) => {
        const fromJid = msg.key.remoteJid;

        const memoriaTotal = Math.round(os.totalmem() / (1024 * 1024));
        const memoriaLivre = Math.round(os.freemem() / (1024 * 1024));
        const memoriaUsada = memoriaTotal - memoriaLivre;
        const usoMemoria = Math.round((memoriaUsada / memoriaTotal) * 100);
        const uptimeMin = Math.round(process.uptime() / 60);

        const infoTexto = `${caixaMulti([
            `🤖 *INFORMAÇÕES DO BOT*`,
            `${config.botName} v${config.versao}`,
        ])}

🔧 *Bot:* ${config.botName} v${config.versao}
👤 *Desenvolvedor:* CarsaiDev
🌐 *Projeto principal:* CarsaiMz — ${config.siteOficial}
🧑‍💻 *Desenvolvimento:* ${config.siteSecundario}
📚 *Projetos:* use ${config.prefix}projetos para conhecer o ecossistema
📦 *GitHub:* github.com/carsaimz/carsaibot
🚀 *Painel:* ${config.dashboard.publicUrl}

💻 *Sistema:*
🖥️ *Plataforma:* ${os.type()} ${os.release()}
📊 *CPU:* ${(os.cpus()[0]?.model || '-').substring(0, 40)}
🎛️ *Núcleos:* ${os.cpus().length}
💾 *Memória:* ${memoriaUsada}MB / ${memoriaTotal}MB (${usoMemoria}%)
⚙️ *Node.js:* ${process.version}
⏱️ *Uptime:* ${uptimeMin} min
🛡️ *Anti-ban:* fila de envio + delays ${(config.messageDelay / 1000).toFixed(1)}-${((config.messageDelay + config.messageJitter) / 1000).toFixed(1)}s com "Digitando"
👥 *Grupos:* só responde onde é admin
📢 *Canais:* funciona em canais/comunidades onde é admin${footer()}`;

        await sock.sendMessage(fromJid, { text: infoTexto }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
