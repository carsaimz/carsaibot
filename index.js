/**
 * index.js - Ponto de entrada do CarsaiBot (multi-conta)
 *
 * Fluxo: validação de configuração -> conexão WhatsApp (uma conta ou
 * VÁRIAS em multi-device) -> carga de comandos -> registro de handlers
 * -> reconexão automática com backoff, SEMPRE preservando a sessão.
 *
 * Novidades (0.1.0):
 * - MULTI-CONTA: a conta principal + contas extra (!contas add <número>
 *   no chat, ou no painel web). Cada número tem sessão, socket e fila
 *   anti-ban próprios; tudo corre no mesmo processo.
 * - SESSÃO SÓ MORRE NA DESVINCULAÇÃO: a sessão em disco sobrevive a
 *   reinícios, quedas de rede e falhas de arranque. Só é limpa quando o
 *   WhatsApp informa loggedOut (401) = número desvinculado, ou quando o
 *   dono pede no painel/comando — e nesse caso vai para uma lixeira
 *   recuperável (lib/sessions/.lixeira).
 * - FIM DO EFEITO "SERRA" (desconecta sozinho): cada socket tem uma
 *   geração; eventos de sockets antigos são ignorados e nenhum timer de
 *   reconexão sobrevive a um arranque novo — nunca há dois sockets para
 *   a mesma conta (que era o que gerava connectionReplaced em loop).
 * - Reconexão centralizada: todas as quedas recriam o socket e reanexam
 *   todos os comandos; backoff exponencial; encerramento gracioso.
 */
const { startSocket } = require('./connection');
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
const groups = require('./lib/groups');
const runtimeConfig = require('./lib/runtimeconfig');
const accounts = require('./lib/accounts');
const botstate = require('./lib/botstate');
const { Boom } = require('@hapi/boom');
const { DisconnectReason } = require('@whiskeysockets/baileys');
const fs = require('fs');
const path = require('path');

// PRINCÍPIO DA CONEXÃO (pedido do dono):
//   • A sessão em disco SOBREVIVE a reinícios, quedas de rede e falhas de
//     arranque — NUNCA é limpa por tentativas falhadas.
//   • Só é limpa quando o número é DESVINCULADO do WhatsApp
//     (DisconnectReason.loggedOut / 401) ou quando o dono pede no
//     painel/comando. Nesse caso é guardada numa "lixeira" por conta,
//     para recuperação manual se um dia for preciso.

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

// Grava em arquivo temporário e renomeia: se o processo cair no meio da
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
    sock: null, // socket da conta PRINCIPAL (compatibilidade)
    shuttingDown: false,
};

// Runtime de CADA conta: id -> { sock, geracao, reconnectAttempts,
// reconnectTimer, isReconnecting, shuttingDownLocal }
const contasRuntime = new Map();

const MAX_BACKOFF_MS = 5 * 60 * 1000; // 5 minutos entre tentativas

function runtimeConta(id) {
    const chave = String(id || 'main');
    if (!contasRuntime.has(chave)) {
        contasRuntime.set(chave, {
            id: chave,
            sock: null,
            geracao: 0,          // sobe a cada socket novo; eventos velhos são ignorados
            reconnectAttempts: 0,
            reconnectTimer: null,
            isReconnecting: false,
            shuttingDownLocal: false,
        });
    }
    return contasRuntime.get(chave);
}

function soltarRuntime(id) {
    const chave = String(id || '');
    const rt = contasRuntime.get(chave);
    if (rt) {
        if (rt.reconnectTimer) clearTimeout(rt.reconnectTimer);
        contasRuntime.delete(chave);
    }
}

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

// Consulta se o bot é admin no grupo, com cache (adminCacheTTL segundos).
// IMPORTANTE (LID): no WhatsApp atual os participantes dos grupos vêm
// frequentemente como LID (@lid) em vez de JID de telefone
// (@s.whatsapp.net). Comparar apenas "botNumber" falha e o bot achava que
// nunca era admin. Aqui comparamos TODAS as identidades do bot (telefone e
// LID, com e sem sufixo de device) contra todas as identidades do
// participante (p.id, p.phoneNumber, p.lid).
function idsDeBot(sock, botNumber) {
    // Devolve { telefone, lid } do bot, sem sufixo de device.
    const limpar = (v) => (v ? String(v).split(':')[0] : '');
    const telefone = limpar(botNumber) || limpar(sock.user?.id);
    const lid = limpar(sock.user?.lid);
    return { telefone: telefone.split('@')[0], lid: lid.split('@')[0] };
}

function ehAdminComoBot(idsBot, participante) {
    // Cada identidade possível do participante admin, comparada no MESMO
    // espaço de IDs: @lid só contra o LID do bot, @s.whatsapp.net só contra
    // o número de telefone do bot.
    const ids = [participante.id, participante.lid, participante.phoneNumber].filter(Boolean);
    for (const id of ids) {
        const base = String(id).split(':')[0];
        const numero = base.split('@')[0];
        if (base.endsWith('@lid')) {
            if (idsBot.lid && numero === idsBot.lid) return true;
        } else {
            if (idsBot.telefone && numero === idsBot.telefone) return true;
            // phoneNumber pode vir com domínio @c.us ou @s.whatsapp.net
            if (/@(s\.whatsapp\.net|c\.us)$/.test(base) && numero === idsBot.telefone) return true;
        }
    }
    return false;
}

async function isBotGroupAdmin(sock, jid, botNumber) {
    const cached = adminCache.get(jid);
    if (cached && Date.now() < cached.expires) return cached.isAdmin;

    const metadata = await sock.groupMetadata(jid).catch(() => null);
    if (!metadata) {
        adminCache.set(jid, { isAdmin: false, expires: Date.now() + 30000 });
        return false;
    }
    const idsBot = idsDeBot(sock, botNumber);
    const isAdmin = metadata.participants
        .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
        .some(p => ehAdminComoBot(idsBot, p));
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

// ===================== RECONEXÃO (por conta) =====================
function scheduleReconnectConta(id, motivo) {
    if (state.shuttingDown) return;
    const rt = runtimeConta(id);
    if (rt.isReconnecting) return;

    rt.isReconnecting = true;
    rt.reconnectAttempts += 1;
    const delay = Math.min(5000 * Math.pow(2, rt.reconnectAttempts - 1), MAX_BACKOFF_MS);

    const prefixo = id === 'main' ? '' : `[${id}] `;
    console.log(colors.warning(`[CONEXAO] ${prefixo}${motivo}. A sessão foi PRESERVADA. Reconectando em ${Math.round(delay / 1000)}s (tentativa ${rt.reconnectAttempts})...`));
    stats.pushLog('warning', `${prefixo}${motivo} — sessão preservada, reconexão em ${Math.round(delay / 1000)}s`);

    rt.reconnectTimer = setTimeout(() => {
        rt.isReconnecting = false;
        iniciarConta(id).catch((e) => scheduleReconnectConta(id, `Falha ao reconectar: ${e.message}`));
    }, delay);
}

// ===================== SESSÃO SÓ É LIMPA NA DESVINCULAÇÃO =====================
// A sessão de uma conta é removida APENAS quando o WhatsApp informa que o
// número foi DESVINCULADO (loggedOut/401) ou quando o dono pede no painel
// ou no chat. Nesse caso a pasta da sessão é movida para uma "lixeira"
// (lib/sessions/.lixeira) em vez de apagada — recuperação manual possível.
// TODAS as outras quedas (rede, timeout, 403/500/411, servidor) mantêm a
// sessão intacta e apenas reconectam com backoff.
function lixeiraPath() {
    return path.join(accounts.sessaoPath('main'), '..', '.lixeira');
}

/** Guarda no máximo 2 backups de sessão por conta na lixeira. */
function podarLixeira(id) {
    const lix = lixeiraPath();
    try {
        const prefixo = `${id}-`;
        const antigos = fs.readdirSync(lix)
            .filter(n => n.startsWith(prefixo))
            .sort()
            .reverse()
            .slice(2); // mantém os 2 mais recentes
        for (const nome of antigos) {
            try { fs.rmSync(path.join(lix, nome), { recursive: true, force: true }); } catch (_) { /* */ }
        }
    } catch (_) { /* lixeira ainda não existe */ }
}

/**
 * Limpa a sessão de uma conta do disco.
 *   backup=true  — move a pasta para a lixeira (usado na desvinculação)
 *   backup=false — apaga de vez (usado quando o dono pede limpeza)
 */
function limparSessaoNoDisco(id = 'main', { backup = false } = {}) {
    const sessionDir = accounts.sessaoPath(id);
    try {
        if (!fs.existsSync(sessionDir)) return true;
        if (backup) {
            const lix = lixeiraPath();
            fs.mkdirSync(lix, { recursive: true });
            const nome = `${id}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
            fs.renameSync(sessionDir, path.join(lix, nome));
            podarLixeira(id);
        } else {
            fs.rmSync(sessionDir, { recursive: true, force: true });
        }
        // Compat: se era a principal, limpa também a pasta antiga se existir
        if (id === 'main' && fs.existsSync(accounts.SESSAO_LEGACY)) {
            try { fs.rmSync(accounts.SESSAO_LEGACY, { recursive: true, force: true }); } catch (_) { /* */ }
        }
        return true;
    } catch (e) {
        console.log(colors.error(`[CONEXAO] Falha ao limpar a sessão ${sessionDir}: ${e.message}`));
        return false;
    }
}

/**
 * Reinicia uma conta com sessão NOVA: usado só quando o WhatsApp
 * desvinculou o número (loggedOut) ou o dono pediu limpeza.
 */
function reiniciarComSessaoNova(id, motivo, { backup = true } = {}) {
    const rt = runtimeConta(id);
    const accountState = botstate.getAccountState(id);
    if (state.shuttingDown || rt.shuttingDownLocal) return;
    if (accountState) accountState.conectouUmaVez = false;

    rt.shuttingDownLocal = true;
    rt.isReconnecting = false;
    rt.geracao = (rt.geracao || 0) + 1; // invalida handlers do socket velho
    if (rt.reconnectTimer) { clearTimeout(rt.reconnectTimer); rt.reconnectTimer = null; }

    const limpa = limparSessaoNoDisco(id, { backup });
    const prefixo = id === 'main' ? '' : `[${id}] `;
    console.log(colors.error(`[CONEXAO] ${prefixo}${motivo}`));
    console.log(colors.warning(
        limpa
            ? `[CONEXAO] ${prefixo}Sessão removida${backup ? ' (cópia guardada na lixeira)' : ''}. Novo pareamento pelo painel web: informe o número e use o CÓDIGO DE PAREAMENTO (QR só se pedir).`
            : `[CONEXAO] ${prefixo}Vou tentar reconectar mesmo assim...`
    ));
    stats.pushLog('warning', `${prefixo}Sessão limpa (${motivo})${backup ? ' — cópia na lixeira' : ''}`);

    // Fecha o socket antigo e sobe um novo dentro do mesmo processo:
    // o painel web continua no ar; o pareamento (código/QR sob pedido)
    // fica disponível no navegador sem tocar no terminal.
    try { if (rt.sock) rt.sock.end(new Error(motivo)); } catch (_) { /* já fechado */ }

    setTimeout(() => {
        rt.shuttingDownLocal = false;
        rt.isReconnecting = false;
        rt.reconnectAttempts = 0;
        iniciarConta(id).catch((e) => scheduleReconnectConta(id, `Falha após limpar sessão: ${e.message}`));
    }, 2000);
}

/**
 * Handler de connection.update de UM socket (uma "geração").
 * minhaGeracao: a geração do socket que registou este handler. Se o runtime
 * já avançou para outra geração (socket substituído), os eventos deste são
 * IGNORADOS — é o que impede sockets duplicados e o efeito "serra" de
 * desconectar/conectar em loop (connectionReplaced contra nós mesmos).
 */
function onConnectionUpdate(id, sock, update, minhaGeracao) {
    const { connection, lastDisconnect } = update;
    const rt = runtimeConta(id);
    const accountState = botstate.getAccountState(id);

    if (connection === 'open') {
        // Socket antigo chegou tarde demais? Não toca no estado novo.
        if (rt.geracao !== minhaGeracao) return;
        rt.reconnectAttempts = 0;
        if (accountState) accountState.conectouUmaVez = true;
        console.log(colors.success(`[CONEXAO] ${id === 'main' ? 'Bot' : `Conta ${id}`} conectado com sucesso! - CarsaiBot`));
    }

    if (connection === 'close') {
        // 1) Evento de um socket que já foi substituído: ignora sempre.
        if (rt.geracao !== minhaGeracao) return;
        // 2) Encerramento global/local em curso: não reconecta.
        if (state.shuttingDown || rt.shuttingDownLocal) return;

        const errorCode = lastDisconnect?.error instanceof Boom
            ? lastDisconnect.error?.output?.statusCode
            : undefined;
        const nomeErro = errorCode != null ? (DisconnectReason[errorCode] || String(errorCode)) : 'desconhecido';

        // ===== DESVINCULADO DO WHATSAPP: única queda que limpa a sessão =====
        // O dono removeu o dispositivo ligado (Aparelhos ligados -> Sair) ou
        // o WhatsApp invalidou a sessão a sério (loggedOut/401). A pasta da
        // sessão vai para a lixeira (recuperável) e a conta volta ao pareamento.
        if (errorCode === DisconnectReason.loggedOut) {
            reiniciarComSessaoNova(
                id,
                `Número desvinculado do WhatsApp (loggedOut, código ${errorCode}) — novo pareamento necessário`,
                { backup: true },
            );
            return;
        }

        // ===== connectionReplaced: OUTRA ligação abriu com a mesma conta =====
        // Não é para limpar nada nem para martelar reconexão (evita luta com
        // outro WhatsApp Web). Espera 45s e tenta de novo, com a sessão intacta.
        if (errorCode === DisconnectReason.connectionReplaced) {
            console.log(colors.warning(`[CONEXAO] ${id === 'main' ? '' : `[${id}] `}Sessão substituída por outra ligação com a mesma conta. A sessão foi PRESERVADA; nova tentativa em 45s.`));
            stats.pushLog('warning', `${id === 'main' ? '' : `[${id}] `}Sessão substituída por outra ligação — preservada, retry em 45s`);
            rt.isReconnecting = true;
            rt.reconnectAttempts += 1;
            if (rt.reconnectTimer) clearTimeout(rt.reconnectTimer);
            rt.reconnectTimer = setTimeout(() => {
                rt.isReconnecting = false;
                iniciarConta(id).catch(() => {});
            }, 45000);
            return;
        }

        // ===== restartRequired (515): normal logo após o pareamento =====
        // Reconecta logo (1s) para a conta ficar online rapidamente.
        if (errorCode === DisconnectReason.restartRequired) {
            rt.isReconnecting = true;
            if (rt.reconnectTimer) clearTimeout(rt.reconnectTimer);
            rt.reconnectTimer = setTimeout(() => {
                rt.isReconnecting = false;
                iniciarConta(id).catch(() => {});
            }, 1000);
            return;
        }

        // ===== SEM SESSÃO E NUNCA CONECTOU: aguardar pareamento, sem loop =====
        // Conta nova ou com a sessão limpa: reconectar em loop só faria o
        // painel viver entre "A conectar..." e "Reconectando..." para
        // sempre (e travava deploys). O socket fica no ar para o código
        // de pareamento (painel web ou !contas parear) sem martelar o
        // servidor do WhatsApp.
        const semSessao = !sock.authState?.creds?.registered && !accountState?.conectouUmaVez;
        if (semSessao) {
            botstate.setStatus('aguardando_pareamento', {}, accountState);
            const alvoParear = id === 'main' ? 'main' : id;
            console.log(colors.warning(`[CONEXAO] ${id === 'main' ? '' : `[${id}] `}Sem sessão pareada — aguardando pareamento (código pelo painel web ou ${config.prefix}contas parear ${alvoParear} <número>). Sem loop de reconexão.`));
            stats.pushLog('info', `${id === 'main' ? '' : `[${id}] `}Aguardando pareamento (sem sessão) — peça o código no painel ou no chat`);
            return;
        }

        // ===== TODAS AS OUTRAS QUEDAS: reconectar MANTENDO a sessão =====
        // (rede, timeout, connectionLost/Closed, streamErrored, forbidden 403,
        //  badSession 500, multideviceMismatch 411, códigos novos do WhatsApp...)
        // Nunca se limpa a sessão por causa de uma queda — só a desvinculação
        // explícita (acima) ou o pedido do dono limpam.
        scheduleReconnectConta(id, `Conexão fechada (${nomeErro}, código ${errorCode ?? '?'})`);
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

function registerMessageHandlers(sock, idConta) {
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

            const etiquetaConta = idConta === 'main' ? '' : `[${idConta}] `;
            console.log(colors.info(`[MSG]${etiquetaConta} ${userName}: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`));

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

            // ===== PORTÃO DE GRUPOS: só grupos APROVADOS pelo dono (v0.3.0) =====
            // Nova regra: o bot responde APENAS em grupos aprovados — não
            // importa se o bot é admin ou não. Grupo não aprovado:
            //   • membros: comandos ignorados silenciosamente
            //   • dono: recebe um aviso (limitado a 1/10min por grupo) com o
            //     passo-a-passo; e PODE aprovar de dentro do grupo — os
            //     comandos de gestão (!aprovargrupo, !grupos, !id) passam.
            // requireGroupApproval=false desliga o portão (responde em todos).
            if (isGroup && config.requireGroupApproval && !groups.foiAprovado(from)) {
                groups.atualizarMeta(from, {}); // regista o grupo como conhecido/não aprovado
                const ehDonoAqui = msg.key.fromMe || owners.isOwner(sender, altSender);
                // Bootstrap de aprovação: dono aprova/lista o grupo DE DENTRO dele
                const cmdBoot = text.startsWith(config.prefix)
                    ? text.slice(config.prefix.length).trim().split(/ +/)[0].toLowerCase()
                    : '';
                const bootstrapeAprovacao = ehDonoAqui
                    && ['aprovargrupo', 'aprovargp', 'grupos', 'id'].includes(cmdBoot);
                if (!bootstrapeAprovacao) {
                    if (ehDonoAqui) {
                        if (groups.podeAvisarAgora(from)) {
                            console.log(colors.warning(`[GRUPO] Aviso de aprovação enviado ao dono em ${from}`));
                            await sock.sendMessage(from, {
                                text: `🔒 *Grupo não aprovado*\n\nEste bot só responde em grupos aprovados pelo dono — admin ou não, a aprovação é obrigatória.\n\n*Para aprovar ESTE grupo* (dono):\n• Envie *${config.prefix}aprovargrupo* aqui, ou\n• Painel web → página *Grupos* → Aprovar\n\nOutros comandos de dono: *${config.prefix}grupos* (lista com estado) e *${config.prefix}desaprovargrupo*.${footer()}`,
                                mentions: [sender],
                            }).catch(() => {});
                        } else {
                            console.log(colors.warning(`[GRUPO] Ignorando (não aprovado, aviso em cooldown) em ${from}`));
                        }
                    } else {
                        console.log(colors.warning(`[GRUPO] Ignorando "${text.substring(0, 30)}" em ${from} (grupo não aprovado)`));
                    }
                    return;
                }
                // É dono usando comando de gestão de aprovação: segue para o fluxo normal
            }

            // ===== PORTÃO DE ADMIN (opcional, OFF por padrão) =====
            // Ficou secundário à aprovação: ligue apenas se quiser que os
            // grupos aprovados exijam também o bot como admin.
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

                console.log(colors.info(`[CMD]${etiquetaConta} ${commandName} por ${userName}`));
                stats.incCmd(commandName);
                stats.pushLog('info', `[CMD] !${commandName} por ${userName} em ${isGroup ? 'grupo' : isChannel ? 'canal' : 'privado'}`);

                try {
                    await sock.sendPresenceUpdate('composing', from);
                } catch (_) { /* presenca e best-effort */ }

                const command = state.commands.get(commandName);

                if (command) {
                    try {
                        await command.executar(sock, msg, args, {
                            readDB, saveDB, config, state, isOwner, isBotGroupAdmin, invalidateAdminCache, owners, channels, groups,
                            contas: contasAPI, contaId: idConta,
                        });
                        console.log(colors.success(`[CMD]${etiquetaConta} ${commandName} executado com sucesso`));
                    } catch (error) {
                        console.log(colors.error(`[CMD]${etiquetaConta} Erro ao executar ${commandName}: ${error.message}`));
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
                    console.log(colors.warning(`[CMD]${etiquetaConta} Comando desconhecido: ${commandName}`));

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

            // Mantém o nome/membros do grupo no registo da aprovação (página Grupos)
            groups.atualizarMeta(from, { nome: metadata.subject, tamanho: metadata.participants?.length || null });

            if (anu.action === 'promote' || anu.action === 'demote') {
                invalidateAdminCache(from);
            }

            // Boas-vindas/despedida SÓ em grupos aprovados (mesma regra dos comandos)
            if (config.requireGroupApproval && !groups.foiAprovado(from)) {
                console.log(colors.warning(`[GRUPO] Evento ${anu.action} em ${from} (não aprovado) — sem mensagens`));
                return;
            }

            for (const participant of anu.participants) {
                const id = typeof participant === 'string' ? participant : participant.id;
                const cleanNumber = id.split('@')[0];

                if (anu.action === 'add' && config.boasVindas !== false) {
                    const welcome = `╭─⌈ 🎉 *BEM-VINDO(A)!* ⌋─╮\n│\n` +
                        `├ 👤 Ola @${cleanNumber}!\n` +
                        `├ 📍 Grupo: *${metadata.subject}*\n` +
                        `├ 📜 Regras: ${metadata.desc ? metadata.desc.substring(0, 100) + '...' : 'Sem descricao.'}\n│\n` +
                        `├ 🤖 Eu sou o *${config.botName}*\n` +
                        `├ ✍️ Digite *${config.prefix}menu* para ver tudo!\n` +
                        `╰───────────────╯\n` +
                        `Divirta-se e siga as regras!${footer()}`;
                    await sock.sendMessage(from, { text: welcome, mentions: [id] }).catch(() => {});
                } else if (anu.action === 'remove' && config.boasVindas !== false) {
                    const goodbye = `👋 *Até logo!*\n\n@${cleanNumber} saiu do grupo *${metadata.subject}*.\nEsperamos que volte um dia!${footer()}`;
                    await sock.sendMessage(from, { text: goodbye, mentions: [id] }).catch(() => {});
                }
            }
        } catch (err) {
            console.log(colors.error(`[GRUPO] Erro no evento group-participants.update: ${err.message}`));
        }
    });
}

// ===================== MULTI-CONTA =====================
// API entregue aos comandos (!contas, !alugar) e ao painel web

/** Espera o código de pareamento aparecer no estado da conta (polling). */
async function esperarCodigo(accountState, timeoutMs = 12000) {
    const inicio = Date.now();
    while (Date.now() - inicio < timeoutMs) {
        if (accountState?.pairingCode) return accountState.pairingCode;
        if (accountState?.pairingError) return null;
        await new Promise(r => setTimeout(r, 500));
    }
    return accountState?.pairingCode || null;
}

/** Higiene completa de UMA conta antes de subir um socket novo. */
function higieneConta(id) {
    const rt = runtimeConta(id);
    rt.geracao = (rt.geracao || 0) + 1; // invalida handlers do socket velho
    if (rt.reconnectTimer) { clearTimeout(rt.reconnectTimer); rt.reconnectTimer = null; }
    rt.isReconnecting = false;
    try { if (rt.sock) rt.sock.end(new Error('Socket substituído (novo pareamento)')); } catch (_) { /* */ }
}

const contasAPI = {
    /** Lista todas as contas: registadas em disco + estado runtime. */
    listar() {
        const registadas = accounts.listar();
        const estados = botstate.listarEstados();
        const porId = new Map(estados.map(e => [e.id, e]));
        const principal = porId.get('main');
        const linhas = [{
            id: 'main',
            numero: principal?.numero || principal?.user?.id?.split(':')[0] || '',
            label: 'Principal',
            status: principal?.status || 'iniciando',
            conectado: (principal?.status === 'conectado'),
            usuario: principal?.user?.id?.split(':')[0] || null,
            pareando: principal?.pairingCode || null,
        }];
        for (const c of registadas) {
            const est = porId.get(c.id);
            linhas.push({
                id: c.id,
                numero: est?.numero || c.numero,
                label: c.label || '',
                status: est?.status || (c.expirada ? 'expirada' : 'parada'),
                conectado: (est?.status === 'conectado'),
                usuario: est?.user?.id?.split(':')[0] || null,
                pareando: est?.pairingCode || null,
                // Aluguel / duração
                plano: c.plano || 'indeterminado',
                expiraEm: c.expiraEm || null,
                restante: accounts.formatarRestante(c.expiraEm),
                expirada: !!c.expirada,
                alugadoPor: c.alugadoPor || null,
            });
        }
        return linhas;
    },

    /** Adiciona uma conta nova (número + período opcional) e pareia. */
    async adicionar(numero, addedBy = '', periodo = '', alugadoPor = '') {
        const r = accounts.adicionar(numero, '', addedBy, periodo, alugadoPor);
        if (!r.ok) return r;
        // Inicia a conta nova: socket + código de pareamento para esse número
        const resultado = await iniciarConta(r.conta.id, { numeroParear: r.conta.numero });
        const accountState = botstate.getAccountState(r.conta.id);
        const codigo = await esperarCodigo(accountState, 12000);
        return {
            ok: true,
            conta: r.conta,
            codigo: codigo || null,
            erro: accountState?.pairingError || (codigo ? null : 'código não chegou a tempo — tente !contas parear ' + r.conta.numero),
            resultado,
        };
    },

    /** Pede (de novo) o código de pareamento de uma conta existente. */
    async parear(idOuNumero, numero) {
        const id = String(idOuNumero || '').toLowerCase() === 'main'
            ? 'main'
            : (accounts.obter(idOuNumero)?.id || null);
        if (!id) return { ok: false, motivo: 'Conta não encontrada.' };
        if (id !== 'main') {
            const conta = accounts.obter(id);
            if (conta?.expirada) return { ok: false, motivo: 'A duração/aluguel desta conta expirou — reative com !contas renovar ' + conta.numero + ' <período>.' };
        }
        const numeroLimpo = String(numero || '').replace(/[^0-9]/g, '');
        if (numeroLimpo.length < 10 || numeroLimpo.length > 15) {
            return { ok: false, motivo: 'Número inválido — use formato internacional só com dígitos (ex: 258840000000).' };
        }
        const accountState = botstate.ensureAccountState(id);
        botstate.setPairingCode(null, null, accountState);
        higieneConta(id); // fecha o socket velho (mesmo que esteja "aguardando") e sobe um novo
        await iniciarConta(id, { numeroParear: numeroLimpo }).catch(() => {});
        const codigo = await esperarCodigo(accountState, 12000);
        return {
            ok: !!codigo,
            codigo: codigo || null,
            erro: accountState?.pairingError || (codigo ? null : 'código não chegou a tempo — tente de novo em alguns segundos'),
        };
    },

    /** Renova/altera a duração de uma conta e religa (só o dono usa). */
    async renovar(idOuNumero, periodo = '') {
        const id = accounts.obter(idOuNumero)?.id || null;
        if (!id) return { ok: false, motivo: 'Conta não encontrada (o aluguel aplica-se a contas extra).' };
        const r = accounts.renovar(id, periodo);
        if (!r.ok) return r;
        // Religando com a sessão mantida; se a sessão tiver sido invalidada
        // pelo WhatsApp, a conta fica aguardando pareamento (novo código).
        higieneConta(id);
        await iniciarConta(id).catch(() => {});
        stats.pushLog('success', `Aluguel/duração da conta ${id} renovada (${r.conta.plano}${r.conta.expiraEm ? ', até ' + r.conta.expiraEm : ''})`);
        return { ok: true, conta: r.conta, restante: accounts.formatarRestante(r.conta.expiraEm) };
    },

    /** Remove uma conta extra (não pode remover a principal). */
    remover(idOuNumero) {
        if (String(idOuNumero).toLowerCase() === 'main') {
            return { ok: false, motivo: 'A conta principal não pode ser removida. Use !contas limpar main para refazer o pareamento.' };
        }
        const conta = accounts.obter(idOuNumero);
        if (!conta) return { ok: false, motivo: 'Conta não encontrada (só contas extra podem ser removidas aqui).' };
        const r = accounts.remover(conta.id);
        if (r.ok) {
            pararConta(conta.id);
            botstate.dropAccountState(conta.id);
            soltarRuntime(conta.id);
        }
        return r;
    },

    /** Limpa a sessão de uma conta e reinicia o pareamento dela (pedido do dono). */
    limparSessao(idOuNumero) {
        const id = String(idOuNumero || 'main').toLowerCase() === 'main'
            ? 'main'
            : (accounts.obter(idOuNumero)?.id || null);
        if (!id) return { ok: false, motivo: 'Conta não encontrada.' };
        if (id !== 'main' && accounts.obter(id)?.expirada) {
            return { ok: false, motivo: 'O aluguel/duração desta conta expirou — reative com !contas renovar ' + accounts.obter(id).numero + ' <período>.' };
        }
        const rt = runtimeConta(id);
        rt.shuttingDownLocal = true;
        rt.isReconnecting = false;
        rt.geracao = (rt.geracao || 0) + 1; // invalida handlers do socket velho
        if (rt.reconnectTimer) { clearTimeout(rt.reconnectTimer); rt.reconnectTimer = null; }
        const accountState = botstate.getAccountState(id);
        if (accountState) accountState.conectouUmaVez = false;
        try { if (rt.sock) rt.sock.end(new Error('Sessão limpa (pedido do dono)')); } catch (_) { /* */ }
        // Pedido EXPLÍCITO do dono: apaga de vez (sem cópia na lixeira)
        const limpa = limparSessaoNoDisco(id, { backup: false });
        stats.pushLog('warning', `Sessão da conta ${id} limpa pelo dono — novo pareamento`);
        setTimeout(() => {
            rt.shuttingDownLocal = false;
            rt.reconnectAttempts = 0;
            iniciarConta(id).catch(() => {});
        }, 1500);
        return { ok: limpa };
    },

    /** Reconecta uma conta sem limpar a sessão. */
    reiniciar(idOuNumero) {
        const id = String(idOuNumero || 'main').toLowerCase() === 'main'
            ? 'main'
            : (accounts.obter(idOuNumero)?.id || null);
        if (!id) return { ok: false, motivo: 'Conta não encontrada.' };
        if (id !== 'main' && accounts.obter(id)?.expirada) {
            return { ok: false, motivo: 'O aluguel/duração desta conta expirou — reative com !contas renovar ' + accounts.obter(id).numero + ' <período>.' };
        }
        const rt = runtimeConta(id);
        rt.shuttingDownLocal = true;
        rt.isReconnecting = false;
        rt.geracao = (rt.geracao || 0) + 1;
        if (rt.reconnectTimer) { clearTimeout(rt.reconnectTimer); rt.reconnectTimer = null; }
        try { if (rt.sock) rt.sock.end(new Error('Reinício da conta pedido pelo dono')); } catch (_) { /* */ }
        setTimeout(() => {
            rt.shuttingDownLocal = false;
            rt.reconnectAttempts = 0;
            iniciarConta(id).catch(() => {});
        }, 1500);
        return { ok: true };
    },
};

// Preenche o driver runtime do lib/accounts.js (painel web usa isto)
accounts.setDriver({
    iniciar: async (conta) => iniciarConta(conta.id, { numeroParear: conta.numero }),
    parar: (id) => pararConta(id),
    limparSessao: (id) => contasAPI.limparSessao(id),
    parear: (id, numero) => contasAPI.parear(id, numero),
    renovar: (id, periodo) => contasAPI.renovar(id, periodo),
});

// ===================== ALUGUEL: EXPIRAÇÃO =====================
// Quando o período de uma conta (aluguel ou duração definida) termina, a
// sessão é ENCERRADA: o socket fecha, a conta fica marcada como expirada
// e NÃO religa sozinha nem por comando do usuário — só o dono reativa com
// !contas renovar <número> <período> (no chat) ou no painel web.
async function expirarConta(id) {
    const conta = accounts.obter(id);
    if (!conta || conta.expirada) return;
    const r = accounts.marcarExpirada(id);
    if (!r.ok) return;

    pararConta(id); // fecha o socket e cancela timers desta conta
    const accountState = botstate.getAccountState(id);
    if (accountState) botstate.setStatus('expirada', {}, accountState);
    else botstate.ensureAccountState(id, conta.numero);

    const aviso = `⌛ *Aluguel/duração encerrado*\n\nA conta +${conta.numero} (id ${id}) chegou ao fim do período (${conta.plano || 'definido'}).\nA sessão foi encerrada e não reconecta — apenas o dono pode reativar.` + footer();
    stats.pushLog('warning', `Aluguel da conta ${id} (+${conta.numero}) expirou — sessão encerrada`);
    console.log(colors.warning(`[ALUGUEL] Conta ${id} (+${conta.numero}) expirou — sessão encerrada. Renove: ${config.prefix}contas renovar ${conta.numero} <período>.`));

    // Avisa os donos pela conta principal (se estiver ligada) — best-effort
    try {
        const mainState = botstate.getAccountState('main');
        const sockMain = botstate.getSocket('main');
        if (mainState?.status === 'conectado' && sockMain) {
            for (const dono of owners.getOwners().slice(0, 3)) {
                await sockMain.sendMessage(`${dono}@s.whatsapp.net`, { text: aviso }).catch(() => {});
            }
        }
    } catch (_) { /* nunca derruba o bot por causa do aviso */ }
}

function checarExpiracoes() {
    try {
        for (const conta of accounts.listar()) {
            if (conta.expirada || !conta.expiraEm) continue;
            if (Date.now() >= new Date(conta.expiraEm).getTime()) {
                expirarConta(conta.id).catch(() => {});
            }
        }
    } catch (_) { /* nada */ }
}

function iniciarMonitorAluguel() {
    checarExpiracoes(); // pode ter expirado enquanto o bot estava offline
    setInterval(checarExpiracoes, 30000).unref();
}

/**
 * Inicia UMA conta: socket Baileys próprio + fila anti-ban + handlers.
 * O ID 'main' é a conta principal (compatível com instalações antigas).
 */
async function iniciarConta(id = 'main', { numeroParear = '' } = {}) {
    const chave = String(id || 'main');
    const numeroRegistado = chave === 'main' ? '' : (accounts.obter(chave)?.numero || '');
    const sessionPath = accounts.sessaoPath(chave);
    const accountState = botstate.ensureAccountState(chave, numeroRegistado);
    const rt = runtimeConta(chave);

    // ===== Higiene anti-duplicação =====
    // Cancela qualquer reconexão pendente (evita dois timers a criar dois
    // sockets para a mesma conta — a causa do "desconecta sozinho" em loop)
    // e invalida os handlers do socket anterior subindo a geração.
    rt.geracao = (rt.geracao || 0) + 1;
    const minhaGeracao = rt.geracao;
    if (rt.reconnectTimer) { clearTimeout(rt.reconnectTimer); rt.reconnectTimer = null; }
    rt.isReconnecting = false;
    if (rt.sock) {
        try { rt.sock.end(new Error('Socket substituído por nova ligação')); } catch (_) { /* já fechado */ }
        rt.sock = null;
    }

    console.log(colors.info(`[CONTA] Iniciando conta ${chave}${numeroParear ? ` (pareamento de ${numeroParear})` : ''}...`));

    const rawSock = await startSocket({
        sessionPath,
        accountState,
        numeroParear: numeroParear || numeroRegistado,
    });

    // Envolve o socket com a fila anti-ban: TODAS as mensagens enviadas
    // por qualquer comando passam a ter atraso entre si (protecao contra
    // banimento e spam). Ver lib/queue.js
    const sock = wrapWithSendQueue(rawSock);
    rt.sock = sock;
    if (chave === 'main') state.sock = sock;
    accountState.conectouUmaVez = !!accountState.conectouUmaVez;

    // Recarrega os comandos a cada boot/reconexão para pegar alterações no disco
    if (!state.commands || state.commands.size === 0) state.commands = loadCommands();

    sock.ev.on('connection.update', (update) => onConnectionUpdate(chave, sock, update, minhaGeracao));
    registerMessageHandlers(sock, chave);

    stats.pushLog('info', `Conta ${chave} iniciada${numeroParear ? ` — pareando ${numeroParear}` : ''}`);
    return sock;
}

/** Para uma conta (sem remover do disco). */
function pararConta(id = 'main') {
    const chave = String(id || 'main');
    const rt = contasRuntime.get(chave);
    if (rt) {
        rt.shuttingDownLocal = true;
        if (rt.reconnectTimer) clearTimeout(rt.reconnectTimer);
        try { if (rt.sock) rt.sock.end(new Error('Conta encerrada')); } catch (_) { /* */ }
        contasRuntime.delete(chave);
    }
    const accountState = botstate.getAccountState(chave);
    if (accountState) botstate.setStatus('encerrando', {}, accountState);
    stats.pushLog('info', `Conta ${chave} encerrada`);
}

// ===================== CONTROLE OPERACIONAL (painel web) =====================
// Reinício e limpeza de sessão DENTRO do mesmo processo — funciona igual
// na hospedagem, no PC e no Termux (não depende da plataforma reiniciar).
let reinicioEmCurso = false;
function registrarBotctl() {
    botctl.register('restart', () => {
        if (reinicioEmCurso) return { ok: false, motivo: 'Reinício já em curso' };
        reinicioEmCurso = true;
        console.log(colors.info('[CONTROLE] Reiniciando a conexão do bot (pedido pelo painel)...'));
        state.shuttingDown = true; // bloqueia reconexão automática durante a troca
        // Para TODAS as contas com higiene completa: cancela timers pendentes
        // e invalida as gerações — nenhum socket velho dispara reconexão extra.
        for (const [id] of contasRuntime) {
            const rt = runtimeConta(id);
            rt.geracao = (rt.geracao || 0) + 1;
            if (rt.reconnectTimer) { clearTimeout(rt.reconnectTimer); rt.reconnectTimer = null; }
            rt.isReconnecting = false;
            try { if (rt.sock) rt.sock.end(new Error('Reinício solicitado pelo painel')); } catch (_) { /* já fechado */ }
        }
        setTimeout(() => {
            state.shuttingDown = false;
            iniciarConta('main').catch((e) => scheduleReconnectConta('main', `Falha ao reiniciar: ${e.message}`));
            // Reinicia as contas extra ATIVAS (expiradas ficam de fora) com um
            // intervalo para não martelar o servidor do WhatsApp
            const extras = accounts.listarAtivas();
            extras.forEach((c, i) => setTimeout(() => iniciarConta(c.id).catch(() => {}), 2000 * (i + 1)));
            reinicioEmCurso = false;
        }, 1500);
        return { ok: true };
    });

    botctl.register('wipeSession', () => contasAPI.limparSessao('main'));
}

// ===================== ENCERRAMENTO GRACIOSO =====================
function gracefulShutdown(signal) {
    if (state.shuttingDown) return;
    state.shuttingDown = true;

    try { botstate.setStatus('encerrando'); } catch (_) {}
    stats.persist();

    console.log(colors.info(`\n[SAIDA] Recebido ${signal}. Encerrando o bot com seguranca...`));

    for (const rt of contasRuntime.values()) {
        if (rt.reconnectTimer) clearTimeout(rt.reconnectTimer);
        try { if (rt.sock) rt.sock.end(new Error('Encerramento manual')); } catch (_) { /* socket pode ja estar fechado */ }
    }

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

    // Migra a sessão antiga (lib/session_data) para lib/sessions/main
    accounts.migrarSessaoAntiga();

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

    // ===== CONTA PRINCIPAL =====
    try {
        await iniciarConta('main');
    } catch (err) {
        console.log(colors.error(`[ERRO FATAL] Falha ao iniciar a conta principal: ${err.message}`));
        if (err.stack) console.log(err.stack);
        scheduleReconnectConta('main', 'Falha na inicializacao do socket');
    }

    // ===== CONTAS EXTRA (multi-device) =====
    // Cada conta extra ATIVA (não expirada) arranca com um pequeno atraso
    // para não martelar o servidor do WhatsApp (anti-ban também no arranque).
    // Contas com aluguel/duração expirada NÃO religam — só o dono renova.
    const extras = accounts.listarAtivas();
    const expiradas = accounts.listar().length - extras.length;
    if (extras.length) {
        console.log(colors.info(`[CONTA] ${extras.length} conta(s) extra(s) ativa(s) — iniciando em sequência...${expiradas > 0 ? ` (${expiradas} expirada(s) ficam desligada até renovar)` : ''}`));
        extras.forEach((c, i) => {
            setTimeout(() => {
                iniciarConta(c.id).catch((e) => scheduleReconnectConta(c.id, `Falha ao iniciar: ${e.message}`));
            }, 4000 * (i + 1));
        });
    }

    // Monitor do aluguel/duração: fecha sessões vencidas a cada 30s
    iniciarMonitorAluguel();

    const totais = 1 + extras.length;
    console.log(colors.success(`\n${config.botName} v${config.versao} iniciado!`));
    console.log(colors.info(`Contas WhatsApp: ${totais} (principal${extras.length ? ` + ${extras.length} extra(s)` : ''}) — multi-device`));
    console.log(colors.info(`Prefixo: ${config.prefix}`));
    console.log(colors.info(`Comandos carregados: ${state.commands.size}`));
    console.log(colors.info(`Fuso horario: ${config.timezone}`));
    if (config.dashboard.enabled) {
        console.log(colors.info(`Painel web: ${config.dashboard.publicUrl} (porta ${config.dashboard.port})`));
        console.log(colors.info(`Atraso anti-ban: ${(config.messageDelay / 1000).toFixed(1)}-${((config.messageDelay + config.messageJitter) / 1000).toFixed(1)}s com "Digitando..."\n`));
    }
}

main();

/* CarsaiBot - carsai - CarsaiDev */
