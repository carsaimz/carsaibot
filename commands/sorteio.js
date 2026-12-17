/**
 * commands/sorteio.js - Sorteia um participante do grupo
 *
 * Uso: !sorteio (no grupo)
 * Escolhe um membro aleatório e anuncia o vencedor com menção.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: "sorteio",
    descricao: "Sorteia um membro aleatório do grupo",
    categoria: "diversao",
    aliases: ["sortear", "rifa"],
    exemplo: "!sorteio",
    executar: async (sock, msg, commandArgs, ctx) => {
        const from = msg.key.remoteJid;

        if (!from.endsWith('@g.us')) {
            return sock.sendMessage(from, {
                text: `❌ O sorteio funciona apenas em grupos (onde o bot é admin).${footer()}`
            }, { quoted: msg });
        }

        const metadata = await sock.groupMetadata(from).catch(() => null);
        if (!metadata || !metadata.participants?.length) {
            return sock.sendMessage(from, { text: `❌ Não consegui obter os participantes do grupo.${footer()}` }, { quoted: msg });
        }

        const participantes = metadata.participants.map(p => (typeof p === 'string' ? p : p.id));
        const vencedor = participantes[Math.floor(Math.random() * participantes.length)];
        const numero = vencedor.split('@')[0];

        await sock.sendMessage(from, {
            text: `🎉 *SORTEIO REALIZADO!*\n\n🏆 O vencedor é:\n\n👉 @${numero}\n\n🎊 Parabéns! Entre em contacto com os organizadores.\n\n👥 Participantes: ${participantes.length}${footer()}`,
            mentions: [vencedor]
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
