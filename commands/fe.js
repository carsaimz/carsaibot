/**
 * commands/fe.js - Índice de todos os comandos de fé e religião (CarsaiBot)
 *
 * Uso: !fe
 *
 * Mostra os comandos cristãos (Bíblia) e muçulmanos (Alcorão, Hadith,
 * salat, Hijri, Qibla, duas) numa só mensagem.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const config = require('../configuration');

module.exports = {
    nome: 'fe',
    descricao: 'Todos os comandos de fé e religião (Bíblia + Islão)',
    categoria: 'religiao',
    aliases: ['religiao', 'cristao', 'islam'],
    exemplo: '!fe',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const p = config.prefix;
        const texto =
`🙏 *Comandos de fé — CarsaiBot*

✝️ *Cristão (Bíblia em português):*
• ${p}biblia <ref> — passagem (ex: ${p}biblia João 3:16)
• ${p}biblia aleatoria — passagem clássica
• ${p}salmo [n] — Salmos
• ${p}proverbio [n] — Provérbios
• ${p}evangelho — verso dos 4 Evangelhos
• ${p}versiculo <ref> — versículo único
• ${p}devocional — versículo + reflexão do dia
• ${p}oracao [tema] — orações (manhã, noite, família…)

🕌 *Muçulmano:*
• ${p}alcorao [2:255|aleatoria|suras] — Alcorão árabe + PT
• ${p}hadith — Hadith
• ${p}salat [cidade] — horas de oração
• ${p}hijri — data do calendário Hijri
• ${p}qibla [cidade] — direção de Meca
• ${p}dua [n] — duas (súplicas) diárias

💡 Todos funcionam em conversa privada, grupos e canais registados.${footer()}`;

        await sock.sendMessage(from, { text: texto }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
