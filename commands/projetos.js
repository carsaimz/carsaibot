/**
 * Apresenta os projetos do ecossistema CarsaiMz.
 */
const fs = require('fs');
const path = require('path');
const config = require('../configuration');
const { footer, caixa } = require('../lib/utils');
const { sendList } = require('../lib/buttons');

const ROOT = path.join(__dirname, '..');
const PROJECTS = [
    {
        id: 'carsaimz',
        aliases: ['mz', 'principal'],
        name: 'CarsaiMz',
        description: 'Projeto principal e portal de entrada para o ecossistema CarsaiMz.',
        url: 'https://carsaimz.vercel.app',
        image: 'carsaimz.png',
        mimetype: 'image/png'
    },
    {
        id: 'carsaidev',
        aliases: ['dev', 'desenvolvimento'],
        name: 'CarsaiDev',
        description: 'Desenvolvimento web, programação e criação de soluções digitais.',
        url: 'https://carsaidev.vercel.app',
        image: 'assets/projects/carsaidev.svg',
        mimetype: 'image/svg+xml'
    },
    {
        id: 'carsailms',
        aliases: ['lms', 'cursos'],
        name: 'Carsai LMS',
        description: 'Plataforma de cursos online e aprendizagem digital.',
        url: 'https://carsailms.vercel.app',
        image: 'assets/projects/carsailms.svg',
        mimetype: 'image/svg+xml'
    },
    {
        id: 'carsaiipt',
        aliases: ['ipt', 'ingles', 'inglês'],
        name: 'Carsai IPT',
        description: 'Programa dedicado ao ensino e à prática da língua inglesa.',
        url: 'https://carsaiipt.vercel.app',
        image: 'assets/projects/carsaiipt.svg',
        mimetype: 'image/svg+xml'
    }
];

function formatCommand(command) {
    return `\`${config.prefix}${command}\``;
}

function formatProject(project) {
    return `✨ *${project.name}*\n${project.description}\n🌐 ${project.url}`;
}

module.exports = {
    nome: 'projetos',
    descricao: 'Apresenta os projetos do ecossistema CarsaiMz',
    categoria: 'informacao',
    aliases: ['projectos', 'projects', 'project'],
    exemplo: `${config.prefix}projetos carsailms`,
    executar: async (sock, msg, commandArgs = []) => {
        const from = msg.key.remoteJid;
        const selector = commandArgs.join('').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (selector === 'bot' || selector === 'carsaibot') {
            try {
                const logo = fs.readFileSync(path.join(ROOT, config.botLogo));
                return sock.sendMessage(from, {
                    document: logo,
                    mimetype: 'image/svg+xml',
                    fileName: 'carsaibot.svg',
                    caption: `🤖 *Logo CarsaiBot*\nAssistente WhatsApp do ecossistema CarsaiMz.${footer()}`
                }, { quoted: msg });
            } catch (error) {
                console.error('[PROJETOS] Falha ao carregar o logo do bot:', error.message);
                return sock.sendMessage(from, {
                    text: `❌ Não foi possível enviar o logo CarsaiBot: ${error.message}.${footer()}`
                }, { quoted: msg });
            }
        }

        const project = PROJECTS.find(item =>
            [item.id, ...item.aliases].some(alias => alias.toLowerCase().replace(/[^a-z0-9]/g, '') === selector)
        );

        if (selector && !project) {
            const names = PROJECTS.map(item => item.id).join(', ');
            return sock.sendMessage(from, {
                text: `❌ Projeto não encontrado.\n\n📂 *Opções:* ${names}\n💡 Use ${formatCommand('projetos')} para ver todos.${footer()}`
            }, { quoted: msg });
        }

        if (project) {
            const imagePath = path.join(ROOT, project.image);
            try {
                const image = fs.readFileSync(imagePath);
                const caption = `${formatProject(project)}${footer()}`;
                if (project.mimetype === 'image/png') {
                    return sock.sendMessage(from, {
                        image,
                        caption
                    }, { quoted: msg });
                }
                return sock.sendMessage(from, {
                    document: image,
                    mimetype: project.mimetype,
                    fileName: `${project.id}.svg`,
                    caption
                }, { quoted: msg });
            } catch (error) {
                console.error('[PROJETOS] Falha ao carregar imagem:', error.message);
                return sock.sendMessage(from, {
                    text: `❌ Não foi possível enviar a imagem do projeto ${project.name}: ${error.message}.${footer()}`
                }, { quoted: msg });
            }
        }

        const catalog = PROJECTS.map(formatProject).join('\n\n');
        const text = `${caixa('🌐 *PROJETOS CARSAIMZ*')}\n\n${catalog}\n\n` +
            `🖼️ Para receber um logótipo, use ${formatCommand('projetos <nome>')}.\n` +
            `Exemplos: ${formatCommand('projetos carsailms')} • ${formatCommand('projetos bot')}${footer()}`;
        await sock.sendMessage(from, { text }, { quoted: msg });

        try {
            const gallery = fs.readFileSync(path.join(ROOT, 'assets/projects/catalogo.svg'));
            await sock.sendMessage(from, {
                document: gallery,
                mimetype: 'image/svg+xml',
                fileName: 'projetos-carsaimz.svg',
                caption: '🖼️ Galeria visual dos projetos CarsaiMz'
            }, { quoted: msg });
        } catch (error) {
            console.error('[PROJETOS] Falha ao carregar catálogo:', error.message);
            await sock.sendMessage(from, {
                text: `⚠️ A lista de projetos foi enviada, mas não consegui anexar a galeria: ${error.message}.${footer()}`
            }, { quoted: msg });
        }

        const options = PROJECTS.map(item => ({
            id: `cmd:projetos ${item.id}`,
            title: item.name,
            description: item.description,
        }));
        options.push({
            id: 'cmd:projetos bot',
            title: 'CarsaiBot',
            description: 'Assistente WhatsApp do ecossistema CarsaiMz.',
        });
        await sendList(
            sock,
            from,
            'Escolha um projeto para receber o respetivo logótipo:',
            options,
            'Escolher projeto',
            footer(),
            { quoted: msg }
        );
    }
};
