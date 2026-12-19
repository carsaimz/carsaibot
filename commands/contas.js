/**
 * commands/contas.js - MULTI-CONTA do CarsaiBot (só dono)
 *
 * O bot funciona em multi-device: a conta principal + contas extra.
 * Cada conta é um número de WhatsApp com sessão própria, correndo no
 * mesmo processo. Adicionar/gerir contas pelo chat:
 *
 *   !contas                     — lista todas as contas e estados
 *   !contas add <número>        — adiciona conta nova e pede código
 *   !contas rm <número|id>      — remove uma conta extra
 *   !contas limpar <número|id>  — limpa a sessão e refaz o pareamento
 *   !contas reiniciar <número>  — reconecta sem limpar a sessão
 *
 * O painel web (página "Números") faz o mesmo por QR/código.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer, caixaMulti, centro } = require('../lib/utils');

function estadoIcone(status) {
    switch (status) {
        case 'conectado': return '🟢 conectado';
        case 'aguardando_qr': return '📷 aguardando QR';
        case 'conectando': return '🔄 conectando';
        case 'reconectando': return '🔄 reconectando';
        case 'encerrando': return '🛑 encerrando';
        case 'parada': return '⚪ parada';
        case 'iniciando': return '⏳ iniciando';
        default: return `⚪ ${status}`;
    }
}

module.exports = {
    nome: "contas",
    descricao: "Multi-conta: adicionar, listar, limpar e remover números do bot (dono)",
    categoria: "dono",
    aliases: ["conta", "numeros", "accounts", "multiconta"],
    exemplo: "!contas add 258840000000",
    executar: async (sock, msg, args, ctx) => {
        const from = msg.key.remoteJid;
        const contas = ctx.contas;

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
                linhas.push(`${estadoIcone(c.status)} • ${c.id === 'main' ? '⭐ ' : ''}${num}${c.label ? ` (${c.label})` : ''}${extra}`);
            }
            linhas.push('');
            linhas.push('Adicionar: !contas add <número>');
            linhas.push('Remover: !contas rm <número|id>');
            linhas.push('Limpar sessão: !contas limpar <número|id>');

            const texto = `${caixaMulti(['📱 *CONTAS DO BOT*', `(${lista.length} ${lista.length === 1 ? 'número' : 'números'})`])}\n\n` +
                linhas.slice(0, 3).join('\n') + '\n' +
                linhas.slice(3).join('\n') + '\n\n' +
                centro('Cada conta tem sessão e pareamento próprios') + footer();
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        // ===== !contas add <número> =====
        if (['add', 'adicionar', 'nova', 'new'].includes(sub)) {
            const numero = String(resto[0] || '').replace(/[^0-9]/g, '');
            if (!numero) {
                return sock.sendMessage(from, {
                    text: `📱 *Adicionar conta (multi-device)*\n\n*Uso:* ${ctx.config.prefix}contas add <número>\n*Ex:* ${ctx.config.prefix}contas add 258840000000\n\nO código de pareamento aparece aqui em alguns segundos (ou escaneie o QR no painel web).${footer()}`
                }, { quoted: msg });
            }
            await sock.sendMessage(from, { text: `⏳ Adicionando a conta *${numero}*... vou pedir o código de pareamento ao WhatsApp. Aguarde ~10 segundos.${footer()}` }, { quoted: msg });
            const r = await contas.adicionar(numero, msg.key.participant || msg.key.remoteJid);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `❌ Não consegui adicionar: ${r.motivo}${footer()}` }, { quoted: msg });
            }
            const linhas = ['✅ *Conta adicionada!*', `ID: ${r.conta.id}`];
            if (r.codigo) linhas.push(`🔑 *Código de pareamento:* ${r.codigo}`);
            linhas.push('');
            linhas.push('No celular desse número: Ajustes > Dispositivos conectados > Conectar um dispositivo > "Conectar com número de telefone".');
            if (r.erro) linhas.push(`⚠️ Erro ao pedir código: ${r.erro} — tente !contas reiniciar ${r.conta.id}`);
            linhas.push('No painel web (página "Números") você também pode gerar o QR manualmente, só se quiser (botão "Gerar QR" — o QR nunca é gerado sozinho).');
            return sock.sendMessage(from, { text: linhas.join('\n') + footer() }, { quoted: msg });
        }

        // ===== !contas rm <número|id> =====
        if (['rm', 'remover', 'delete', 'apagar'].includes(sub)) {
            const alvo = resto[0];
            if (!alvo) {
                return sock.sendMessage(from, { text: `❌ Indique o número ou ID: ${ctx.config.prefix}contas rm 258840000000${footer()}` }, { quoted: msg });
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
            text: `📱 *Gestão de contas*\n\n• ${ctx.config.prefix}contas — listar\n• ${ctx.config.prefix}contas add <número> — adicionar\n• ${ctx.config.prefix}contas rm <número|id> — remover\n• ${ctx.config.prefix}contas limpar <número|id> — limpar sessão\n• ${ctx.config.prefix}contas reiniciar <número|id> — reconectar${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
