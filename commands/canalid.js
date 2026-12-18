/**
 * commands/canalid.js - Extrair ID do Canal WhatsApp
 * CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: "canalid",
    descricao: "Extrai o ID completo de um canal do WhatsApp a partir do link",
    categoria: "utilidades",
    aliases: ["idcanal", "channelid"],
    exemplo: "!canalid https://whatsapp.com/channel/0029VaXXXXXXXXXX",

    executar: async (sock, msg, args, extra) => {
        const from = msg.key.remoteJid;

        // Se não mandou link, lista os canais que o bot segue
        if (!args.length) {
            try {
                const lista = await sock.newsletterFetchAllFollowing();

                if (!lista || !lista.length) {
                    return sock.sendMessage(from, {
                        text: "❌ O bot não segue nenhum canal.\n\n*Como usar:*\n!canalid <link do canal>" + footer()
                    }, { quoted: msg });
                }

                let texto = "📢 *Canais que o bot segue:*\n\n";
                lista.forEach((n, i) => {
                    texto += `*${i + 1}. ${n.name}*\n`;
                    texto += `ID: \`${n.id}\`\n`;
                    texto += `Invite: ${n.invite || 'sem link'}\n`;
                    texto += `Seguidores: ${n.subscribers_count || n.subscribers || '?'}\n\n`;
                });

                return sock.sendMessage(from, { text: texto + footer() }, { quoted: msg });

            } catch (e) {
                return sock.sendMessage(from, {
                    text: "❌ Erro ao listar canais: " + e.message + footer()
                }, { quoted: msg });
            }
        }

        // 1. Pega o invite do link
        const input = args.join(' ').trim();
        const match = input.match(/channel\/([A-Za-z0-9_-]+)/);
        const invite = match ? match[1] : input;

        await sock.sendMessage(from, {
            text: `🔍 A buscar canal *${invite}*...` + footer()
        }, { quoted: msg });

        try {
            // 2. Baileys converte invite -> ID completo
            // Em algumas versões é newsletterFetchByInvite, noutras newsletterFetchMetadata
            let info = null;

            if (sock.newsletterFetchByInvite) {
                info = await sock.newsletterFetchByInvite(invite);
            } else if (sock.newsletterFetchMetadata) {
                // Tenta buscar por invite direto
                info = await sock.newsletterFetchMetadata(invite);
            }

            if (!info) throw new Error("Função newsletter não encontrada no sock");

            const id = info.id || info.jid;
            const nome = info.name || info.title || 'Sem nome';
            const seguidores = info.subscribers_count || info.subscribers || '?';
            const descricao = info.description || '';

            let texto = `✅ *Canal encontrado!*\n\n`;
            texto += `📢 *Nome:* ${nome}\n`;
            texto += `🆔 *ID para API:*\n\`${id}\`\n\n`;
            texto += `🔗 *Invite Code:* ${invite}\n`;
            texto += `🔗 *Link:* https://whatsapp.com/channel/${invite}\n`;
            texto += `👥 *Seguidores:* ${seguidores}\n`;
            if (descricao) texto += `\n📝 *Descrição:* ${descricao}\n`;
            texto += `\n_Copia o ID acima para usar no teu código / n8n / API_`;

            return sock.sendMessage(from, { text: texto + footer() }, { quoted: msg });

        } catch (e) {
            console.log('[canalid] erro:', e);
            return sock.sendMessage(from, {
                text: `❌ Não consegui buscar esse canal.\n\n*Motivos possíveis:*\n1. Link inválido\n2. Canal privado / bot não segue\n3. Baileys desatualizado\n\n*Erro:* ${e.message}` + footer()
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */