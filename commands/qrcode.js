const config = require('../configuration');
const QRCode = require('qrcode');

module.exports = {
    nome: "qrcode",
    aliases: ["qr", "gerarqr", "qrgen"],
    descricao: "Gera um QR Code a partir de texto ou URL",
    categoria: "utilidades",
    exemplo: `${config.prefix}qrcode https://exemplo.com`,
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;
        
        if (!commandArgs[0]) {
            return sock.sendMessage(fromJid, { 
                text: `❌ Digite o texto ou URL para o QR Code.\nExemplo: ${config.prefix}qrcode https://google.com`
            }, { quoted: msg });
        }
        
        const text = commandArgs.join(' ').trim();
        
        try {
            const buffer = await QRCode.toBuffer(text, {
                type: 'png',
                width: 512,
                margin: 2,
            });
            
            await sock.sendMessage(fromJid, { 
                image: buffer,
                caption: `📱 *QR Code Gerado*\n\n📝 *Conteúdo:* ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[QRCODE] Erro ao gerar:', error.message);
            await sock.sendMessage(fromJid, {
                text: `❌ Não foi possível gerar o QR Code: ${error.message}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai */
