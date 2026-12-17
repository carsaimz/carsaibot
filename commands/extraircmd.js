/**
 * commands/extraircmd.js - Extrai/baixa o código-fonte de um comando
 *
 * Uso: !extraircmd <nome> [text|arquivo]
 *   - text:    envia o código como mensagem (padrão)
 *   - arquivo: envia o código como documento .js (download)
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const fs = require('fs');
const path = require('path');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "extraircmd",
    descricao: "Extrai código de um comando (text ou arquivo)",
    categoria: "dev",
    aliases: ["vercmd", "codigocmd", "sourcecmd"],
    exemplo: "!extraircmd <nome> [text/arquivo]",
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;

        if (commandArgs.length < 1) {
            return sock.sendMessage(fromJid, {
                text: `📁 *Extrair Código de Comando*\n\n*Uso:* ${'!'}extraircmd [nome] [formato]\n📊 *Formatos:* text, arquivo\n\n📝 *Exemplos:*\n├ ${'!'}extraircmd menu text\n└ ${'!'}extraircmd ping arquivo${footer()}`
            }, { quoted: msg });
        }

        const commandName = commandArgs[0].toLowerCase().replace(/\.js$/, '');

        // Proteção contra path traversal (ex: "../../index")
        if (commandName.includes('/') || commandName.includes('..') || commandName.includes('\\')) {
            return sock.sendMessage(fromJid, { text: `❌ Nome de comando inválido.${footer()}` }, { quoted: msg });
        }

        const formato = commandArgs[1]?.toLowerCase() || 'text';
        const caminhoComando = path.join(__dirname, `${commandName}.js`);

        if (!fs.existsSync(caminhoComando)) {
            return sock.sendMessage(fromJid, { text: `❌ Comando *${commandName}* não encontrado!${footer()}` }, { quoted: msg });
        }

        try {
            const codigo = fs.readFileSync(caminhoComando, 'utf8');

            if (formato === 'arquivo' || formato === 'file' || formato === 'doc') {
                // Enviar como documento (download) para desenvolvedores
                await sock.sendMessage(fromJid, {
                    document: Buffer.from(codigo, 'utf-8'),
                    fileName: `${commandName}.js`,
                    mimetype: 'application/javascript',
                    caption: `📁 *Código do comando:* ${commandName}.js\n📊 *Tamanho:* ${codigo.length} caracteres${footer()}`
                }, { quoted: msg });
            } else {
                // Enviar como texto (divide se muito longo)
                const limite = 3000;
                if (codigo.length > limite) {
                    const totalPartes = Math.ceil(codigo.length / limite);
                    for (let i = 0; i < totalPartes; i++) {
                        const parte = codigo.substring(i * limite, (i + 1) * limite);
                        await sock.sendMessage(fromJid, {
                            text: `📝 *Código de ${commandName}.js (${i + 1}/${totalPartes})*\n\n\`\`\`javascript\n${parte}\n\`\`\`${footer()}`
                        }, { quoted: msg });
                    }
                } else {
                    await sock.sendMessage(fromJid, {
                        text: `📝 *Código de ${commandName}.js*\n\n\`\`\`javascript\n${codigo}\n\`\`\`\n📊 *Tamanho:* ${codigo.length} caracteres${footer()}`
                    }, { quoted: msg });
                }
            }
        } catch (error) {
            await sock.sendMessage(fromJid, {
                text: `❌ Erro ao extrair código: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
