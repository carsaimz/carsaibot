/**
 * commands/contas.js - MULTI-CONTA e ALUGUEL do CarsaiBot (só dono)
 *
 * O bot funciona em multi-device: a conta principal + contas extra.
 * Cada conta é um número de WhatsApp com sessão própria, correndo no
 * mesmo processo — e cada conta pode ter uma DURAÇÃO (aluguel por horas
 * ou dias). Gestão pelo chat:
 *
 *   !contas                          — lista todas as contas e estados
 *   !contas add <número> [período]   — adiciona e pareia (7d, 1h, teste…)
 *   !contas parear <id|main> <número> — pede código de pareamento de novo
 *   !contas rm <número|id>           — remove uma conta extra
 *   !contas limpar <número|id>       — limpa a sessão e refaz o pareamento
 *   !contas reiniciar <número>       — reconecta sem limpar a sessão
 *   !contas renovar <número> [período] — renova/muda a duração do aluguel
 *
 * Períodos: 30m 1h 2h 1d 7d 30d 1semana | teste (=30 min) | vazio = fixo.
 * O painel web (página "Números & contas") faz o mesmo por código/QR.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer, caixaMulti, centro } = require('../lib/utils');
const accounts = require('../lib/accounts');

function estadoIcone(status) {
    switch (status) {
        case 'conectado': return '🟢 conectado';
        case 'aguardando_qr': return '📷 aguardando QR';
        case 'aguardando_pareamento': return '🔑 aguardando pareamento';
        case 'conectando': return '🔄 conectando';
        case 'reconectando': return '🔄 reconectando';
        case 'encerrando': return '🛑 encerrando';
        case 'expirada': return '⌛ expirada';
        case 'parada': return '⚪ parada';
        case 'iniciando': return '⏳ iniciando';
        default: return `⚪ ${status}`;
    }
}

function linhaAluguel(c) {
    if (c.expirada) return ' • ⌛ EXPIRADA (só o dono renova)';
    if (!c.expiraEm) return '';
    return ` • ⏳ ${c.plano || 'plano'} — falta ${c.restante || accounts.formatarRestante(c.expiraEm)}`;
}

module.exports = {
    nome: "contas",
    descricao: "Multi-conta e aluguel: adicionar (com duração), parear, listar, limpar, remover e renovar números (dono)",
    categoria: "dono",
    aliases: ["conta", "numeros", "accounts", "multiconta"],
    exemplo: "!contas add 258840000000 7d",
    executar: async (sock, msg, args, ctx) => {
        const from = msg.key.remoteJid;
        const contas = ctx.contas;
        const p = ctx.config.prefix;

        if (!contas) {
            return sock.sendMessage(from, { text: `❌ O gestor de contas ainda não está pronto. Aguarde alguns segundos.${footer()}` }, { quoted: msg });
        }

        const sub = (args[0] || '').toLowerCase();
        const resto = args.slice(1);
        const lista = contas.listar();

        // ===== !contas (listar) =====
        if (!sub || ['list', 'lista', 'ver', 'info'].includes(sub)) {
            const linhas = [`${lista.length === 1 ? '1 conta' : `${lista.length} contas`} no bot (multi-device)`];
            for (const c of lista) {
                const num = c.numero || c.usuario || c.id;
                const extra = c.pareando ? ` • código: ${c.pareando}` : '';
                linhas.push(`${estadoIcone(c.status)} • ${c.id === 'main' ? '⭐ ' : ''}${num}${c.label ? ` (${c.label})` : ''}${extra}${linhaAluguel(c)}`);
            }
            linhas.push('');
            linhas.push(`Adicionar: ${p}contas add <número> [período]`);
            linhas.push(`Parear (código): ${p}contas parear <número|id|main> <número>`);
            linhas.push(`Renovar aluguel: ${p}contas renovar <número> [período]`);
            linhas.push(`Remover: ${p}contas rm <número|id>`);
            linhas.push(`Limpar sessão: ${p}contas limpar <número|id>`);

            const texto = `${caixaMulti(['📱 *CONTAS DO BOT*', `(${lista.length} ${lista.length === 1 ? 'número' : 'números'})`])}\n\n` +
                linhas.join('\n') + '\n\n' +
                centro('Períodos: 30m 1h 1d 7d teste — vazio fica indeterminado') + footer();
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        // ===== !contas add <número> [período] =====
        if (['add', 'adicionar', 'nova', 'new'].includes(sub)) {
            const numero = String(resto[0] || '').replace(/[^0-9]/g, '');
            const periodo = resto[1] || '';
            if (!numero) {
                return sock.sendMessage(from, {
                    text: `📱 *Adicionar conta (multi-device)*\n\n*Uso:* ${p}contas add <número> [período]\n*Ex:* ${p}contas add 258840000000 7d\n\nPeríodos: 30m, 90m, 1h, 2h, 1d, 7d, 30d, 1semana, teste (=30 min). Sem período, a conta fica *indeterminada* (não expira).\nO código de pareamento aparece aqui em alguns segundos.${footer()}`
                }, { quoted: msg });
            }
            const espera = periodo ? ' (período ' + periodo + ')' : '';
            await sock.sendMessage(from, { text: `⏳ Adicionando a conta *${numero}*${espera}... vou pedir o código de pareamento ao WhatsApp. Aguarde ~10 segundos.${footer()}` }, { quoted: msg });
            const r = await contas.adicionar(numero, msg.key.participant || msg.key.remoteJid, periodo);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `❌ Não consegui adicionar: ${r.motivo}${footer()}` }, { quoted: msg });
            }
            const linhas = ['✅ *Conta adicionada!*', `ID: ${r.conta.id}`];
            if (r.conta.expiraEm) linhas.push(`⏳ Duração: ${r.conta.plano} — expira em ${new Date(r.conta.expiraEm).toLocaleString('pt')}`);
            if (r.codigo) linhas.push(`🔑 *Código de pareamento:* ${r.codigo}`);
            if (r.erro) linhas.push(`⚠️ ${r.erro}`);
            linhas.push('');
            linhas.push('No celular desse número: Ajustes > Dispositivos conectados > Conectar um dispositivo > "Conectar com número de telefone".');
            linhas.push('QR manual: só no painel web, no botão "Gerar QR" (nunca é gerado sozinho).');
            return sock.sendMessage(from, { text: linhas.join('\n') + footer() }, { quoted: msg });
        }

        // ===== !contas parear <id|main> <número> =====
        if (['parear', 'pair', 'codigo', 'código'].includes(sub)) {
            const alvo = resto[0];
            const numero = String(resto[1] || '').replace(/[^0-9]/g, '');
            if (!alvo || !numero) {
                return sock.sendMessage(from, {
                    text: `🔑 *Pedir código de pareamento*\n\n*Uso:* ${p}contas parear <número|id|main> <número do WhatsApp>\n*Ex:* ${p}contas parear main 258840000000\n\nReinicia o socket da conta e pede um código novo de 8 dígitos.${footer()}`
                }, { quoted: msg });
            }
            await sock.sendMessage(from, { text: `⏳ Pedindo código de pareamento para *${numero}* (conta ${alvo})...${footer()}` }, { quoted: msg });
            const r = await contas.parear(alvo, numero);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `❌ ${r.motivo || r.erro || 'Falha ao pedir o código.'}${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, {
                text: `🔑 *Código de pareamento:* ${r.codigo}\n\nNo celular: Ajustes > Dispositivos conectados > Conectar um dispositivo > "Conectar com número de telefone".${footer()}`
            }, { quoted: msg });
        }

        // ===== !contas renovar <número|id> [período] =====
        if (['renovar', 'renew', 'extender', 'estender', 'alugar'].includes(sub)) {
            const alvo = resto[0];
            const periodo = resto[1] || '';
            if (!alvo) {
                return sock.sendMessage(from, {
                    text: `🔁 *Renovar duração/aluguel*\n\n*Uso:* ${p}contas renovar <número|id> [período]\n*Ex:* ${p}contas renovar 258840000000 7d\n\nSem período, a conta volta a ficar *indeterminada*. Quando um aluguel expira, a sessão é encerrada e só o dono reativa com este comando.${footer()}`
                }, { quoted: msg });
            }
            const r = await contas.renovar(alvo, periodo);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `❌ ${r.motivo}${footer()}` }, { quoted: msg });
            }
            const linhas = [`🔁 Conta *${r.conta.numero}* renovada!`, `Duração: ${r.conta.plano}`];
            if (r.conta.expiraEm) linhas.push(`Expira em ${new Date(r.conta.expiraEm).toLocaleString('pt')}`);
            linhas.push('A conta está sendo religada (a sessão é mantida).');
            return sock.sendMessage(from, { text: linhas.join('\n') + footer() }, { quoted: msg });
        }

        // ===== !contas rm <número|id> =====
        if (['rm', 'remover', 'delete', 'apagar'].includes(sub)) {
            const alvo = resto[0];
            if (!alvo) {
                return sock.sendMessage(from, { text: `❌ Indique o número ou ID: ${p}contas rm 258840000000${footer()}` }, { quoted: msg });
            }
            const r = contas.remover(alvo);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `❌ ${r.motivo}${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, { text: `🗑️ Conta *${r.conta.numero}* (${r.conta.id}) removida, sessão apagada do disco.${footer()}` }, { quoted: msg });
        }

        // ===== !contas limpar <número|id> =====
        if (['limpar', 'clear', 'wipe', 'reset'].includes(sub)) {
            const alvo = resto[0] || 'main';
            const r = contas.limparSessao(alvo);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `❌ ${r.motivo || 'Falha ao limpar a sessão.'}${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, {
                text: `🧹 Sessão limpa! A conta volta ao pareamento: peça o CÓDIGO de pareamento (no chat ou no painel web). O QR só é gerado se você pedir no painel (botão "Gerar QR").${footer()}`
            }, { quoted: msg });
        }

        // ===== !contas reiniciar <número|id> =====
        if (['reiniciar', 'restart', 'reconectar'].includes(sub)) {
            const alvo = resto[0] || 'main';
            const r = contas.reiniciar(alvo);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `❌ ${r.motivo}${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, { text: `🔄 Conta *${alvo}* sendo reconectada sem limpar a sessão...${footer()}` }, { quoted: msg });
        }

        return sock.sendMessage(from, {
            text: `📱 *Gestão de contas e aluguel*\n\n• ${p}contas — listar\n• ${p}contas add <número> [período] — adicionar (7d, 1h, teste…)\n• ${p}contas parear <número|id|main> <número> — pedir código\n• ${p}contas renovar <número> [período] — renovar duração\n• ${p}contas rm <número|id> — remover\n• ${p}contas limpar <número|id> — limpar sessão\n• ${p}contas reiniciar <número|id> — reconectar\n• ${p}alugar <número> [período] — alugar (atalho)\n\nQuando o período acaba, a sessão é encerrada e só o dono reativa.${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
