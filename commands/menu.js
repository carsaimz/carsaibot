/**
 * commands/menu.js - Menu principal estilizado do CarsaiBot (cbot)
 *
 * Suporta sub-menus por categoria: !menu download, !menu adm, etc.
 * Inclui números de apoio (e-Mola, M-Pesa, m-Kesh) e créditos CarsaiDev.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const fs = require('fs');
const path = require('path');
const config = require('../configuration');
const { footer, pagamentosText } = require('../lib/utils');
const { sendImageButtons } = require('../lib/buttons');

function formatCommand(command) {
    return `\`${config.prefix}${command}\``;
}

// Carregar todos os comandos do diretório commands/
let loadedCommands = [];
const commandsDir = __dirname;

try {
    const files = fs.readdirSync(commandsDir);
    for (const file of files) {
        if (file === 'menu.js' || file.startsWith('_') || !file.endsWith('.js')) continue;
        try {
            const commandPath = path.join(commandsDir, file);
            let command;
            const resolvedPath = require.resolve(commandPath);
            command = require.cache[resolvedPath]
                ? require.cache[resolvedPath].exports
                : require(commandPath);

            if (command && command.nome && command.descricao && command.executar) {
                if (command.nome.toLowerCase() !== 'contarcmd') {
                    loadedCommands.push(command);
                }
            }
        } catch (error) {
            console.error(`Erro ao carregar comando ${file} no menu:`, error.message);
        }
    }
} catch (error) {
    console.error('Erro ao ler diretório de comandos:', error.message);
}

// O próprio menu entra na lista para aparecer nos contadores
loadedCommands.push({
    nome: "menu",
    descricao: `Exibe este menu (${formatCommand('menu <categoria>')} p/ sub-menu)`,
    categoria: "informacao"
});

// Deduplica por nome (aliases de arquivo não devem repetir)
const seen = new Set();
loadedCommands = loadedCommands.filter(cmd => {
    if (seen.has(cmd.nome)) return false;
    seen.add(cmd.nome);
    return true;
});

// Agrupar comandos por categoria
function groupCommands(commands) {
    const categories = {};
    for (const cmd of commands) {
        const category = (cmd.categoria || 'geral').toLowerCase();
        if (!categories[category]) categories[category] = [];
        categories[category].push(cmd);
    }
    return categories;
}

// Mapear categorias para títulos estilizados
function formatCategory(category) {
    const formats = {
        'download': { title: '📥 Downloads', emoji: '📥' },
        'downloads': { title: '📥 Downloads', emoji: '📥' },
        'grupos': { title: '👥 Grupos & ADM', emoji: '👥' },
        'adm': { title: '👮 Administração', emoji: '👮' },
        'admin': { title: '👮 Administração', emoji: '👮' },
        'utilidades': { title: '🛠️ Utilidades', emoji: '🛠️' },
        'utilitarios': { title: '🛠️ Utilitários', emoji: '🛠️' },
        'multimidia': { title: '🎬 Mídia & Conversão', emoji: '🎬' },
        'midia': { title: '🎬 Mídia', emoji: '🎬' },
        'figurinhas': { title: '🖼️ Figurinhas', emoji: '🖼️' },
        'sticker': { title: '🖼️ Figurinhas', emoji: '🖼️' },
        'informacao': { title: '📊 Informação', emoji: '📊' },
        'info': { title: 'ℹ️ Informação', emoji: 'ℹ️' },
        'musica': { title: '🎵 Música', emoji: '🎵' },
        'pesquisa': { title: '🔍 Pesquisa & APIs', emoji: '🔍' },
        'jogos': { title: '🎯 Jogos', emoji: '🎯' },
        'diversao': { title: '🎮 Diversão', emoji: '🎮' },
        'entretenimento': { title: '🎭 Entretenimento', emoji: '🎭' },
        'economia': { title: '💰 Economia', emoji: '💰' },
        'voz': { title: '🎙️ Voz (TTS/STT)', emoji: '🎙️' },
        'conversao': { title: '🔄 Conversão', emoji: '🔄' },
        'interacao': { title: '💬 Interação', emoji: '💬' },
        'dev': { title: '🧑‍💻 Desenvolvedor', emoji: '🧑‍💻' },
        'dono': { title: '👑 Comandos do Dono', emoji: '👑' },
        'geral': { title: '📌 Geral', emoji: '📌' },
        'nsfw': { title: '🔞 NSFW', emoji: '🔞' }
    };
    return formats[category] || {
        title: `📌 ${category.charAt(0).toUpperCase() + category.slice(1)}`,
        emoji: '📌'
    };
}

function buildMenuForCategory(userName, categoryKey) {
    const categories = groupCommands(loadedCommands);
    const key = categoryKey.toLowerCase();
    const format = formatCategory(key);
    const cmds = categories[key];

    if (!cmds || cmds.length === 0) return null;

    cmds.sort((a, b) => a.nome.localeCompare(b.nome));

    let text = `╔══════════════════════════╗
║ ⚡ *${config.botName.toUpperCase()}* — ${format.title.toUpperCase()}
╚══════════════════════════╝
👤 *Usuário:* ${userName}
🤖 *Versão:* v${config.versao} • 🔧 CarsaiDev
🔢 *Comandos nesta categoria:* ${cmds.length}

`;
    for (const cmd of cmds) {
        text += `├ ${formatCommand(cmd.nome)} — ${cmd.descricao}\n`;
    }
    text += `╰─────────────────╯\n\n`;
    text += `🔙 Menu completo: ${formatCommand('menu')}${footer()}`;
    return text;
}

module.exports = {
    nome: "menu",
    descricao: "Exibe o menu principal (use !menu <categoria>)",
    categoria: "informacao",
    aliases: ["menu2", "help", "ajuda2"],
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;
        const userName = msg.pushName || "Usuário";

        // Sub-menu por categoria: !menu download
        if (commandArgs && commandArgs.length > 0) {
            const sub = buildMenuForCategory(userName, commandArgs[0]);
            if (sub) {
                return sock.sendMessage(fromJid, { text: sub }, { quoted: msg });
            }
            const categories = groupCommands(loadedCommands);
            const lista = Object.keys(categories).sort().join(', ');
            return sock.sendMessage(fromJid, {
                text: `❌ Categoria "${commandArgs[0]}" não encontrada.\n\n📂 *Categorias disponíveis:*\n${lista}\n\nUse ${formatCommand('menu')} sem argumentos para o menu completo.${footer()}`
            }, { quoted: msg });
        }

        const categories = groupCommands(loadedCommands);
        const sortedCategories = Object.keys(categories).sort();

        let menuText = `╔══════════════════════════════════╗
║  ⚡ *${config.botName.toUpperCase()}* ⚡ (cbot)
║  🛠️  Bot WhatsApp Multi-Funcional
║  🔧 By CarsaiDev • v${config.versao}
╚══════════════════════════════════╝

👤 *Olá, ${userName}!*
🤖 *Prefixo:* ${config.prefix}
📦 *Total de comandos:* ${loadedCommands.length}
🗂️ *Categorias:* ${sortedCategories.length}
🕐 *Fuso:* ${config.timezone}

╭─────────────────────────────╮
│ 📜 *COMANDOS POR CATEGORIA* │
╰─────────────────────────────╯

`;

        for (const category of sortedCategories) {
            const format = formatCategory(category);
            const categoryCommands = categories[category];
            categoryCommands.sort((a, b) => a.nome.localeCompare(b.nome));

            menuText += `*${format.title}* (${categoryCommands.length}):\n`;
            for (const cmd of categoryCommands) {
                menuText += `  • ${formatCommand(cmd.nome)} — ${cmd.descricao}\n`;
            }
            menuText += `\n`;
        }

        menuText += `╭─────────────────────────────╮
│ 📂 *ATALHOS DE CATEGORIA*   │
╰─────────────────────────────╯
`;
        for (const category of sortedCategories) {
            const format = formatCategory(category);
            menuText += `• ${formatCommand(`menu ${category}`)} — ${format.title}\n`;
        }

        menuText += '\n';
        menuText += `╭─────────────────────────────╮
│ 💡 *DICAS RÁPIDAS*          │
╰─────────────────────────────╯
• ${formatCommand('menu download')} → só os downloads
• ${formatCommand('ajuda <cmd>')} → ajuda detalhada
• Envie imagem/vídeo com legenda *s* → figurinha!

`;
        menuText += pagamentosText();

        // Botões de atalho (nativos -> clássicos -> texto, com fallback automático)
        const botoesMenu = [
            { id: 'cmd:ping', label: '⚡ Ping do bot' },
            { id: 'cmd:menu download', label: '📥 Downloads' },
            { id: 'cmd:menu utilidades', label: '🛠️ Utilidades' },
            { id: 'cmd:apoiar', label: '💜 Apoiar o bot' },
            { id: 'cmd:painel', label: '🚀 Painel web' },
        ];

        try {
            if (config.logo) {
                // Um só envio: imagem + caption + botões (quando suportado)
                await sendImageButtons(sock, fromJid, { url: config.logo }, menuText, botoesMenu);
            } else {
                const { sendButtons } = require('../lib/buttons');
                await sendButtons(sock, fromJid, menuText, botoesMenu);
            }
        } catch (error) {
            console.error('Erro ao enviar menu:', error.message);
            await sock.sendMessage(fromJid, { text: menuText }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
