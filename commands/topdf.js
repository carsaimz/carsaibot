/**
 * commands/topdf.js - Converte imagem em documento PDF
 *
 * Gera um PDF real (sem dependências externas) embutindo a imagem JPEG
 * no documento. Responda a uma foto com !topdf.
 *
 * Uso: !topdf (respondendo a uma imagem)
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { footer } = require('../lib/utils');

// Gera um PDF válido com uma imagem JPEG embutida (DCTDecode)
function jpegParaPdf(jpegBuffer, largura, altura) {
    const objetos = [];
    const dataLength = jpegBuffer.length;

    objetos.push(Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'));
    objetos.push(Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
    objetos.push(Buffer.from(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${largura} ${altura}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`
    ));
    objetos.push(Buffer.concat([
        Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${largura} /Height ${altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${dataLength} >>\nstream\n`),
        jpegBuffer,
        Buffer.from('\nendstream')
    ]));
    objetos.push(Buffer.from(
        `<< /Length ${largura * altura / 16 + 80} >>\nstream\nq ${largura} 0 0 ${altura} 0 0 cm /Im0 Do Q\nendstream`
    ));

    let pdf = Buffer.from('%PDF-1.4\n');
    const offsets = [];

    objetos.forEach((obj, i) => {
        offsets.push(pdf.length);
        pdf = Buffer.concat([pdf, Buffer.from(`${i + 1} 0 obj\n`), obj, Buffer.from('\nendobj\n')]);
    });

    const xrefStart = pdf.length;
    let xref = `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) {
        xref += `${String(off).padStart(10, '0')} 00000 n \n`;
    }
    pdf = Buffer.concat([pdf, Buffer.from(xref), Buffer.from(
        `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
    )]);

    return pdf;
}

// Lê dimensões JPEG do marcador SOF
function jpegDimensoes(buffer) {
    let i = 2;
    while (i < buffer.length - 8) {
        if (buffer[i] !== 0xFF) { i++; continue; }
        const marker = buffer[i + 1];
        if (marker >= 0xC0 && marker <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(marker)) {
            const altura = buffer.readUInt16BE(i + 5);
            const largura = buffer.readUInt16BE(i + 7);
            return { largura, altura };
        }
        i += 2 + buffer.readUInt16BE(i + 2);
    }
    return null;
}

module.exports = {
    nome: "topdf",
    descricao: "Converte imagem em PDF",
    categoria: "conversao",
    aliases: ["parapdf", "imgpdf", "imagempdf"],
    exemplo: "!topdf (respondendo a uma imagem)",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        const ctx = msg.message?.extendedTextMessage?.contextInfo;
        const imgDireta = msg.message.imageMessage;
        const imgCitada = ctx?.quotedMessage?.imageMessage;

        if (!imgDireta && !imgCitada) {
            return sock.sendMessage(from, {
                text: `📄 *Imagem para PDF*\n\n*Como usar:*\n1. Envie uma foto (JPEG)\n2. Responda à foto com ${'!'}topdf\n\nO bot devolve um documento PDF pronto!${footer()}`
            }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: "📄 Convertendo para PDF... aguarde!" }, { quoted: msg });

        try {
            let mediaMsg = msg;
            if (imgCitada) {
                mediaMsg = {
                    key: { remoteJid: from, fromMe: false, id: ctx.stanzaId || msg.key.id, participant: ctx.participant },
                    message: ctx.quotedMessage
                };
            }

            const media = await downloadMediaMessage(mediaMsg, 'buffer', {});
            if (!media) throw new Error('não consegui baixar a imagem');

            // Verifica se é JPEG (o PDF gerado suporta apenas JPEG/DCTDecode)
            const ehJpeg = media[0] === 0xFF && media[1] === 0xD8;
            if (!ehJpeg) {
                return sock.sendMessage(from, {
                    text: `❌ O arquivo enviado não é JPEG (${media.length} bytes). Envie como *foto normal* (não documento) e tente de novo.${footer()}`
                }, { quoted: msg });
            }

            const dim = jpegDimensoes(media) || { largura: 800, altura: 600 };

            // Dimensiona em pontos (1px = 0.75pt), máx. A4 paisagem/retrato
            const escala = Math.min(595 / dim.largura, 842 / dim.altura, 1) * 2;
            const largura = Math.round(dim.largura * escala);
            const altura = Math.round(dim.altura * escala);

            const pdf = jpegParaPdf(media, largura, altura);

            await sock.sendMessage(from, {
                document: pdf,
                fileName: `carsaibot-${Date.now()}.pdf`,
                mimetype: 'application/pdf',
                caption: `✅ *PDF criado com sucesso!*\n\n📐 Dimensões: ${dim.largura}×${dim.altura}px\n📦 Tamanho: ${(pdf.length / 1024).toFixed(1)} KB${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[TOPDF] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao converter: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
