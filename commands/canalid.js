/**
 * commands/canalid.js - v2 compatível com qualquer Baileys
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

        if (!args.length) {
            return sock.sendMessage(from, {
                text: "❓ *Como usar:*\n!canalid <link do canal>" + footer()
            }, { quoted: msg });
        }

        const input = args.join(' ').trim();
        const match = input.match(/channel\/([A-Za-z0-9_-]+)/);
        const invite = match ? match[1] : input;

        // Mostra o que o sock tem, para debug
        const funcs = Object.keys(sock).filter(k => k.toLowerCase().includes('news'));
        console.log('[canalid] funcs newsletter:', funcs);

        try {
            let info = null;
            let metodoUsado = '';

            // Tenta 1: newsletterFetchByInvite (Baileys novo)
            if (sock.newsletterFetchByInvite) {
                metodoUsado = 'newsletterFetchByInvite';
                info = await sock.newsletterFetchByInvite(invite);
            }
            // Tenta 2: newsletterFetchMetadata('invite', invite)
            else if (sock.newsletterFetchMetadata) {
                metodoUsado = 'newsletterFetchMetadata';
                try {
                    info = await sock.newsletterFetchMetadata('invite', invite);
                } catch (e1) {
                    // Algumas versões pedem só o invite
                    info = await sock.newsletterFetchMetadata(invite);
                }
            }
            // Tenta 3: newsletterFetchAllFollowing + filtrar por invite
            else if (sock.newsletterFetchAllFollowing) {
                metodoUsado = 'newsletterFetchAllFollowing (filtro)';
                const lista = await sock.newsletterFetchAllFollowing();
                info = lista.find(n => n.invite === invite || n.id?.includes(invite));
                if (!info) {
                    let txt = `⚠️ Não achei esse invite nos canais que o bot segue.\n\n*Canais que o bot segue:*\n`;
                    lista.forEach(n => txt += `- ${n.name} | invite: ${n.invite} | id: ${n.id}\n`);
                    txt += `\nPara o bot conseguir buscar canal que ele não segue, precisas atualizar o Baileys.`;
                    return sock.sendMessage(from, { text: txt + footer() }, { quoted: msg });
                }
            }
            // Tenta 4: sock.newsletterFetch... genérico via query
            else {
                throw new Error(`Nenhuma função newsletter encontrada. Funções que tens: ${funcs.join(', ') || 'nenhuma'}. Atualiza o Baileys: npm install @whiskeysockets/baileys@latest`);
            }

            console.log('[canalid] metodo:', metodoUsado, 'info:', info);

            const id = info?.id || info?.jid || info?.newsletter?.id;
            if (!id) throw new Error("API devolveu sem ID: " + JSON.stringify(info).slice(0, 500));

            return sock.sendMessage(from, {
                text: `✅ *Canal encontrado!*\n\n📢 *Nome:* ${info.name || info.title}\n🆔 *ID para API:*\n\`${id}\`\n\n🔗 *Invite:* ${invite}\n🔗 *Link:* https://whatsapp.com/channel/${invite}\n\n_Método usado: ${metodoUsado}_` + footer()
            }, { quoted: msg });

        } catch (e) {
            console.log('[canalid] erro:', e);
            return sock.sendMessage(from, {
                text: `❌ Erro: ${e.message}\n\n*Funções newsletter que o teu sock tem:* ${funcs.join(', ') || 'NENHUMA'}\n\nRoda !debugnews e manda-me o print.` + footer()
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */