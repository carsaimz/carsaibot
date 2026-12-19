/**
 * commands/contato.js - Contactos de apoio do CarsaiBot (pagamentos e suporte)
 *
 * Uso: !contato
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer, pagamentosText } = require('../lib/utils');
const config = require('../configuration');

module.exports = {
    nome: 'contato',
    descricao: 'Contactos de suporte e pagamentos do CarsaiBot',
    categoria: 'utilidades',
    aliases: ['contactos', 'falarcomdono'],
    exemplo: '!contato',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        await sock.sendMessage(from, {
            text: `📇 *Contactos CarsaiBot*\n\n${pagamentosText()}\n\n🌐 Site: ${config.siteOficial}\n🔗 Hub: ${config.siteSecundario}\n👤 Criador: CarsaiDev (Carimo Saide)${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
