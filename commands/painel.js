/**
 * commands/painel.js - Informação sobre o painel web do bot
 *
 * Mostra o link do dashboard (carsaibot.freesrv.com), o estado atual da
 * conexão e como fazer o pareamento pelo navegador (QR no painel).
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const config = require('../configuration');
const botstate = require('../lib/botstate');
const { footer } = require('../lib/utils');

const STATUS_LABEL = {
    iniciando: 'A iniciar…',
    aguardando_qr: 'Aguardando pareamento (QR pronto no painel)',
    conectando: 'A conectar…',
    conectado: '✅ Conectado',
    reconectando: 'Reconectando…',
    encerrando: 'A encerrar…',
};

module.exports = {
    nome: "painel",
    descricao: "Mostra o link e o estado do painel web (dashboard)",
    categoria: "informacao",
    aliases: ["webpainel", "painelweb", "sitepainel"],
    exemplo: "!painel",
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const b = botstate.getBotState();

        const texto = `🚀 *PAINEL WEB DO BOT*\n\n` +
            `🌐 *Acesso:* ${config.dashboard.publicUrl}\n` +
            `🔑 *Senha:* definida em DASH_PASSWORD (padrão: carsaidev)\n\n` +
            `📊 *O que encontra lá:*\n` +
            `• Analytics: mensagens por hora, comandos mais usados\n` +
            `• Estado da conexão e QR para parear pelo navegador\n` +
            `• Grupos monitorizados e registo de eventos\n` +
            `• Lista completa de comandos com contagem de usos\n\n` +
            `🤖 *Estado atual:* ${STATUS_LABEL[b.status] || b.status}\n` +
            (b.user ? `📱 *Conta:* ${b.user.id.split(':')[0]}\n` : '') +
            `\n🔧 *Desenvolvido por CarsaiDev*\n🌐 ${config.siteOficial} • ${config.siteSecundario}`;

        await sock.sendMessage(from, { text: texto }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
