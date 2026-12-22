/**
 * commands/desaprovargrupo.js - Retirar aprovação de um grupo (apenas dono)
 *
 * Depois de desaprovado, o bot volta a IGNORAR os comandos desse grupo
 * (silencioso para os membros; o dono recebe o aviso de aprovação).
 *
 *   !desaprovargrupo            -> desaprova o grupo ATUAL (de dentro dele)
 *   !desaprovargrupo aqui       -> o mesmo
 *   !desaprovargrupo <jid>      -> desaprova por ID (ex: 1203...@g.us)
 *
 * Aprovar de novo: !aprovargrupo ou painel web (página Grupos).
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');
const groups = require('../lib/groups');

module.exports = {
    nome: 'desaprovargrupo',
    aliases: ['desaprovargp', 'removergrupo'],
    descricao: 'Retira a aprovação de um grupo (o bot volta a ignorar) — apenas dono',
    categoria: 'dono',
    exemplo: '!desaprovargrupo',
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;
        const { sender, altSender } = owners.getSenderIdentifiers(msg);
        const ehDono = msg.key.fromMe || owners.isOwner(sender, altSender);

        if (!ehDono) {
            return sock.sendMessage(from, { text: `❌ Comando restrito ao dono do bot.${footer()}` }, { quoted: msg });
        }

        const alvo = commandArgs.join(' ').trim().toLowerCase();
        let jidAlvo = from.endsWith('@g.us') ? from : '';

        if (alvo && alvo !== 'aqui') {
            jidAlvo = alvo;
            if (!jidAlvo.endsWith('@g.us')) {
                const digitos = jidAlvo.replace(/[^0-9]/g, '');
                if (digitos.length < 10) {
                    return sock.sendMessage(from, {
                        text: `❌ JID inválido. Use o ID completo (ex: \`1203630245@g.us\`) ou envie *!desaprovargrupo* de dentro do grupo. Veja os IDs com *!grupos*.${footer()}`,
                    }, { quoted: msg });
                }
                jidAlvo = `${digitos}@g.us`;
            }
        }

        if (!jidAlvo || !jidAlvo.endsWith('@g.us')) {
            return sock.sendMessage(from, {
                text: `❌ Este comando desaprova GRUPOS. Envie *!desaprovargrupo* de dentro do grupo ou *!desaprovargrupo <id>*. Lista com IDs: *!grupos*.${footer()}`,
            }, { quoted: msg });
        }

        const grupo = groups.obter(jidAlvo);
        if (!grupo) {
            return sock.sendMessage(from, {
                text: `⚠️ Este grupo não está no registo de aprovação — significa que NUNCA foi aprovado (o bot já o ignora). Lista: *!grupos*.${footer()}`,
            }, { quoted: msg });
        }
        if (!grupo.aprovado) {
            return sock.sendMessage(from, {
                text: `ℹ️ *${grupo.nome || 'Grupo'}* já está sem aprovação — o bot ignora os comandos dele.${footer()}`,
            }, { quoted: msg });
        }

        const r = groups.desaprovar(jidAlvo);
        if (!r.ok) {
            return sock.sendMessage(from, { text: `⚠️ ${r.motivo}${footer()}` }, { quoted: msg });
        }

        return sock.sendMessage(from, {
            text: `🚫 *Aprovação retirada*\n\n👥 *${r.grupo.nome || '(sem nome)'}*\n🆔 \`${jidAlvo}\`\n\nO bot NÃO responde mais aos comandos deste grupo (boas-vindas também paradas). Para reativar: *!aprovargrupo* aqui, ou painel web → página *Grupos* → Aprovar.${footer()}`,
        }, { quoted: msg });
    },
};
/* CarsaiBot - carsai - CarsaiDev */
