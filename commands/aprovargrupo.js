/**
 * commands/aprovargrupo.js - APROVAR grupo para o bot responder (apenas dono)
 *
 * Regra v0.3.0: o bot só responde em grupos aprovados (admin ou não, a
 * aprovação é obrigatória). Este comando aprova:
 *
 *   !aprovargrupo            -> aprova o grupo ATUAL (de dentro dele)
 *   !aprovargrupo aqui       -> o mesmo
 *   !aprovargrupo <jid>      -> aprova por ID (ex: 1203...@g.us)
 *   !aprovargrupo lista      -> mostra os grupos conhecidos e o estado
 *
 * Também pelo painel web (página Grupos) e desfazer com !desaprovargrupo.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');
const groups = require('../lib/groups');

module.exports = {
    nome: 'aprovargrupo',
    aliases: ['aprovargp'],
    descricao: 'Aprova um grupo para o bot responder nele (apenas dono)',
    categoria: 'dono',
    exemplo: '!aprovargrupo',
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;
        const { sender, altSender } = owners.getSenderIdentifiers(msg);
        const ehDono = msg.key.fromMe || owners.isOwner(sender, altSender);

        if (!ehDono) {
            return sock.sendMessage(from, { text: `❌ Comando restrito ao dono do bot.${footer()}` }, { quoted: msg });
        }

        const alvo = commandArgs.join(' ').trim().toLowerCase();

        // !aprovargrupo lista — lista com estado (atalho para !grupos)
        if (['lista', 'listar', 'status'].includes(alvo)) {
            const registos = groups.listar();
            let texto = `📋 *Grupos conhecidos do bot*\n\n`;
            const conhecidos = registos.filter((g) => g.aprovado);
            const pendentes = registos.filter((g) => !g.aprovado);
            texto += `✅ *Aprovados (${conhecidos.length}):*\n`;
            texto += conhecidos.length
                ? conhecidos.map((g) => `• ${g.nome || '(sem nome)'} — \`${g.jid}\`\n`).join('')
                : `• nenhum\n`;
            texto += `\n⏳ *Sem aprovação (${pendentes.length})* — o bot IGNORA comandos nestes:\n`;
            texto += pendentes.length
                ? pendentes.map((g) => `• ${g.nome || '(sem nome)'} — \`${g.jid}\`\n`).join('')
                : `• nenhum\n`;
            texto += `\n*Aprovar:* !aprovargrupo (no grupo) ou !aprovargrupo <jid>${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        // !aprovargrupo (sem alvo ou "aqui") -> aprova o grupo atual
        let jidAlvo = from.endsWith('@g.us') ? from : '';
        let nomeAlvo = '';
        if (alvo && alvo !== 'aqui') {
            jidAlvo = alvo;
            if (!jidAlvo.endsWith('@g.us')) {
                // Aceita só os dígitos do JID: 120363024... -> ...@g.us
                const digitos = jidAlvo.replace(/[^0-9]/g, '');
                if (digitos.length < 10) {
                    return sock.sendMessage(from, {
                        text: `❌ JID inválido. Use o ID completo (ex: \`1203630245@g.us\`) ou envie *!aprovargrupo* de dentro do grupo. Consulte os IDs com *!grupos*.${footer()}`,
                    }, { quoted: msg });
                }
                jidAlvo = `${digitos}@g.us`;
            }
        }

        if (!jidAlvo || !jidAlvo.endsWith('@g.us')) {
            return sock.sendMessage(from, {
                text: `❌ Este comando aprova GRUPOS. Envie *!aprovargrupo* de dentro do grupo, ou *!aprovargrupo <id do grupo>*. Veja os IDs com *!grupos*.${footer()}`,
            }, { quoted: msg });
        }

        // Tenta obter o nome do grupo (de dentro dele — já temos o JID)
        try {
            const meta = await sock.groupMetadata(jidAlvo);
            nomeAlvo = meta?.subject || '';
        } catch (_) { /* sem metadata: aprova na mesma */ }

        const r = groups.aprovar(jidAlvo, { nome: nomeAlvo, por: sender || 'painel' });
        if (!r.ok) {
            return sock.sendMessage(from, { text: `⚠️ ${r.motivo}${footer()}` }, { quoted: msg });
        }

        const jaEra = groups.obter(jidAlvo)?.aprovado;
        const nome = r.grupo.nome || '(sem nome)';
        return sock.sendMessage(from, {
            text: `✅ *Grupo aprovado!*\n\n👥 *${nome}*\n🆔 \`${jidAlvo}\`\n\nA partir de agora o bot responde aos comandos deste grupo (boas-vindas incluídas).\n\n${jaEra ? 'ℹ️ Este grupo já estava aprovado.' : ''}Desfazer: *!desaprovargrupo* (no grupo) ou *!desaprovargrupo <jid>*. Lista completa: *!grupos*.${footer()}`,
        }, { quoted: msg });
    },
};
/* CarsaiBot - carsai - CarsaiDev */
