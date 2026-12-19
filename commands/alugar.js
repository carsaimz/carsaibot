/**
 * commands/alugar.js - ALUGUEL DO BOT por horas/dias (só dono)
 *
 * O dono aluga uma conta do bot para um cliente por um período:
 *
 *   !alugar 258840000000 7d     — aluga por 7 dias (e conecta)
 *   !alugar 258840000000 1h     — aluga por 1 hora
 *   !alugar 258840000000 teste  — aluguel de teste (30 minutos)
 *   !alugar 258840000000        — aluga por tempo indeterminado
 *   !alugar ver                 — lista os aluguéis e o que falta
 *
 * Quando o tempo acaba, a sessão é ENCERRADA: o número desliga e não
 * reconecta sozinho — apenas o dono reativa com !contas renovar
 * <número> [período] (ou no painel web). Equivale a
 * "!contas add <número> [período]" com marcação de aluguel.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer, caixaMulti, centro } = require('../lib/utils');
const accounts = require('../lib/accounts');

module.exports = {
    nome: "alugar",
    descricao: "Alugar o bot por horas/dias: conecta um número com duração (dono)",
    categoria: "dono",
    aliases: ["aluguel", "rent", "rental"],
    exemplo: "!alugar 258840000000 7d",
    executar: async (sock, msg, args, ctx) => {
        const from = msg.key.remoteJid;
        const contas = ctx.contas;
        const p = ctx.config.prefix;

        if (!contas) {
            return sock.sendMessage(from, { text: `❌ O gestor de contas ainda não está pronto. Aguarde alguns segundos.${footer()}` }, { quoted: msg });
        }

        const primeiro = (args[0] || '').toLowerCase();

        // ===== !alugar ver — painel dos aluguéis =====
        if (!primeiro || ['ver', 'lista', 'list'].includes(primeiro)) {
            const lista = contas.listar().filter(c => c.id !== 'main');
            const linhas = [`${lista.length === 0 ? 'Nenhum aluguel/conta extra no momento' : `${lista.length} aluguel(is)/conta(s) extra(s)`}`];
            for (const c of lista) {
                const num = c.numero || c.id;
                if (c.expirada) {
                    linhas.push(`⌛ *${num}* — EXPIRADA (${c.plano || 'plano'}) — reative: ${p}contas renovar ${num} <período>`);
                } else if (c.expiraEm) {
                    linhas.push(`📄 *${num}* — ${c.plano} • falta ${c.restante || accounts.formatarRestante(c.expiraEm)}`);
                } else {
                    linhas.push(`♾️ *${num}* — indeterminado (não expira)`);
                }
            }
            linhas.push('');
            linhas.push(`Alugar: ${p}alugar <número> [período]`);
            linhas.push(`Períodos: 30m 1h 2h 1d 7d 30d teste (=30 min)`);
            linhas.push(`Renovar/reativar: ${p}contas renovar <número> [período]`);

            const texto = `${caixaMulti(['🧾 *ALUGUÉIS DO BOT*'])}\n\n` +
                linhas.join('\n') + '\n\n' +
                centro('Quando o tempo acaba, só o dono reativa') + footer();
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        // ===== !alugar <número> [período] =====
        const numero = String(args[0] || '').replace(/[^0-9]/g, '');
        const periodoBruto = args[1] || '';
        if (!numero) {
            return sock.sendMessage(from, {
                text: `🧾 *Alugar o bot*\n\n*Uso:* ${p}alugar <número> [período]\n*Ex:* ${p}alugar 258840000000 7d\n\n*Períodos:* 30m, 90m, 1h, 2h, 1d, 7d, 30d, 1semana, teste (=30 min). Sem período fica *indeterminado*.\n\nO que acontece:\n1. O número entra no bot (multi-device) e recebe o código de pareamento\n2. O cliente digita o código no WhatsApp dele\n3. No fim do período a sessão é encerrada automaticamente\n4. Só o dono reativa (${p}contas renovar)${footer()}`
            }, { quoted: msg });
        }

        const espera = periodoBruto ? ` (período ${periodoBruto})` : ' (indeterminado)';
        await sock.sendMessage(from, { text: `⏳ Alugando o bot para *${numero}*${espera}... pedindo o código de pareamento. Aguarde ~10 segundos.${footer()}` }, { quoted: msg });

        const alugadoPor = msg.key.participant || msg.key.remoteJid || '';
        const r = await contas.adicionar(numero, alugadoPor, periodoBruto, alugadoPor);
        if (!r.ok) {
            return sock.sendMessage(from, { text: `❌ Não consegui alugar: ${r.motivo}${footer()}` }, { quoted: msg });
        }

        const linhas = ['✅ *Aluguel registrado!*', `ID: ${r.conta.id}`, `Número: +${r.conta.numero}`];
        if (r.conta.expiraEm) {
            linhas.push(`⏳ Duração: ${r.conta.plano}`);
            linhas.push(`📅 Expira em: ${new Date(r.conta.expiraEm).toLocaleString('pt')}`);
        } else {
            linhas.push('♾️ Sem prazo (indeterminado) — use !contas renovar para limitar depois');
        }
        if (r.codigo) linhas.push(`🔑 *Código de pareamento:* ${r.codigo}`);
        if (r.erro) linhas.push(`⚠️ ${r.erro}`);
        linhas.push('');
        linhas.push('No celular do cliente: Ajustes > Dispositivos conectados > Conectar um dispositivo > "Conectar com número de telefone".');
        linhas.push('No fim do período a sessão é encerrada e só o dono reativa.');
        return sock.sendMessage(from, { text: linhas.join('\n') + footer() }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
