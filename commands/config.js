/**
 * commands/config.js - Configurações do bot pelo chat (apenas donos)
 *
 * Permite ao dono alterar configurações (API keys, prefixo, atrasos,
 * modos, senha do painel...) SEM editar configuration.js nem reiniciar:
 *
 *   !config                       -> lista todas as chaves editáveis
 *   !config ia                    -> configuração da IA (provedores, chaves)
 *   !config ia provedor gemini    -> muda o provedor de IA
 *   !config ia chave SUA_CHAVE    -> guarda a chave da IA (fora do repo)
 *   !config ia testar             -> testa a IA configurada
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
const ai = require('../lib/ai');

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

        // ---------- !config ia (IA multi-provedor) ----------
        if (acao === 'ia' || acao === 'ai') {
            const sub = (resto[0] || '').toLowerCase();
            const valorSub = resto.slice(1).join(' ').trim();
            const st = ai.statusTexto();

            // !config ia -> estado + provedores disponíveis
            if (!sub || sub === 'estado' || sub === 'status' || sub === 'lista') {
                let texto = `🤖 *Configuração da IA*\n\n`;
                texto += `⚙️ *Provedor:* \`${st.provedor}\` — ${st.nome}\n`;
                texto += `🧠 *Modelo:* \`${st.modelo || '(padrão do provedor)'}\`\n`;
                texto += `🔑 *Chave:* ${st.chave}\n`;
                texto += `🌐 *BaseUrl:* ${st.baseUrl}\n`;
                if (st.precisaChave) texto += `⚠️ Este provedor EXIGE chave de IA (sem ela o fallback grátis entra em ação)\n`;
                texto += `\n*Provedores disponíveis:*\n`;
                for (const [id, p] of Object.entries(ai.PROVEDORES)) {
                    const marca = id === st.provedor ? ' ✅' : '';
                    texto += `• \`${id}\` — ${p.nome}${p.chaveNecessaria ? ' (chave)' : ''}${marca}\n`;
                }
                texto += `\n*Comandos:*\n`;
                texto += `• !config ia provedor <nome>\n`;
                texto += `• !config ia chave <API_KEY>\n`;
                texto += `• !config ia modelo <modelo>\n`;
                texto += `• !config ia baseurl <url> (provedor custom)\n`;
                texto += `• !config ia testar [pergunta]${footer()}`;
                return sock.sendMessage(from, { text: texto }, { quoted: msg });
            }

            // !config ia provedor <nome>
            if (sub === 'provedor' || sub === 'provider') {
                const nome = valorSub.toLowerCase().trim();
                if (!ai.PROVEDORES[nome]) {
                    return sock.sendMessage(from, {
                        text: `❌ Provedor inválido: "${nome}".\n\nDisponíveis: ${Object.keys(ai.PROVEDORES).map(p => `\`${p}\``).join(', ')}${footer()}`
                    }, { quoted: msg });
                }
                const r = ai.definir('provedor', nome);
                if (!r.ok) return sock.sendMessage(from, { text: `⚠️ ${r.motivo}${footer()}` }, { quoted: msg });
                const p = ai.PROVEDORES[nome];
                return sock.sendMessage(from, {
                    text: `✅ *Provedor de IA definido:* \`${nome}\` — ${p.nome}\n\n🧠 Modelo padrão: \`${p.modeloPadrao || '(defina com !config ia modelo)'}\`${p.chaveNecessaria ? '\n🔑 Defina a chave com *!config ia chave SUA_CHAVE*' : ''}\n\nGuardei em database/ai.json (não vai para o repositório).${footer()}`
                }, { quoted: msg });
            }

            // !config ia chave <API_KEY>
            if (sub === 'chave' || sub === 'key' || sub === 'api') {
                if (!valorSub) {
                    return sock.sendMessage(from, {
                        text: `❌ Indique a chave. *Exemplo:* !config ia chave AIzaSy...\n\n🔐 Chaves grátis: Gemini em aistudio.google.com | OpenRouter tem modelos :free${footer()}`
                    }, { quoted: msg });
                }
                ai.definir('chave', valorSub);
                return sock.sendMessage(from, {
                    text: `✅ *Chave da IA guardada:* ${ai.mascararChave(valorSub)}\n\nProvedor atual: \`${st.provedor}\`. Teste com *!config ia testar*.${footer()}`
                }, { quoted: msg });
            }

            // !config ia modelo <modelo>
            if (sub === 'modelo' || sub === 'model') {
                if (!valorSub) {
                    const p = ai.PROVEDORES[st.provedor];
                    let texto = `❌ Indique o modelo. *Sugeridos para \`${st.provedor}\`:*\n`;
                    (p.modelosSugeridos || []).forEach(m => { texto += `• \`${m}\`\n`; });
                    texto += `\n*Exemplo:* !config ia modelo ${p.modeloPadrao || 'nome-do-modelo'}${footer()}`;
                    return sock.sendMessage(from, { text: texto }, { quoted: msg });
                }
                ai.definir('modelo', valorSub);
                return sock.sendMessage(from, {
                    text: `✅ *Modelo da IA definido:* \`${valorSub}\`\n\nTeste com *!config ia testar*${footer()}`
                }, { quoted: msg });
            }

            // !config ia baseurl <url>
            if (sub === 'baseurl' || sub === 'url' || sub === 'base') {
                if (!valorSub || !/^https?:\/\//.test(valorSub)) {
                    return sock.sendMessage(from, {
                        text: `❌ Indique uma URL completa (https://...).\n\n*Exemplo:* !config ia baseurl https://api.exemplo.com/v1\n\n💡 Use com provedor \`custom\` para qualquer API OpenAI-compatível.${footer()}`
                    }, { quoted: msg });
                }
                ai.definir('baseUrl', valorSub);
                return sock.sendMessage(from, {
                    text: `✅ *BaseUrl da IA definida:* ${valorSub}${footer()}`
                }, { quoted: msg });
            }

            // !config ia testar [pergunta]
            if (sub === 'testar' || sub === 'test') {
                const pergunta = valorSub || 'Diz "olá" e indica o modelo que és, em uma frase.';
                await sock.sendMessage(from, { text: `⏳ Testando IA (\`${st.provedor}\`)...${footer()}` }, { quoted: msg });
                try {
                    const r = await ai.ask(pergunta);
                    return sock.sendMessage(from, {
                        text: `✅ *IA a funcionar!*\n\n⚙️ Provedor: \`${r.provedor}\`\n🧠 Modelo: \`${r.modelo || '(padrão)'}\`${r.usadoFallback ? '\n⚠️ Entrou o FALLBACK grátis (o provedor principal falhou — verifique chave/modelo)' : ''}\n\n💬 *Resposta:* ${r.texto.slice(0, 800)}${footer()}`
                    }, { quoted: msg });
                } catch (e) {
                    return sock.sendMessage(from, {
                        text: `❌ *Teste de IA falhou:*\n\n${e.message.slice(0, 800)}${footer()}`
                    }, { quoted: msg });
                }
            }

            return sock.sendMessage(from, {
                text: `❌ Subcomando inválido. *Uso:*\n\n• !config ia (estado)\n• !config ia provedor <nome>\n• !config ia chave <API_KEY>\n• !config ia modelo <modelo>\n• !config ia baseurl <url>\n• !config ia testar${footer()}`
            }, { quoted: msg });
        }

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
        texto += `*Uso:* !config set <chave> <valor>\n*Ver:* !config get <chave>\n*Tipos:* !config tipos\n*IA:* !config ia (provedores, chaves, modelo)\n\n`;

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
