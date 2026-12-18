/**
 * index.js - Ponto de entrada do CarsaiBot (cbot)
 *
 * Fluxo: validacao de configuracao -> conexao WhatsApp -> carga de comandos
 * -> registro de handlers -> reconexao automatica com backoff em caso de queda.
 *
 * Melhorias desta versao (0.1.0):
 * - Reconexao centralizada: todas as quedas recriam o socket e reanexam
 *   todos os comandos (antes, os handlers ficavam presos no socket antigo).
 * - Backoff exponencial entre tentativas, semmartelar o servidor do WhatsApp.
 * - Encerramento gracioso (SIGINT/SIGTERM) sem tentar reconectar depois.
 * - Banco de grupos salvo de forma atomica (sem arquivos corrompidos).
 * - Filtro de mensagens de status/protocolo e protecao contra "!" sem comando.
 */
const startSocket = require('./connection');
const { showBanner, colors, footer } = require('./lib/utils');
const { validateSession } = require('./lib/system');
const { wrapWithSendQueue } = require('./lib/queue');
const { parseButtonPress } = require('./lib/buttons');
const stats = require('./lib/stats');
const { startDashboard } = require('./lib/dashboard');
const botctl = require('./lib/botctl');
const config = require('./configuration');
const owners = require('./lib/owners');
const channels = require('./lib/channels');
const runtimeConfig = require('./lib/runtimeconfig');
const { Boom } = require('@hapi/boom');
const { DisconnectReason } = require('@whiskeysockets/baileys');
const fs = require('fs');
const path = require('path');

// ===================== BANCO DE DADOS DE GRUPOS =====================
const dbPath = path.join(__dirname, 'database', 'groups.json');

function readDB() {
    try {
        if (!fs.existsSync(dbPath)) return {};
        return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    } catch (e) {
        console.log(colors.error(`[BANCO] Falha ao ler ${dbPath}: ${e.message}. Usando banco vazio.`));
        return {};
    }
}

// Grava em arquivo temporario e renomeia: se o processo cair no meio da
// escrita, o JSON nunca fica corrompido pela metade.
function saveDB(data) {
    try {
        const dir = path.dirname(dbPath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        const tmpPath = `${dbPath}.tmp`;
        fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2));
        fs.renameSync(tmpPath, dbPath);
    } catch (e) {
        console.log(colors.error(`[BANCO] Falha ao salvar ${dbPath}: ${e.message}`));
    }
}

// ===================== CARGA DE COMANDOS =====================
function loadCommands() {
    const commands = new Map();
    const commandsFolder = path.join(__dirname, 'commands');

    try {
        if (!fs.existsSync(commandsFolder)) {
            fs.mkdirSync(commandsFolder, { recursive: true });
            console.log(colors.info('[COMANDOS] Diretorio de comandos criado'));
            return commands;
        }

        const commandFiles = fs.readdirSync(commandsFolder).filter(file =>
            file.endsWith('.js') && !file.startsWith('_')
        );

        console.log(colors.info(`[COMANDOS] Encontrados ${commandFiles.length} arquivos de comando`));

        for (const file of commandFiles) {
            try {
                const fullPath = path.join(commandsFolder, file);
                delete require.cache[require.resolve(fullPath)];
                const command = require(fullPath);

                if (command.nome && command.executar) {
                    commands.set(command.nome.toLowerCase(), command);

                    if (command.aliases && Array.isArray(command.aliases)) {
                        command.aliases.forEach(alias => {
                            commands.set(alias.toLowerCase(), command);
                        });
                    }

                    console.log(colors.success(`  OK ${command.nome}`));
                } else {
                    console.log(colors.warning(`  AVISO ${file} - Estrutura invalida (faltam "nome" ou "executar")`));
                }
            } catch (loadError) {
                console.log(colors.error(`  ERRO ${file} - ${loadError.message}`));
            }
        }
    } catch (dirError) {
        console.log(colors.error(`[COMANDOS] Erro ao acessar diretorio: ${dirError.message}`));
    }

    return commands;
}

// ===================== ESTADO GLOBAL =====================
const state = {
    commands: new Map(),
    sock: null,
    shuttingDown: false,
    reconnectAttempts: 0,
    reconnectTimer: null,
    isReconnecting: false,
};

const MAX_BACKOFF_MS = 5 * 60 * 1000; // 5 minutos entre tentativas

// ===================== ANTI-SPAM / ANTI-BAN =====================
// Cooldown por usuário: impede que uma pessoa dispare comandos em rajada
const lastCommandAt = new Map(); // sender -> timestamp do último comando

// Limite global por chat: no max. maxCommandsPerMinute comandos por minuto
const chatCommandLog = new Map(); // jid -> array de timestamps

// Cache do status de admin do bot por grupo (evita groupMetadata a cada msg)
const adminCache = new Map(); // jid -> { isAdmin, expires }

// Dono(s): lista gerenciada por lib/owners.js (padrão 258847545020 e
// 258874512581 + extras adicionados no chat com !dono, só pelos donos)
function isOwner(sender, altSender) {
    return owners.isOwner(sender, altSender);
}

function checkUserCooldown(sender) {
    if (isOwner(sender)) return true;
    const now = Date.now();
    const last = lastCommandAt.get(sender) || 0;
    if (now - last < config.commandCooldown) return false;
    lastCommandAt.set(sender, now);
    return true;
}

function checkChatRate(jid) {
    const now = Date.now();
    const log = (chatCommandLog.get(jid) || []).filter(t => now - t < 60000);
    if (log.length >= config.maxCommandsPerMinute) {
        chatCommandLog.set(jid, log);
        return false;
    }
    log.push(now);
    chatCommandLog.set(jid, log);
    return true;
}

// Consulta se o bot é admin no grupo, com cache de 10 minutos
async function isBotGroupAdmin(sock, jid, botNumber) {
    const cached = adminCache.get(jid);
    if (cached && Date.now() < cached.expires) return cached.isAdmin;

    const metadata = await sock.groupMetadata(jid).catch(() => null);
    if (!metadata) {
        adminCache.set(jid, { isAdmin: false, expires: Date.now() + 30000 });
        return false;
    }
    const admins = metadata.participants
        .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
        .map(p => p.id);
    const isAdmin = admins.includes(botNumber);
    adminCache.set(jid, { isAdmin, expires: Date.now() + (config.adminCacheTTL * 1000) });
    return isAdmin;
}

function invalidateAdminCache(jid) {
    if (jid) adminCache.delete(jid);
}

// ===================== VALIDACAO DE CONFIGURACAO =====================
function validateConfig() {
    const problemas = [];

    if (!config.prefix || typeof config.prefix !== 'string') {
        problemas.push('Prefixo invalido (defina BOT_PREFIX ou edite configuration.js)');
    }
    if (!config.ownerNumbers || config.ownerNumbers.length === 0) {
        problemas.push('Nenhum dono definido (defina OWNER_NUMBERS ou edite configuration.js)');
    }

    if (config.openWeatherKey === 'sua_chave_aqui') {
        console.log(colors.warning('[CONFIG] openWeatherKey ainda usa o valor padrao. O comando !clima nao funcionara ate voce definir sua chave.'));
    }
    if (!config.newsApiKey) {
        console.log(colors.warning('[CONFIG] newsApiKey vazio. O comando !noticias nao funcionara.'));
    }

    for (const problema of problemas) {
        console.log(colors.error(`[CONFIG] ${problema}`));
    }
    return problemas.length === 0;
}

// ===================== RECONEXAO =====================
function scheduleReconnect(motivo) {
    if (state.shuttingDown || state.isReconnecting) return;

    state.isReconnecting = true;
    state.reconnectAttempts += 1;
    const delay = Math.min(5000 * Math.pow(2, state.reconnectAttempts - 1), MAX_BACKOFF_MS);

    console.log(colors.warning(`[CONEXAO] ${motivo}. Reconectando em ${Math.round(delay / 1000)}s (tentativa ${state.reconnectAttempts})...`));

    state.reconnectTimer = setTimeout(() => {
        state.isReconnecting = false;
        startBot();
    }, delay);
}

// ===================== SESSÃO AUTO-LIMPA NA DESCONEXÃO =====================
// Quando o WhatsApp encerra a sessão (logout, banimento, sessão inválida),
// o bot NÃO termina: remove a sessão local, reinicia o socket no MESMO
// processo e volta a exibir QR/código de pareamento (também no painel web).
// Codigos que exigem novo pareamento (Baileys DisconnectReason):
//   loggedOut 401 | forbidden 403 | badSession 500 | multideviceMismatch 411
function limparSessaoNoDisco() {
    const sessionDir = path.join(__dirname, 'lib', 'session_data');
    try {
        fs.rmSync(sessionDir, { recursive: true, force: true });
        return true;
    } catch (e) {
        console.log(colors.error(`[CONEXAO] Falha ao limpar a sessão: ${e.message}`));
        return false;
    }
}

function reiniciarComSessaoNova(motivo) {
    if (state.shuttingDown || state.isReconnecting) return;

    const limpa = limparSessaoNoDisco();
    console.log(colors.error(`[CONEXAO] ${motivo}`));
    console.log(colors.warning(
        limpa
            ? '[CONEXAO] Sessão limpa AUTOMATICAMENTE. Gerando novo pareamento (QR/código no painel web)...'
            : '[CONEXAO] Vou tentar reconectar mesmo assim...'
    ));
    stats.pushLog('warning', `Sessão deslogada pelo WhatsApp — sessão limpa automaticamente (${motivo})`);

    // Fecha o socket antigo e sobe um novo dentro do mesmo processo:
    // o painel web continua no ar com o QR novo pronto para parear.
    state.shuttingDown = true;
    try { if (state.sock) state.sock.end(new Error(motivo)); } catch (_) { /* já fechado */ }
    if (state.reconnectTimer) clearTimeout(state.reconnectTimer);
    try { require('./lib/botstate').setStatus('reconectando'); } catch (_) { /* */ }

    setTimeout(() => {
        state.shuttingDown = false;
        state.isReconnecting = false;
        state.reconnectAttempts = 0;
        startBot().catch((e) => scheduleReconnect(`Falha após limpar sessão: ${e.message}`));
    }, 2000);
}

function onConnectionUpdate(sock, update) {
    const { connection, lastDisconnect } = update;

    if (connection === 'open') {
        state.reconnectAttempts = 0;
        console.log(colors.success('[CONEXAO] Bot conectado com sucesso! - CarsaiBot'));
    }

    if (connection === 'close') {
        const errorCode = lastDisconnect?.error instanceof Boom
            ? lastDisconnect.error?.output?.statusCode
            : undefined;

        if (state.shuttingDown) {
            console.log(colors.info('[CONEXAO] Encerramento solicitado. Nao vamos reconectar.'));
            return;
        }

        // Sessões mortas: WhatsApp deslogou / sessão corrompida / conta banida.
        // Limpa a sessão automaticamente e volta para o pareamento — sem
        // encerrar o processo e sem pedir ao dono para rodar limpeza manual.
        if (
            errorCode === DisconnectReason.loggedOut ||
            errorCode === DisconnectReason.forbidden ||
            errorCode === DisconnectReason.badSession ||
            errorCode === DisconnectReason.multideviceMismatch
        ) {
            const nome = DisconnectReason[errorCode] || String(errorCode);
            reiniciarComSessaoNova(`Sessão encerrada pelo WhatsApp (${nome}, código ${errorCode})`);
            return;
        }

        if (errorCode === DisconnectReason.connectionReplaced) {
            scheduleReconnect('Sessao substituida por outra conexao aberta com a mesma conta');
            return;
        }

        scheduleReconnect(`Conexao fechada (codigo ${errorCode ?? 'desconhecido'})`);
    }
}

// ===================== HANDLERS DE MENSAGENS =====================
function extractText(msg) {
    const m = msg.message;
    if (!m) return '';

    // Respostas de BOTÕES (buttonsMessage / interactiveMessage): convertidas
    // em texto de comando para o fluxo normal (ex: cmd:ping -> "!ping")
    const press = parseButtonPress(msg);
    if (press && press.text) return press.text;

    return (
        m.conversation ||
        m.extendedTextMessage?.text ||
        m.imageMessage?.caption ||
        m.videoMessage?.caption ||
        m.documentWithCaptionMessage?.message?.documentMessage?.caption ||
        ''
    );
}

// (isBotAdmin antigo removido: substituido por isBotGroupAdmin com cache)

function registerMessageHandlers(sock) {
    // ---- Comandos, antilink e auto-sticker ----
    sock.ev.on('messages.upsert', async (m) => {
        try {
            // m.type: 'notify' = chats/grupos; 'newsletter' = mensagens de CANAIS.
            // Sem aceitar 'newsletter' o bot nunca responde dentro dos canais.
            if (m.type !== 'notify' && m.type !== 'newsletter') return;

            const msg = m.messages[0];
            if (!msg.message) return;

            const from = msg.key.remoteJid || '';
            // Ignora status, listas de broadcast e mensagens de protocolo
            if (from === 'status@broadcast' || from.endsWith('@broadcast')) return;
            if (msg.message.protocolMessage || msg.message.reactionMessage || msg.message.senderKeyDistributionMessage) return;

            const isGroup = from.endsWith('@g.us');
            const isChannel = from.endsWith('@newsletter'); // Canais (newsletter)
            let { sender, altSender } = owners.getSenderIdentifiers(msg);
            const userName = msg.pushName || 'Usuario';
            const botNumber = sock.user?.id ? `${sock.user.id.split(':')[0]}@s.whatsapp.net` : '';

            // Em CANAIS o WhatsApp não envia o autor no key (posts são anónimos
            // para seguidores). Se a mensagem foi enviada pela própria conta do
            // bot (fromMe — ex: dono ligado ao número do bot), é tratada como dono.
            const ehDonoNoCanal = (isChannel && msg.key.fromMe && !!botNumber) || owners.isOwner(sender, altSender);
            if (isChannel && msg.key.fromMe && botNumber) sender = botNumber;

            // Aprende mapeamento LID -> dono (para comunidades/canais LID)
            owners.noteSender(sender, altSender);

            // Analytics para o painel web (privado / grupo / canal)
            stats.incMsgIn(isGroup ? 'grupo' : isChannel ? 'canal' : 'privado');

            const text = extractText(msg);
            if (!text) return;

            console.log(colors.info(`[MSG] ${userName}: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`));

            // ===== CANAIS (newsletter): o bot só age nos canais REGISTADOS
            // pelo dono (database/canais.json) — não lê todos os canais.
            // Exceção: o próprio dono pode usar !canais / !id / !ping dentro
            // de um canal ainda não registado, para o poder registar com
            // "!canais add aqui".
            if (isChannel) {
                if (!config.allowNewsletters) return;
                const registado = channels.isRegistered(from);
                if (!registado) {
                    const cmdNome = text.startsWith(config.prefix)
                        ? text.slice(config.prefix.length).trim().split(/ +/)[0].toLowerCase()
                        : '';
                    const restoCmd = text.startsWith(config.prefix)
                        ? text.slice(config.prefix.length).trim().split(/ +/).slice(1)
                        : [];
                    // Dono identificado (fromMe/participante) pode gerir canais;
                    // post anónimo num canal NÃO registado só permite o bootstrap
                    // "!canais add aqui" (registar o próprio canal — ver canais.js).
                    const anonimoAddAqui = cmdNome === 'canais'
                        && ['add', 'adicionar'].includes((restoCmd[0] || '').toLowerCase())
                        && ['aqui'].includes((restoCmd[1] || '').toLowerCase());
                    const podeGerir = (['canais', 'id', 'canalid', 'ping'].includes(cmdNome) && ehDonoNoCanal) || anonimoAddAqui;
                    if (!podeGerir) {
                        console.log(colors.warning(`[CANAL] Ignorando ${from} (não registado — só os canais do dono são lidos)`));
                        return;
                    }
                }
            }

            // ===== PORTÃO DE GRUPO: bot responde apenas onde é ADMIN =====
            // Privado sempre responde. Em grupos sem admin, comandos são
            // ignorados silenciosamente (com aviso no log, sem mensagem).
            if (isGroup && config.requireBotAdminInGroups && botNumber) {
                const botIsAdmin = await isBotGroupAdmin(sock, from, botNumber);
                if (!botIsAdmin) {
                    console.log(colors.warning(`[GRUPO] Ignorando "${text.substring(0, 30)}" em ${from} (bot nao e admin)`));
                    return;
                }
            }

            // ===== ANTILINK =====
            if (isGroup && config.antilink && text.includes('chat.whatsapp.com')) {
                const db = readDB();
                const antilinkActive = db[from]?.antilink || false;

                if (antilinkActive) {
                    const metadata = await sock.groupMetadata(from).catch(() => null);
                    const admins = metadata
                        ? metadata.participants.filter(p => p.admin !== null).map(p => p.id)
                        : [];
                    const isAdmin = admins.includes(sender);

                    if (metadata && !isAdmin) {
                        console.log(colors.warning(`[ANTILINK] Link detectado de ${userName}`));
                        try {
                            await sock.sendMessage(from, { delete: msg.key });
                            await sock.groupParticipantsUpdate(from, [sender], 'remove');
                            invalidateAdminCache(from);
                        } catch (err) {
                            console.log(colors.error(`[ANTILINK] Falha ao remover ${sender}: ${err.message}. Verifique se o bot e administrador do grupo.`));
                        }
                        return;
                    }
                }
            }

            // ===== COMANDOS =====
            if (text.startsWith(config.prefix)) {
                const args = text.slice(config.prefix.length).trim().split(/ +/);
                const commandName = (args.shift() || '').toLowerCase();

                // "!" sem comando
                if (!commandName) return;

                // Comando embutido: reload (apenas dono)
                if (commandName === 'reload') {
                    if (!isOwner(sender)) {
                        await sock.sendMessage(from, { text: 'Apenas o dono do bot pode usar este comando. - CarsaiBot' });
                        return;
                    }
                    state.commands = loadCommands();
                    await sock.sendMessage(from, {
                        text: `Comandos recarregados! Total: ${state.commands.size} comandos disponiveis. - CarsaiBot`
                    });
                    return;
                }

                // ===== PROTEÇÕES ANTI-SPAM (antes de executar qualquer comando) =====
                // 1) Cooldown por usuário
                if (!checkUserCooldown(sender)) {
                    console.log(colors.warning(`[ANTISPAM] ${userName} em cooldown (${config.commandCooldown}ms)`));
                    await sock.sendMessage(from, {
                        text: `⏳ *Calma aí!* Aguarde alguns segundos antes de usar outro comando. (anti-spam)${footer()}`
                    }).catch(() => {});
                    return;
                }
                // 2) Limite de comandos por chat por minuto
                if (!checkChatRate(from)) {
                    console.log(colors.warning(`[ANTISPAM] Limite de ${config.maxCommandsPerMinute} cmd/min atingido em ${from}`));
                    await sock.sendMessage(from, {
                        text: `🚦 *Muitos comandos por minuto!* Aguarde um momento antes de continuar.${footer()}`
                    }).catch(() => {});
                    return;
                }

                console.log(colors.info(`[CMD] ${commandName} por ${userName}`));
                stats.incCmd(commandName);
                stats.pushLog('info', `[CMD] !${commandName} por ${userName} em ${isGroup ? 'grupo' : isChannel ? 'canal' : 'privado'}`);

                try {
                    await sock.sendPresenceUpdate('composing', from);
                } catch (_) { /* presenca e best-effort */ }

                const command = state.commands.get(commandName);

                if (command) {
                    try {
                        await command.executar(sock, msg, args, { readDB, saveDB, config, state, isOwner, isBotGroupAdmin, invalidateAdminCache, owners, channels });
                        console.log(colors.success(`[CMD] ${commandName} executado com sucesso`));
                    } catch (error) {
                        console.log(colors.error(`[CMD] Erro ao executar ${commandName}: ${error.message}`));
                        if (error.stack) console.log(error.stack);
                        stats.incError();
                        stats.pushLog('error', `!${commandName} falhou: ${error.message}`);

                        await sock.sendMessage(from, {
                            text: '❌ Ocorreu um erro ao executar este comando.\n\n' +
                                  'Erro técnico: ' + String(error.message).substring(0, 150) +
                                  footer()
                        }).catch(() => {});
                    }
                } else {
                    console.log(colors.warning(`[CMD] Comando desconhecido: ${commandName}`));

                    // Sugere comando similar
                    const availableCommands = Array.from(state.commands.keys());
                    const similarCommand = availableCommands.find(cmd =>
                        cmd.includes(commandName) || commandName.includes(cmd)
                    );

                    let response = `❓ Comando "${commandName}" não encontrado.`;
                    if (similarCommand) {
                        response += `\nVocê quis dizer "${config.prefix}${similarCommand}"?`;
                    }
                    response += `\n\nUse "${config.prefix}menu" para ver todos os comandos disponiveis.${footer()}`;

                    await sock.sendMessage(from, { text: response }).catch(() => {});
                }
            }
            // ===== AUTO-STICKER =====
            else if (config.autoSticker && (msg.message.imageMessage || msg.message.videoMessage)) {
                const caption = msg.message.imageMessage?.caption || msg.message.videoMessage?.caption;
                if (caption === 's' || caption === 'S' || caption === 'figurinha' || caption === 'sticker') {
                    console.log(colors.info(`[STICKER] Solicitado por ${userName}`));

                    try {
                        const stickerCommand = state.commands.get('sticker') || state.commands.get('figurinha') || state.commands.get('s');
                        if (stickerCommand) {
                            await stickerCommand.executar(sock, msg, [], { readDB, saveDB, config, state });
                        } else {
                            await sock.sendMessage(from, {
                                text: `Comando de sticker nao disponivel. Use ${config.prefix}figurinha${footer()}`
                            }).catch(() => {});
                        }
                    } catch (stickerError) {
                        console.log(colors.error(`[STICKER] Erro: ${stickerError.message}`));
                    }
                }
            }
        } catch (generalError) {
            console.log(colors.error(`[ERRO GERAL] no processamento: ${generalError.message}`));
            if (generalError.stack) console.log(generalError.stack);
        }
    });

    // ---- Boas-vindas / despedida ----
    sock.ev.on('group-participants.update', async (anu) => {
        try {
            const from = anu.id;
            if (!from || !from.endsWith('@g.us')) return;

            const metadata = await sock.groupMetadata(from).catch(() => null);
            if (!metadata) return;

            if (anu.action === 'promote' || anu.action === 'demote') {
                invalidateAdminCache(from);
            }

            for (const participant of anu.participants) {
                const id = typeof participant === 'string' ? participant : participant.id;
                const cleanNumber = id.split('@')[0];

                if (anu.action === 'add') {
                    const welcome = `╭─⌈ 🎉 *BEM-VINDO(A)!* ⌋─╮\n│\n` +
                        `├ 👤 Ola @${cleanNumber}!\n` +
                        `├ 📍 Grupo: *${metadata.subject}*\n` +
                        `├ 📜 Regras: ${metadata.desc ? metadata.desc.substring(0, 100) + '...' : 'Sem descricao.'}\n│\n` +
                        `├ 🤖 Eu sou o *${config.botName}*\n` +
                        `├ ✍️ Digite *${config.prefix}menu* para ver tudo!\n` +
                        `╰───────────────╯\n` +
                        `Divirta-se e siga as regras!${footer()}`;
                    await sock.sendMessage(from, { text: welcome, mentions: [id] }).catch(() => {});
                } else if (anu.action === 'remove') {
                    const goodbye = `👋 *Até logo!*\n\n@${cleanNumber} saiu do grupo *${metadata.subject}*.\nEsperamos que volte um dia!${footer()}`;
                    await sock.sendMessage(from, { text: goodbye, mentions: [id] }).catch(() => {});
                }
            }
        } catch (err) {
            console.log(colors.error(`[GRUPO] Erro no evento group-participants.update: ${err.message}`));
        }
    });
}

// ===================== CONTROLE OPERACIONAL (painel web) =====================
// Reinício e limpeza de sessão DENTRO do mesmo processo — funciona igual
// na hospedagem, no PC e no Termux (não depende da plataforma reiniciar).
function registrarBotctl() {
    botctl.register('restart', () => {
        console.log(colors.info('[CONTROLE] Reiniciando a conexão do bot (pedido pelo painel)...'));
        state.shuttingDown = true; // bloqueia reconexão automática durante a troca
        try { if (state.sock) state.sock.end(new Error('Reinício solicitado pelo painel')); } catch (_) { /* já fechado */ }
        if (state.reconnectTimer) clearTimeout(state.reconnectTimer);
        try { require('./lib/botstate').setStatus('conectando'); } catch (_) { /* */ }
        setTimeout(() => {
            state.shuttingDown = false;
            state.isReconnecting = false;
            state.reconnectAttempts = 0;
            startBot().catch((e) => scheduleReconnect(`Falha ao reiniciar: ${e.message}`));
        }, 1500);
        return { ok: true };
    });

    botctl.register('wipeSession', () => {
        const sessionDir = path.join(__dirname, 'lib', 'session_data');
        try {
            fs.rmSync(sessionDir, { recursive: true, force: true });
            console.log(colors.warning('[CONTROLE] Sessão removida (lib/session_data) — novo pareamento necessário'));
        } catch (e) {
            console.log(colors.error(`[CONTROLE] Falha ao remover a sessão: ${e.message}`));
            return { ok: false, motivo: e.message };
        }
        state.shuttingDown = true;
        try { if (state.sock) state.sock.end(new Error('Sessão limpa pelo painel')); } catch (_) { /* já fechado */ }
        if (state.reconnectTimer) clearTimeout(state.reconnectTimer);
        try { require('./lib/botstate').setStatus('iniciando'); } catch (_) { /* */ }
        stats.pushLog('warning', 'Sessão limpa pelo painel — escaneie o novo QR ou use o código de pareamento');
        setTimeout(() => {
            state.shuttingDown = false;
            state.isReconnecting = false;
            state.reconnectAttempts = 0;
            startBot().catch((e) => scheduleReconnect(`Falha ao reiniciar: ${e.message}`));
        }, 1500);
        return { ok: true };
    });
}

// ===================== BOOT =====================
async function startBot() {
    const rawSock = await startSocket();

    // Envolve o socket com a fila anti-ban: TODAS as mensagens enviadas
    // por qualquer comando passam a ter atraso entre si (protecao contra
    // banimento e spam). Ver lib/queue.js
    const sock = wrapWithSendQueue(rawSock);
    state.sock = sock;

    // Recarrega os comandos a cada boot/reconexao para pegar alteracoes no disco
    state.commands = loadCommands();

    // ===== Provedores de dados do painel web (dashboard + analytics) =====
    stats.setGroupsProvider(async () => {
        const s = state.sock;
        if (!s) return [];
        const out = [];
        for (const [jid, cached] of adminCache.entries()) {
            const metadata = await s.groupMetadata(jid).catch(() => null);
            out.push({
                jid,
                nome: metadata?.subject || jid,
                membros: metadata?.participants?.length ?? null,
                botAdmin: !!cached.isAdmin,
            });
        }
        return out;
    });
    stats.setCommandsProvider(() => {
        const seen = new Set();
        const out = [];
        for (const [, cmd] of state.commands) {
            if (seen.has(cmd.nome)) continue;
            seen.add(cmd.nome);
            out.push({
                nome: cmd.nome,
                descricao: cmd.descricao || '',
                categoria: cmd.categoria || 'geral',
                aliases: Array.isArray(cmd.aliases) ? cmd.aliases : [],
            });
        }
        return out;
    });

    sock.ev.on('connection.update', (update) => onConnectionUpdate(sock, update));
    registerMessageHandlers(sock);

    console.log(colors.success(`\n${config.botName} v${config.versao} iniciado!`));
    console.log(colors.info(`Prefixo: ${config.prefix}`));
    console.log(colors.info(`Comandos carregados: ${state.commands.size}`));
    console.log(colors.info(`Fuso horario: ${config.timezone}`));
    if (config.dashboard.enabled) {
        console.log(colors.info(`Painel web: ${config.dashboard.publicUrl} (porta ${config.dashboard.port})`));
        console.log(colors.info(`Atraso anti-ban: ${(config.messageDelay / 1000).toFixed(1)}-${((config.messageDelay + config.messageJitter) / 1000).toFixed(1)}s com "Digitando..."\n`));
    }

    return sock;
}

// ===================== ENCERRAMENTO GRACIOSO =====================
function gracefulShutdown(signal) {
    if (state.shuttingDown) return;
    state.shuttingDown = true;

    try { require('./lib/botstate').setStatus('encerrando'); } catch (_) {}
    stats.persist();

    console.log(colors.info(`\n[SAIDA] Recebido ${signal}. Encerrando o bot com seguranca...`));

    if (state.reconnectTimer) clearTimeout(state.reconnectTimer);

    try {
        if (state.sock) state.sock.end(new Error('Encerramento manual'));
    } catch (_) { /* socket pode ja estar fechado */ }

    setTimeout(() => process.exit(0), 500);
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Erros nao capturados: mantem o bot vivo sempre que possivel
process.on('uncaughtException', (err) => {
    console.log(colors.error(`[ERRO NAO CAPTURADO] ${err.message}`));
    if (err.stack) console.log(err.stack);
});

process.on('unhandledRejection', (reason) => {
    console.log(colors.error(`[PROMISE REJEITADA] ${reason}`));
});

// ===================== MAIN =====================
async function main() {
    showBanner();

    registrarBotctl();

    // ===== CONFIGURAÇÕES ALTERADAS NO CHAT (!config set ...): aplicadas
    // por cima dos valores padrão do configuration.js a cada arranque
    try {
        const aplicados = runtimeConfig.aplicarSalvos();
        if (aplicados > 0) {
            console.log(colors.info(`[CONFIG] ${aplicados} configuração(ões) alterada(s) no chat reaplicada(s) (database/config.json)`));
        }
    } catch (_) { /* nunca bloqueia o arranque */ }

    // Verificacao de chave de ativacao
    if (!validateSession(config.activationKey)) {
        console.log(colors.error('\n[ERRO DE ATIVACAO]'));
        console.log(colors.warning('Chave de ativacao invalida ou ausente no arquivo configuration.js'));
        console.log(colors.info('Por favor, insira uma chave valida para iniciar o bot.\n'));
        process.exit(1);
    }

    if (!validateConfig()) {
        console.log(colors.warning('[CONFIG] Corrija os problemas acima para um funcionamento completo. Iniciando mesmo assim...\n'));
    }

    // ===== PAINEL WEB: inicia ANTES da conexão do WhatsApp =====
    // Assim a plataforma (freesrv/wispbyte) vê a porta aberta de imediato
    // (evita restart em loop por health check) e o QR fica disponível no
    // navegador para parear sem acesso ao terminal.
    if (config.dashboard.enabled) {
        try {
            startDashboard();
        } catch (err) {
            console.log(colors.error(`[PAINEL] Não foi possível iniciar o dashboard: ${err.message}`));
        }
    }

    try {
        await startBot();
    } catch (err) {
        console.log(colors.error(`[ERRO FATAL] Falha ao iniciar: ${err.message}`));
        if (err.stack) console.log(err.stack);
        scheduleReconnect('Falha na inicializacao do socket');
    }
}

main();

/* CarsaiBot - cbot - carsai */
