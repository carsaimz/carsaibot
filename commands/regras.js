/**
 * commands/regras.js - Regras de uso do CarsaiBot
 *
 * Uso: !regras
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'regras',
    descricao: 'Regras de utilização do bot (anti-ban e etiqueta)',
    categoria: 'utilidades',
    aliases: ['rules', 'politica'],
    exemplo: '!regras',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        await sock.sendMessage(from, {
            text: `📋 *Regras do CarsaiBot*\n\n1️⃣ *Sem spam* — o bot tem atraso de 5-10s entre mensagens por segurança (evita ban do WhatsApp).\n2️⃣ *Sem conteúdo ilegal* — nada de fraude, violência ou material ilegal.\n3️⃣ *Respeito* — o bot é um serviço comunitário; trate bem os outros no grupo.\n4️⃣ *Comandos de admin* — apenas admins do grupo ou donos do bot.\n5️⃣ *Downloads* — use apenas para conteúdo próprio ou com licença aberta.\n6️⃣ *Sessão* — a sessão só é apagada se o número for desvinculado no WhatsApp ou o dono pedir no painel.\n\n⚖️ O uso indevido pode resultar no bloqueio do acesso ao bot.${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
