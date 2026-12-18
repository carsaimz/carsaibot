/**
 * commands/config.js - Configurações do bot pelo chat (apenas donos)
 *
 * Permite ao dono alterar configurações (API keys, prefixo, atrasos,
 * modos, senha do painel...) SEM editar configuration.js nem reiniciar:
 *
 *   !config                       -> lista todas as chaves editáveis
 *   !config get <chave>           -> mostra o valor atual (secrets mascarados)
 *   !config set <chave> <valor>   -> altera e aplica na hora
 *   !config reset <chave>         -> volta ao valor padrão
 *   !config tipos                 -> explica os tipos aceites
 *
 * Exemplos:
 *   !config set openWeatherKey ab12cd34ef56...
 *   !config set messageDelay 5000
 *   !config set simulateTyping sim
 *   !config set dashboard.password novaSenha
 *
 * As alterações ficam guardadas em database/config.json e são reaplicadas
 * automaticamente a cada arranque do bot.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');
const owners = require('../lib/owners');
const runtimeConfig = require('../lib/runtimeconfig');

module.exports = {
    nome: "config",
    descricao: "Ver/alterar configurações do bot no chat (só donos)",
    categoria: "dono",
    aliases: ["configuracao", "configurar", "configs"],
    exemplo: "!config set openWeatherKey SUA_CHAVE",
    executar: async (sock, msg, commandArgs) => {
        const from = msg.key.remoteJid;
        const { sender, altSender } = owners.getSenderIdentifiers(msg);

        if (!owners.isOwner(sender, altSender)) {
            return sock.sendMessage(from, {
                text: `❌ Comando restrito aos donos do bot.${footer()}`
            }, { quoted: msg });
        }

        const acao = (commandArgs[0] || '').toLowerCase() || 'lista';
        const resto = commandArgs.slice(1);

        // ---------- !config tipos ----------
        if (acao === 'tipos' || acao === 'ajuda' || acao === 'help') {
            let texto = `📖 *Tipos aceites pelo !config set*\n\n`;
            texto += `• *texto* — qualquer palavra/frase\n`;
            texto += `• *numero* — apenas dígitos (ms, contagens)\n`;
            texto += `• *sim/nao* — sim | nao | true | false | 1 | 0\n`;
            texto += `• *segredo* — chaves de API e senhas (aparecem mascaradas na lista)\n\n`;
            texto += `*Exemplos:*\n`;
            texto += `• !config set openWeatherKey CHAVE_DA_API\n`;
            texto += `• !config set messageDelay 5000\n`;
            texto += `• !config set simulateTyping sim\n`;
            texto += `• !config set prefix !${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        }

        // ---------- !config get <chave> ----------
        if (acao === 'get' || acao === 'ver') {
            const chave = (resto[0] || '').trim();
            if (!chave) {
                return sock.sendMessage(from, { text: `❌ Indique a chave. *Exemplo:* !config get openWeatherKey${footer()}` }, { quoted: msg });
            }
            if (!runtimeConfig.ESQUEMA[chave]) {
                return sock.sendMessage(from, { text: `❌ Chave desconhecida: "${chave}". Use *!config* para ver as chaves disponíveis.${footer()}` }, { quoted: msg });
            }
            const valor = runtimeConfig.getValor(chave);
            if (valor === undefined) {
                return sock.sendMessage(from, { text: `❌ Chave desconhecida: "${chave}". Use *!config* para ver a lista.${footer()}` }, { quoted: msg });
            }
            const valorSeguro = runtimeConfig.mascarar(chave, valor);
            return sock.sendMessage(from, {
                text: `⚙️ *${chave}* = \`${String(valorSeguro)}\`${footer()}`
            }, { quoted: msg });
        }

        // ---------- !config set <chave> <valor> ----------
        if (acao === 'set' || acao === 'definir' || acao === 'alterar') {
            const chave = (resto[0] || '').trim();
            const valor = resto.slice(1).join(' ').trim();
            if (!chave || !valor) {
                return sock.sendMessage(from, {
                    text: `❌ *Uso:* !config set <chave> <valor>\n\n*Exemplo:* !config set openWeatherKey ab12cd34\n\nUse *!config* para ver as chaves e *!config tipos* para os formatos.${footer()}`
                }, { quoted: msg });
            }
            const r = runtimeConfig.definir(chave, valor);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `⚠️ ${r.motivo}${footer()}` }, { quoted: msg });
            }
            let texto = `✅ *Configuração aplicada!*\n\n⚙️ *${chave}* = \`${String(runtimeConfig.mascarar(chave, r.valor))}\`\n\nGuardado em database/config.json (sobrevive a reinícios).`;
            if (r.precisaReinicioPainel) {
                texto += `\n\nℹ️ Configurações do painel web aplicam-se na próxima reinicialização (use !reload ou reinicie no painel).`;
            }
            return sock.sendMessage(from, { text: texto + footer() }, { quoted: msg });
        }

        // ---------- !config reset <chave> ----------
        if (acao === 'reset' || acao === 'padrao') {
            const chave = (resto[0] || '').trim();
            if (!chave) {
                return sock.sendMessage(from, { text: `❌ Indique a chave. *Exemplo:* !config reset messageDelay${footer()}` }, { quoted: msg });
            }
            const r = runtimeConfig.redefinir(chave);
            if (!r.ok) {
                return sock.sendMessage(from, { text: `⚠️ ${r.motivo}${footer()}` }, { quoted: msg });
            }
            return sock.sendMessage(from, {
                text: `✅ *${chave}* voltou ao valor padrão do configuration.js.${footer()}`
            }, { quoted: msg });
        }

        // ---------- !config (lista) ----------
        const itens = runtimeConfig.listar();
        let texto = `⚙️ *Configurações do bot* (${itens.length} chaves editáveis)\n\n`;
        texto += `*Uso:* !config set <chave> <valor>\n*Ver:* !config get <chave>\n*Tipos:* !config tipos\n\n`;

        const grupos = { segredo: [], 'sim/nao': [], numero: [], texto: [] };
        for (const it of itens) grupos[it.tipo].push(it);

        texto += `🔐 *API keys e senhas:*\n`;
        grupos.segredo.forEach(it => { texto += `• \`${it.chave}\` = ${it.valor}${it.alteradaNoChat ? ' ✏️' : ''}\n`; });
        texto += `\n🔀 *Modos (sim/nao):*\n`;
        grupos['sim/nao'].forEach(it => { texto += `• \`${it.chave}\` = ${it.valor}${it.alteradaNoChat ? ' ✏️' : ''}\n`; });
        texto += `\n⏱️ *Números:*\n`;
        grupos.numero.forEach(it => { texto += `• \`${it.chave}\` = ${it.valor}${it.alteradaNoChat ? ' ✏️' : ''}\n`; });
        texto += `\n📝 *Texto:*\n`;
        grupos.texto.forEach(it => { texto += `• \`${it.chave}\` = ${it.valor}${it.alteradaNoChat ? ' ✏️' : ''}\n`; });

        texto += `\n✏️ = alterada no chat (guardada em database/config.json)\n`;
        texto += `\n👥 *Donos:* geridos com !dono (agora: ${owners.getOwners().length})${footer()}`;
        return sock.sendMessage(from, { text: texto }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
