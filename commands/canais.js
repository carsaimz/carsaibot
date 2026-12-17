/**
 * commands/canais.js - Gestão de Canais (newsletter) do bot (apenas dono)
 *
 * O bot funciona em Canais em que é admin. Este comando permite ao dono
 * registar os JIDs dos canais para poder publicar neles via !postcanal.
 *
 * Uso:
 *   !canais            -> lista os canais registados
 *   !canais add <jid>  -> regista um canal (ex: !canais add 123@newsletter)
 *   !canais del <jid>  -> remove um canal da lista
 *
 * 💡 Para descobrir o JID do canal: encaminhe uma postagem do canal e
 *    responda com !id — o JID aparece automaticamente.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const fs = require('fs');
const path = require('path');
const config = require('../configuration');
const { footer } = require('../lib/utils');

const CANAIS_PATH = path.join(__dirname, '..', 'database', 'canais.json');

function lerCanais() {
    try {
        if (!fs.existsSync(CANAIS_PATH)) return [];
        const data = JSON.parse(fs.readFileSync(CANAIS_PATH, 'utf-8'));
        return Array.isArray(data) ? data : [];
    } catch (_) {
        return [];
    }
}

function guardarCanais(lista) {
    const dir = path.dirname(CANAIS_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${CANAIS_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(lista, null, 2));
    fs.renameSync(tmp, CANAIS_PATH);
}

module.exports = {
    nome: "canais",
    descricao: "Lista/gerencia canais (newsletter) do bot (apenas dono)",
    categoria: "dono",
    aliases: ["addcanal", "delcanal", "listacanais"],
    exemplo: "!canais add 123456789@newsletter",
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const senderNumber = sender.split('@')[0];
        const ownerNumber = String(config.ownerNumber).replace(/[^0-9]/g, '');

        if (senderNumber !== ownerNumber) {
            return sock.sendMessage(from, { text: `❌ Comando restrito ao dono do bot.${footer()}` }, { quoted: msg });
        }

        const acao = (commandArgs[0] || '').toLowerCase();
        const canais = lerCanais();

        // !canais (ou !listacanais): mostra a lista
        if (!acao || acao === 'lista' || acao === 'listar') {
            let texto = `📢 *Canais registados no bot*\n\n`;
            if (canais.length === 0) {
                texto += `Nenhum canal registado ainda.\n\n`;
            } else {
                canais.forEach((c, i) => { texto += `${i + 1}. \`${c}\`\n`; });
                texto += `\n`;
            }
            texto += `*Como adicionar:*\n`;
            texto += `1. Encaminhe uma postagem do canal para este chat\n`;
            texto += `2. Responda com *!id* para obter o JID\n`;
            texto += `3. Use *!canais add <JID>*\n\n`;
            texto += `*Publicar:* !postcanal <texto>${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        const jid = (commandArgs[1] || '').trim();

        if (acao === 'add') {
            if (!jid.endsWith('@newsletter')) {
                return sock.sendMessage(from, {
                    text: `❌ JID inválido. O canal deve terminar em *@newsletter*.\n\n*Exemplo:* !canais add 123456789@newsletter\n\n💡 Use *!id* respondendo a uma postagem encaminhada do canal.${footer()}`
                }, { quoted: msg });
            }
            if (canais.includes(jid)) {
                return sock.sendMessage(from, { text: `ℹ️ Este canal já está registado.${footer()}` }, { quoted: msg });
            }
            canais.push(jid);
            guardarCanais(canais);
            return sock.sendMessage(from, {
                text: `✅ *Canal registado com sucesso!*\n\n📢 \`${jid}\`\n\nAgora pode publicar nele com *!postcanal <texto>*.${footer()}`
            }, { quoted: msg });
        }

        if (acao === 'del' || acao === 'remover') {
            const idx = canais.indexOf(jid);
            if (idx === -1) {
                return sock.sendMessage(from, { text: `❌ Este canal não está na lista. Use *!canais* para ver os registados.${footer()}` }, { quoted: msg });
            }
            canais.splice(idx, 1);
            guardarCanais(canais);
            return sock.sendMessage(from, { text: `✅ Canal removido: \`${jid}\`${footer()}` }, { quoted: msg });
        }

        return sock.sendMessage(from, {
            text: `❌ Ação inválida. *Uso:*\n\n• !canais (lista)\n• !canais add <jid@newsletter>\n• !canais del <jid@newsletter>${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
