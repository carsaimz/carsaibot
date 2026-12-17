/**
 * commands/dono.js - Gestão de donos (owners) do bot (apenas donos)
 *
 * O bot tem vários donos. Os padrão vêm do configuration.js
 * (258847545020 e 258874512581) e os extra podem ser adicionados/removidos
 * AQUI NO CHAT, por qualquer dono:
 *
 *   !dono                    -> lista os donos atuais
 *   !dono add 258840000000   -> adiciona um dono
 *   !dono del 258840000000   -> remove um dono extra
 *
 * Notas:
 *  - Donos padrão não podem ser removidos (o bot nunca fica sem dono).
 *  - As alterações ficam guardadas em database/owners.json e sobrevivem
 *    a reinícios.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');

module.exports = {
    nome: "dono",
    descricao: "Lista/gerencia os donos do bot (só donos podem alterar)",
    categoria: "dono",
    aliases: ["donos", "owner", "owners"],
    exemplo: "!dono add 258840000000",
    executar: async (sock, msg, commandArgs, ctx) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const altSender = msg.senderPn || '';
        const donoAtual = owners.isOwner(sender, altSender);

        const acao = (commandArgs[0] || '').toLowerCase();
        const numero = (commandArgs[1] || '').trim();

        // Listagem: qualquer pessoa pode ver quem manda no bot
        if (!acao || acao === 'lista' || acao === 'listar') {
            const donos = owners.getOwners();
            let texto = `👑 *Donos do ${sock.user ? 'bot' : 'CarsaiBot'}*\n\n`;
            donos.forEach((n, i) => {
                const padrao = owners.donosPadrao().includes(n) ? ' (padrão)' : ' (adicionado no chat)';
                texto += `${i + 1}. wa.me/${n} \`${n}\`${padrao}\n`;
            });
            texto += `\n*Comandos (só donos):*\n`;
            texto += `• !dono add <numero>\n• !dono del <numero>\n\n`;
            texto += `💡 *Você ${donoAtual ? 'É' : 'NÃO é'} dono deste bot.*${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        // Alterações: apenas donos
        if (!donoAtual) {
            return sock.sendMessage(from, {
                text: `❌ Apenas os donos do bot podem alterar a lista de donos.${footer()}`
            }, { quoted: msg });
        }

        if (acao === 'add' || acao === 'adicionar') {
            if (!numero) {
                return sock.sendMessage(from, {
                    text: `❌ Indique o número. *Exemplo:* !dono add 258840000000${footer()}`
                }, { quoted: msg });
            }
            const r = owners.addOwner(numero);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `⚠️ Não foi possível adicionar: ${r.motivo}.${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, {
                text: `✅ *Dono adicionado!*\n\n👑 wa.me/${String(numero).replace(/[^0-9]/g, '')}\n\nTotal de donos: ${r.donos.length}\n\nGuardado em database/owners.json (sobrevive a reinícios).${footer()}`
            }, { quoted: msg });
        }

        if (acao === 'del' || acao === 'remover' || acao === 'delete') {
            if (!numero) {
                return sock.sendMessage(from, {
                    text: `❌ Indique o número. *Exemplo:* !dono del 258840000000${footer()}`
                }, { quoted: msg });
            }
            const r = owners.removeOwner(numero);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `⚠️ Não foi possível remover: ${r.motivo}.${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, {
                text: `✅ *Dono removido!*\n\nTotal de donos restantes: ${r.donos.length}${footer()}`
            }, { quoted: msg });
        }

        return sock.sendMessage(from, {
            text: `❌ Ação inválida. *Uso:*\n\n• !dono (lista)\n• !dono add <numero>\n• !dono del <numero>${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
