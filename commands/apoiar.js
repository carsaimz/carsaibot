/**
 * commands/apoiar.js - Mostra as formas de apoiar o bot
 *
 * Números oficiais de apoio/pagamento do CarsaiBot:
 *  - e-Mola: 874512581 (Carimo)
 *  - M-Pesa: 847545020 (CARIMO)
 *  - m-Kesh: 835020143 (Carimo)
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { pagamentosText, footer } = require('../lib/utils');

module.exports = {
    nome: "apoiar",
    descricao: "Mostra os números de apoio do bot",
    categoria: "informacao",
    aliases: ["doar", "pagamento", "pagamentos", "apoio", "donate"],
    exemplo: "!apoiar",
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;

        const texto = `🤝 *APOIE O ${'CARSAIBOT'}* 🤝

O bot é gratuito e mantido com esforço próprio.
Sua contribuição ajuda nos custos de servidor!

${pagamentosText().replace('💸 *Formas de Apoio & Pagamento*\n\n', '')}

💡 Após enviar por qualquer um destes números,
envie o comprovante ao dono para confirmar. Chave: *${'874512581'}* (e-Mola).${footer()}`;

        await sock.sendMessage(from, { text: texto }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
