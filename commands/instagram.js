/**
 * commands/instagram.js - Download de fotos e vídeos do Instagram
 *
 * Usa a GraphQL API pública do Instagram (X-IG-App-ID público).
 * Corrige o crash do !download ao receber links do Instagram.
 *
 * Uso: !instagram <link>
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

module.exports = {
    nome: "instagram",
    descricao: "Baixa foto/vídeo do Instagram",
    categoria: "download",
    aliases: ["ig", "insta"],
    exemplo: "!instagram <link>",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args[0]) {
            return sock.sendMessage(from, {
                text: `📸 *Download Instagram*\n\n*Uso:* ${'!'}instagram <link>\n\n*Suporta:*\n├ Fotos (posts)\n├ Vídeos (reels e feed)\n└ Carrosséis (primeira mídia)\n\n*Exemplo:*\n!instagram https://www.instagram.com/reel/xxxxx/${footer()}`
            }, { quoted: msg });
        }

        let url = args[0].trim();
        if (!url.startsWith('http')) url = 'https://' + url;
        if (!url.includes('instagram.com')) {
            return sock.sendMessage(from, { text: `❌ Isso não parece um link do Instagram.${footer()}` }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: "📸 Processando link do Instagram... aguarde!" }, { quoted: msg });

        try {
            const resp = await axios.post(
                'https://www.instagram.com/api/graphql',
                new URLSearchParams({
                    variables: JSON.stringify({ shortcode: url.split(/\/(p|reel|reels|tv)\//)[2] || url.split('/').pop() }),
                    doc_id: '1001590184868044'
                }).toString(),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'X-IG-App-ID': '936619743392459',
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
                        'X-FB-LSD': 'AVqbxe3J_YA'
                    },
                    timeout: 25000
                }
            );

            const data = resp.data?.data?.xdt_shortcode_media;
            if (!data) {
                return sock.sendMessage(from, {
                    text: `❌ Não encontrei mídia neste link. O post pode ser privado ou o link inválido.${footer()}`
                }, { quoted: msg });
            }

            const autor = data.owner?.username || 'instagram';
            const legenda = data.edge_media_to_caption?.edges?.[0]?.node?.text || '';

            // vídeo
            if (data.is_video && data.video_url) {
                await sock.sendMessage(from, {
                    video: { url: data.video_url },
                    caption: `✅ *Instagram Download*\n👤 @${autor}\n📝 ${legenda.substring(0, 150)}${footer()}`
                }, { quoted: msg });
                return;
            }

            // imagem ou carrossel
            const nodes = data.edge_sidecar_to_children?.edges || [{ node: data }];
            let enviadas = 0;
            for (const edge of nodes) {
                const n = edge.node;
                if (n?.display_url) {
                    await sock.sendMessage(from, {
                        image: { url: n.display_url },
                        caption: enviadas === 0
                            ? `✅ *Instagram Download*\n👤 @${autor}\n📝 ${legenda.substring(0, 150)}${footer()}`
                            : `📎 Mídia ${enviadas + 1}/${nodes.length}`
                    }, { quoted: msg }).catch(() => {});
                    enviadas += 1;
                }
            }

            if (enviadas === 0) {
                throw new Error('nenhuma mídia disponível');
            }
        } catch (error) {
            console.error('[INSTAGRAM] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Erro ao baixar do Instagram: ${error.message}\n\n💡 Dicas:\n├ Verifique se o post é público\n├ Tente novamente em alguns segundos${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
