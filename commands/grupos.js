/**
 * commands/grupos.js - Lista os grupos do bot com estado de aprovação (dono)
 *
 *   !grupos                    -> lista TODOS os grupos em que o bot está,
 *                                 com estado (✅ aprovado / ⏳ não aprovado)
 *   !grupos aprovar <n>        -> aprova pelo número da lista
 *   !grupos desaprovar <n>     -> desaprova pelo número da lista
 *   !grupos aprovar <jid>      -> aprova por ID
 *   !grupos pendentes          -> só os não aprovados
 *
 * A lista usa o groupFetchAllParticipating (grupos em que o bot é membro)
 * cruzado com o registo de aprovação (database/grupos.json).
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');
const groups = require('../lib/groups');

module.exports = {
    nome: 'grupos',
    aliases: ['listagrupos', 'gruposdoBot', 'listagp'],
    descricao: 'Lista os grupos do bot com estado de aprovação (apenas dono)',
    categoria: 'dono',
    exemplo: '!grupos',
    executar: async (sock, msg, commandArgs, ctx) => {
        const from = msg.key.remoteJid;
        const { sender, altSender } = owners.getSenderIdentifiers(msg);
        const ehDono = msg.key.fromMe || owners.isOwner(sender, altSender);

        if (!ehDono) {
            return sock.sendMessage(from, { text: `❌ Comando restrito ao dono do bot.${footer()}` }, { quoted: msg });
        }

        const acao = (commandArgs[0] || '').toLowerCase();
        const alvo = commandArgs.slice(1).join(' ').trim();

        // ---- Ações de aprovação pelo número da lista ou JID ----
        if (['aprovar', 'desaprovar', 'remover'].includes(acao)) {
            if (!alvo) {
                return sock.sendMessage(from, {
                    text: `❌ Falta o número da lista ou o ID. Exemplos:\n• *!grupos aprovar 2*\n• *!grupos aprovar 1203630245@g.us*\n• *!grupos desaprovar 3*${footer()}`,
                }, { quoted: msg });
            }

            let jidAlvo = '';
            if (/^\d+$/.test(alvo)) {
                // número da lista: recalcula a mesma lista da exibição
                const lista = await listaGrupos(sock, ctx);
                const item = lista[Number(alvo) - 1];
                if (!item) {
                    return sock.sendMessage(from, { text: `❌ Não existe item ${alvo} na lista (total: ${lista.length}). Veja a lista com *!grupos*.${footer()}` }, { quoted: msg });
                }
                jidAlvo = item.jid;
            } else {
                jidAlvo = alvo.endsWith('@g.us') ? alvo : `${alvo.replace(/[^0-9]/g, '')}@g.us`;
            }

            if (acao === 'aprovar') {
                let nome = '';
                try { nome = (await sock.groupMetadata(jidAlvo))?.subject || ''; } catch (_) { /* */ }
                const r = groups.aprovar(jidAlvo, { nome, por: sender });
                if (!r.ok) return sock.sendMessage(from, { text: `⚠️ ${r.motivo}${footer()}` }, { quoted: msg });
                return sock.sendMessage(from, {
                    text: `✅ *Grupo aprovado!*\n👥 ${r.grupo.nome || '(sem nome)'}\n🆔 \`${jidAlvo}\`\n\nO bot agora responde neste grupo.${footer()}`,
                }, { quoted: msg });
            }

            if (acao === 'desaprovar') {
                const r = groups.desaprovar(jidAlvo);
                if (!r.ok) return sock.sendMessage(from, { text: `⚠️ ${r.motivo}${footer()}` }, { quoted: msg });
                return sock.sendMessage(from, {
                    text: `🚫 *Aprovação retirada*\n👥 ${r.grupo.nome || '(sem nome)'}\n🆔 \`${jidAlvo}\`\n\nO bot volta a ignorar os comandos deste grupo.${footer()}`,
                }, { quoted: msg });
            }

            // remover: apaga o registo (o grupo volta a "desconhecido")
            const r = groups.remover(jidAlvo);
            if (!r.ok) return sock.sendMessage(from, { text: `⚠️ ${r.motivo}${footer()}` }, { quoted: msg });
            return sock.sendMessage(from, {
                text: `🗑️ Registo de \`${jidAlvo}\` removido da lista de aprovação.${footer()}`,
            }, { quoted: msg });
        }

        // ---- Listagem ----
        const lista = await listaGrupos(sock, ctx);
        const soPendentes = ['pendentes', 'nao', 'não', 'sem'].includes(acao);
        const visiveis = soPendentes ? lista.filter((g) => !g.aprovado) : lista;

        const aprovados = lista.filter((g) => g.aprovado).length;
        let texto = `👥 *Grupos do bot — aprovação*\n`;
        texto += `Total: *${lista.length}* • ✅ Aprovados: *${aprovados}* • ⏳ Pendentes: *${lista.length - aprovados}*\n\n`;

        if (!visiveis.length) {
            texto += soPendentes
                ? `Nenhum grupo pendente — tudo aprovado. 🎉\n`
                : `O bot não está em nenhum grupo.\n`;
        } else {
            visiveis.forEach((g, i) => {
                const estado = g.aprovado ? '✅' : '⏳';
                texto += `${g.indiceGlobal}. ${estado} *${g.nome || '(sem nome)'}*\n`;
                texto += `     🆔 \`${g.jid}\`${g.membros ? ` • 👤 ${g.membros}` : ''}\n`;
            });
            texto += `\n*Gerir:*\n`;
            texto += `• !grupos aprovar <número> — aprova\n`;
            texto += `• !grupos desaprovar <número> — desaprova\n`;
            texto += `• !grupos pendentes — só os não aprovados\n`;
            texto += `• Aprovar o grupo atual direto: *!aprovargrupo*${footer()}`;
        }

        return sock.sendMessage(from, { text: texto }, { quoted: msg });
    },
};

/** Junta os grupos onde o bot é membro com o registo de aprovação. */
async function listaGrupos(sock, ctx) {
    let participantes = [];
    try {
        const todos = await sock.groupFetchAllParticipating();
        participantes = Object.values(todos || {});
    } catch (_) { /* socket sem grupos */ }

    const aprovados = new Set(ctx?.groups?.listar ? ctx.groups.listar().filter((g) => g.aprovado).map((g) => g.jid) : []);
    // Garante que grupos aprovados persistidos aparecem mesmo se o
    // groupFetchAllParticipating falhar
    const registos = ctx?.groups?.listar ? ctx.groups.listar() : [];
    const porJid = new Map();

    for (const g of participantes) {
        porJid.set(g.id, {
            jid: g.id,
            nome: g.subject || '',
            membros: g.participants?.length || g.size || null,
            aprovado: aprovados.has(g.id),
        });
    }
    for (const r of registos) {
        if (!porJid.has(r.jid)) {
            porJid.set(r.jid, {
                jid: r.jid,
                nome: r.nome || '',
                membros: r.membros || null,
                aprovado: !!r.aprovado,
                foraDoBot: true, // no registo mas o bot já não é membro
            });
        }
    }

    const lista = [...porJid.values()].sort((a, b) => {
        if (!!a.aprovado !== !!b.aprovado) return a.aprovado ? -1 : 1;
        return String(a.nome || a.jid).localeCompare(String(b.nome || b.jid));
    });
    lista.forEach((g, i) => { g.indiceGlobal = i + 1; });
    return lista;
}
/* CarsaiBot - carsai - CarsaiDev */
