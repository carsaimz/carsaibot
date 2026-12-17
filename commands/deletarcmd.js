/**
 * commands/deletarcmd.js - Elimina um comando do bot (apenas dono)
 *
 * Cria backup automático antes de eliminar, e remove o comando da memória
 * imediatamente (sem precisar reiniciar o bot).
 *
 * Uso: !deletarcmd <nome>
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const fs = require('fs');
const path = require('path');
const config = require('../configuration');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "deletarcmd",
    descricao: "Elimina um comando do bot (apenas dono)",
    categoria: "dev",
    aliases: ["delcmd", "removercmd", "apagarcmd"],
    exemplo: "!deletarcmd <nome>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const senderNumber = sender.split('@')[0];
        const ownerNumber = String(config.ownerNumber).replace(/[^0-9]/g, '');

        if (senderNumber !== ownerNumber) {
            return sock.sendMessage(from, { text: `❌ Comando restrito ao dono do bot.${footer()}` }, { quoted: msg });
        }

        if (!args.length) {
            return sock.sendMessage(from, {
                text: `🗑️ *Eliminar Comando*\n\n*Uso:* ${'!'}deletarcmd <nome>\n*Exemplo:* ${'!'}deletarcmd teste\n\n⚠️ O arquivo é apagado, mas um backup é guardado em *backup_comandos/*.${footer()}`
            }, { quoted: msg });
        }

        const nome = args[0].toLowerCase().replace(/\.js$/, '');

        // Proteção: não deixar apagar comandos essenciais do sistema
        const protegidos = ['menu', 'ping', 'info', 'ajuda', 'comandos', 'reload', 'creditos'];
        if (protegidos.includes(nome)) {
            return sock.sendMessage(from, {
                text: `🛡️ O comando *${nome}* é essencial e não pode ser eliminado.${footer()}`
            }, { quoted: msg });
        }

        const caminho = path.join(__dirname, `${nome}.js`);
        if (!fs.existsSync(caminho)) {
            return sock.sendMessage(from, { text: `❌ Comando *${nome}* não encontrado (nenhum arquivo ${nome}.js).${footer()}` }, { quoted: msg });
        }

        try {
            // Backup antes de eliminar
            const backupDir = path.join(__dirname, '..', 'backup_comandos');
            if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
            const conteudo = fs.readFileSync(caminho, 'utf8');
            const ts = new Date().toISOString().replace(/[:.]/g, '-');
            fs.writeFileSync(path.join(backupDir, `${nome}-deletado-${ts}.js`), conteudo);

            // Remove da memória primeiro
            try {
                const resolved = require.resolve(caminho);
                delete require.cache[resolved];
            } catch (_) { /* comando pode não estar carregado */ }

            // Elimina o arquivo
            fs.unlinkSync(caminho);

            await sock.sendMessage(from, {
                text: `✅ *Comando eliminado!*\n\n🗑️ Arquivo: ${nome}.js\n💾 Backup salvo em: backup_comandos/${nome}-deletado-${ts}.js\n\n💡 Use *${'!'}reload* para atualizar o menu.${footer()}`
            }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao eliminar comando: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
