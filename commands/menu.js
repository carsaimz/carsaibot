/**
 * commands/menu.js - Menu principal estilizado do CarsaiBot
 *
 * Suporta sub-menus por categoria: !menu download, !menu adm, etc.
 * Inclui números de apoio (e-Mola, M-Pesa, m-Kesh) e créditos CarsaiDev.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const fs = require('fs');
const path = require('path');
const config = require('../configuration');
const { footer, pagamentosText, caixa, caixaMulti, centro, divisor } = require('../lib/utils');
const { sendList, sendImageList } = require('../lib/buttons');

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
                loadedCommands.push(command);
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
        'religiao': { title: '🌙 Fé & Religião', emoji: '🌙' },
        'religião': { title: '🌙 Fé & Religião', emoji: '🌙' },
        'fe': { title: '🌙 Fé & Religião', emoji: '🌙' },
        'ciencia': { title: '🔬 Ciência & Espaço', emoji: '🔬' },
        'esportes': { title: '⚽ Esportes', emoji: '⚽' },
        'saude': { title: '💚 Saúde', emoji: '💚' },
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

    // Hero box aberta, tudo centrado (sem │ nas pontas)
    let text = caixaMulti([
        `🤖 *${config.botName.toUpperCase()}*`,
        format.title.toUpperCase(),
        `👤 ${userName}`,
        `🔧 CarsaiDev • v${config.versao}`,
        `${cmds.length} comando(s) nesta categoria`,
    ]) + `\n\n`;
    for (const cmd of cmds) {
        text += `• ${formatCommand(cmd.nome)} — ${cmd.descricao}\n`;
        // Mostra os apelidos/aliases do comando (máx. 4) — aceitam-se os dois
        if (Array.isArray(cmd.aliases) && cmd.aliases.length > 0) {
            const apelidos = cmd.aliases.slice(0, 4).map(a => formatCommand(a)).join(', ');
            text += `   ↳ também: ${apelidos}\n`;
        }
    }
    text += `\n${divisor()}\n\n`;
    text += centro(`🔙 Menu completo: ${formatCommand('menu')}`) + footer();
    return text;
}

/**
 * Envia a lista de comandos de uma categoria com botões de ação.
 * Inclui atalhos extras para categorias com comandos "estrela" (ex.: animes).
 */
function buildCategoryRows(category, commands) {
    const rows = commands.map(cmd => ({
        id: `cmd:${cmd.nome}`,
        title: `!${cmd.nome}`,
        description: cmd.descricao,
    }));

    // Atalho especial: se a categoria inclui o comando "animes", adiciona um
    // botão que abre direto o catálogo (poupa o usuário digitar "!animes lista").
    if (category === 'download' && commands.some(c => c.nome === 'animes')) {
        rows.unshift({
            id: 'cmd:animes lista',
            title: '📺 Catálogo completo de animes',
            description: 'Abre o catálogo de todos os animes grátis'
        });
    }

    return rows;
}

module.exports = {
    nome: "menu",
    descricao: "Exibe o menu principal (use !menu <categoria>)",
    categoria: "informacao",
    aliases: ["menu2", "help", "ajuda2"],
    executar: async (sock, msg, commandArgs) => {
        const fromJid = msg.key.remoteJid;
        const userName = msg.pushName || "Usuário";

        if ((commandArgs[0] || '').toLowerCase() === 'categorias') {
            const categories = groupCommands(loadedCommands);
            const names = Object.keys(categories).sort();
            const pageSize = 8;
            const totalPages = Math.max(1, Math.ceil(names.length / pageSize));
            const requestedPage = Number.parseInt(commandArgs[1], 10);
            const page = Number.isFinite(requestedPage)
                ? Math.min(Math.max(requestedPage, 1), totalPages)
                : 1;
            const start = (page - 1) * pageSize;
            const rows = names.slice(start, start + pageSize).map(category => {
                const format = formatCategory(category);
                return {
                    id: `cmd:menu ${category}`,
                    title: format.title,
                    description: `${categories[category].length} comandos`,
                };
            });
            if (page > 1) {
                rows.unshift({
                    id: `cmd:menu categorias ${page - 1}`,
                    title: 'Página anterior',
                });
            }
            if (page < totalPages) {
                rows.push({
                    id: `cmd:menu categorias ${page + 1}`,
                    title: 'Próxima página',
                });
            }
            return sendList(
                sock,
                fromJid,
                `📂 *Categorias de comandos* — página ${page}/${totalPages}\nEscolha uma categoria para abrir o respetivo menu.`,
                rows,
                'Ver categorias',
                footer(),
                { quoted: msg }
            );
        }

        // Sub-menu por categoria: !menu download
        if (commandArgs && commandArgs.length > 0) {
            const sub = buildMenuForCategory(userName, commandArgs[0]);
            if (sub) {
                const key = commandArgs[0].toLowerCase();
                const commands = groupCommands(loadedCommands)[key] || [];
                return sendList(
                    sock,
                    fromJid,
                    sub,
                    buildCategoryRows(key, commands),
                    'Abrir comando',
                    footer(),
                    { quoted: msg }
                );
            }
            const categories = groupCommands(loadedCommands);
            const lista = Object.keys(categories).sort().join(', ');
            return sock.sendMessage(fromJid, {
                text: `❌ Categoria "${commandArgs[0]}" não encontrada.\n\n📂 *Categorias disponíveis:*\n${lista}\n\nUse ${formatCommand('menu')} sem argumentos para o menu completo.${footer()}`
            }, { quoted: msg });
        }

        const categories = groupCommands(loadedCommands);
        const sortedCategories = Object.keys(categories).sort();

        // Hero box aberta e centrada (linhas fecham apenas no topo/base)
        let menuText = caixaMulti([
            `🤖 *${config.botName.toUpperCase()}*`,
            `🛠️ Bot WhatsApp Multi-Funcional`,
            `🔧 CarsaiDev • v${config.versao}`,
        ]) + `\n\n`;
        menuText += centro(`👋 Olá, *${userName}*!`) + `\n`;
        menuText += centro(`📌 Prefixo: *${config.prefix}* • ${loadedCommands.length} comandos`) + `\n`;
        menuText += centro(`🗂️ ${sortedCategories.length} categorias • 🕐 ${config.timezone}`) + `\n\n`;

        menuText += caixa('📜 *COMANDOS POR CATEGORIA*') + `\n\n`;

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

        menuText += caixa('📂 *ATALHOS DE CATEGORIA*') + `\n\n`;
        for (const category of sortedCategories) {
            const format = formatCategory(category);
            menuText += `• ${formatCommand(`menu ${category}`)} — ${format.title}\n`;
        }

        menuText += '\n';
        menuText += caixa('💡 *DICAS RÁPIDAS*') + `\n\n`;
        menuText += `• ${formatCommand('menu download')} → só os downloads\n`;
        menuText += `• ${formatCommand('animes')} → catálogo de animes grátis\n`;
        menuText += `• ${formatCommand('ajuda <cmd>')} → ajuda detalhada\n`;
        menuText += `• ${formatCommand('projetos')} → conheça os projetos CarsaiMz\n`;
        menuText += `• Envie imagem/vídeo com legenda *s* → figurinha!\n\n`;
        menuText += pagamentosText();

        // A lista interativa abre ações diretas; se o cliente não a suportar, mostra comandos copiáveis.
        const atalhosMenu = [
            { id: 'cmd:menu categorias 1', title: '📂 Ver categorias', description: 'Abrir lista interativa de categorias' },
            { id: 'cmd:animes', title: '📺 Animes grátis', description: 'Catálogo, busca, episódios e player' },
            { id: 'cmd:projetos', title: '🌐 Os meus projetos', description: 'CarsaiMz, CarsaiDev, LMS e IPT' },
            { id: 'cmd:ping', title: '⚡ Ping do bot', description: 'Verificar se o bot está online' },
            { id: 'cmd:apoiar', title: '💜 Apoiar o bot' },
            { id: 'cmd:painel', title: '🚀 Painel web' },
        ];

        try {
            if (config.logo) {
                const logoPath = path.resolve(__dirname, '..', config.logo);
                const logo = fs.readFileSync(logoPath);
                await sendImageList(sock, fromJid, logo, menuText, atalhosMenu, 'Atalhos do menu', footer(), { quoted: msg });
            } else {
                await sendList(sock, fromJid, menuText, atalhosMenu, 'Atalhos do menu', footer(), { quoted: msg });
            }
        } catch (error) {
            console.error('Erro ao enviar menu:', error.message);
            await sock.sendMessage(fromJid, { text: menuText }, { quoted: msg });
        }
    }
};
/* CarsaiBot - CarsaiDev */
