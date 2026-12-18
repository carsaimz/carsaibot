/**
 * commands/creditos.js - Créditos de desenvolvimento do bot
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const os = require('os');
const config = require('../configuration');
const { footer, caixaMulti } = require('../lib/utils');

module.exports = {
    nome: "creditos",
    descricao: "Mostra os créditos de desenvolvimento",
    categoria: "informacao",
    aliases: ["dev", "desenvolvedor", "maker"],
    exemplo: "!creditos",
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const uptime = Math.floor(process.uptime() / 60);

        const texto = `${caixaMulti([
            `🔧 *CRÉDITOS DE DESENVOLVIMENTO*`,
            `${config.botName} (cbot) v${config.versao}`,
        ])}

👤 *Desenvolvedor:* CarsaiDev
🏢 *Organização:* Carsai Mozambique
🌐 *Site:* ${config.siteOficial}
🔗 *Hub:* ${config.siteSecundario}
📦 *Repositório:* github.com/carsaimz/carsaibot
🚀 *Painel web:* ${config.dashboard.publicUrl}
✉️ *Contacto:* carsaimozambique@gmail.com
🤝 *Suporte:* suporte.carsaimz@gmail.com

🤖 *Bot:* ${config.botName} (cbot) v${config.versao}
📚 *Base:* @whiskeysockets/baileys
⚙️ *Node.js:* ${process.version}
🖥️ *Servidor:* ${os.hostname() || 'wispbyte'}
⏱️ *Online há:* ${uptime} min
📊 *RAM:* ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB usados

💡 *Parte do ecossistema CarsaiMz*
🇲🇿 Feito com dedicação em Moçambique${footer()}`;

        await sock.sendMessage(from, { text: texto }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
