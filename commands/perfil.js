/**
 * commands/perfil.js - Mostra o perfil de quem enviou (ou do @mencionado)
 *
 * Uso: !perfil [@membro]
 *
 * 🔧 CarsaiBot - CarsaiDev
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'perfil',
    descricao: 'Foto e dados do perfil (@membro opcional)',
    categoria: 'informacao',
    aliases: ['profile', 'meuperfil'],
    exemplo: '!perfil @membro',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const mencionado = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        const alvo = mencionado || msg.key.participant || from;
        const numero = alvo.split('@')[0];
        try {
            const [foto, bio, nome] = await Promise.all([
                sock.profilePictureUrl(alvo, 'image').catch(() => null),
                sock.fetchStatus(alvo).catch(() => null),
                sock.onWhatsApp(alvo).then(r => r?.[0]?.notify).catch(() => null),
            ]);
            const dono = require('../lib/owners').isOwner(alvo);
            const linhaBio = bio?.status ? `\n• Bio: "${bio.status}"` : '';

            const texto = `👤 *Perfil${nome ? ` — ${nome}` : ''}*\n\n` +
                `• Número: wa.me/${numero}\n${linhaBio}\n` +
                `• Dono do bot: ${dono ? 'Sim 👑' : 'Não'}\n` +
                (foto ? '' : '\n(Foto de perfil privada ou indisponível)');

            if (foto) {
                try {
                    const img = await fetch(foto).then(r => r.arrayBuffer());
                    return await sock.sendMessage(from, {
                        image: Buffer.from(img), caption: `${texto}${footer()}`
                    }, { quoted: msg });
                } catch (_) { /* segue para texto */ }
            }
            await sock.sendMessage(from, { text: `${texto}${footer()}` }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
