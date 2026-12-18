/**
 * Gera uma imagem a partir de uma descrição usando o serviço Realistic AI.
 */
const axios = require('axios');
const config = require('../configuration');
const { footer } = require('../lib/utils');

const STYLES = {
    photorealistic: 'imagem de estilo fotorrealista',
    cinematic: 'imagem em estilo cinematográfico',
    hyperreal: 'imagem de estilo hiper-realista',
    portrait: 'imagem em estilo retrato'
};

const RESOLUTIONS = {
    '512x512': { width: 512, height: 512 },
    '768x768': { width: 768, height: 768 },
    '1024x1024': { width: 1024, height: 1024 },
    '1920x1080': { width: 1920, height: 1080 }
};

function formatCommand(command) {
    return `\`${config.prefix}${command}\``;
}

module.exports = {
    nome: 'imgia',
    descricao: 'Gera uma imagem com inteligência artificial',
    categoria: 'multimidia',
    aliases: ['imagia', 'gerarimagem'],
    exemplo: `${config.prefix}imgia um pôr do sol cinematográfico`,
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        if (!args.length) {
            return sock.sendMessage(from, {
                text: `🎨 *Gerador de imagens IA*\n\n📌 *Uso:* ${formatCommand('imgia <descrição> [estilo] [resolução]')}\n\n` +
                    `🖌️ *Estilos:* ${Object.keys(STYLES).join(', ')}\n` +
                    `📐 *Resoluções:* ${Object.keys(RESOLUTIONS).join(', ')}\n\n` +
                    `💡 *Exemplo:* ${formatCommand('imgia uma cidade futurista cinematic 1024x1024')}${footer()}`
            }, { quoted: msg });
        }

        const promptParts = [...args];
        let resolution = '768x768';
        let style = 'photorealistic';
        const requestedResolution = promptParts[promptParts.length - 1]?.toLowerCase();
        if (RESOLUTIONS[requestedResolution]) {
            resolution = requestedResolution;
            promptParts.pop();
        }
        const requestedStyle = promptParts[promptParts.length - 1]?.toLowerCase();
        if (STYLES[requestedStyle]) {
            style = requestedStyle;
            promptParts.pop();
        }
        const prompt = promptParts.join(' ').trim();
        if (!prompt) {
            return sock.sendMessage(from, {
                text: `❌ Escreva uma descrição para a imagem.${footer()}`
            }, { quoted: msg });
        }

        await sock.sendMessage(from, {
            text: `🎨 Criando a imagem... isso pode levar alguns instantes.${footer()}`
        }, { quoted: msg });

        try {
            const form = new FormData();
            form.append('action', 'generate_realistic_ai_image');
            form.append('prompt', `${STYLES[style]}: ${prompt}`);
            form.append('seed', String(Math.floor(Math.random() * 100000)));
            form.append('width', String(RESOLUTIONS[resolution].width));
            form.append('height', String(RESOLUTIONS[resolution].height));

            const { data } = await axios.post(
                'https://realisticaiimagegenerator.com/wp-admin/admin-ajax.php',
                form,
                {
                    headers: {
                        origin: 'https://realisticaiimagegenerator.com',
                        referer: 'https://realisticaiimagegenerator.com/',
                        accept: '*/*'
                    },
                    timeout: 120000,
                    maxBodyLength: 2 * 1024 * 1024
                }
            );

            const imageUrl = data?.data?.imageUrl;
            if (!data?.success || !imageUrl || new URL(imageUrl).protocol !== 'https:') {
                throw new Error(data?.data?.message || 'o serviço não devolveu uma imagem');
            }

            await sock.sendMessage(from, {
                image: { url: imageUrl },
                caption: `🎨 *Imagem criada com IA*\n\n📝 ${prompt}\n🖌️ Estilo: ${style}\n📐 ${resolution}${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[IMGIA] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Não foi possível gerar a imagem: ${error.message}.${footer()}`
            }, { quoted: msg });
        }
    }
};
