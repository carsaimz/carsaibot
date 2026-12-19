/**
 * connection.js - Camada de conexão do CarsaiBot (multi-conta)
 *
 * Responsável APENAS por criar e configurar o socket do WhatsApp de UMA
 * conta (sessão própria por número). A lógica de reconexão, auto-limpeza
 * de sessão e o registro dos handlers de mensagens ficam no index.js,
 * garantindo que toda queda gere um socket novo com comandos reanexados.
 */
const {
    default: makeWASocket,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore
} = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const pino = require('pino');
const readline = require('readline');
const fs = require('fs');
const { verticalLog } = require('./lib/utils');
const botstate = require('./lib/botstate');
const config = require('./configuration');

const silentLogger = pino({ level: 'silent' });

// Terminal interativo (Termux/PC): permite perguntar o número à mão na
// primeira execução da conta PRINCIPAL. Em hospedagem não há terminal.
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));

// Busca a versão mais recente do protocolo. Se estiver offline, o Baileys
// usa a versão embutida em vez de derrubar o bot.
let versaoCache = null;
async function resolveBaileysVersion() {
    if (versaoCache) return versaoCache;
    try {
        const { version, isLatest } = await fetchLatestBaileysVersion();
        verticalLog({ event: 'SISTEMA', text: `Protocolo WhatsApp: ${version.join('.')} (${isLatest ? 'atualizado' : 'desatualizado'})` });
        versaoCache = version;
        return version;
    } catch (err) {
        verticalLog({ event: 'AVISO', text: 'Não foi possível consultar a versão do protocolo. Usando versão padrão do Baileys.' });
        return undefined;
    }
}

/**
 * Pede código de pareamento de 8 dígitos para um número, atualizando o
 * estado da conta (visível no painel). Tentativas com espera entre elas.
 */
async function requestPairing(sock, phoneNumber, accountState, attempt = 1) {
    const cleanNum = String(phoneNumber).replace(/[^0-9]/g, '');
    try {
        const code = await sock.requestPairingCode(cleanNum);
        const formatted = code && code.length >= 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
        botstate.setPairingCode(formatted || '', null, accountState);
        // O código foi emitido: agora estamos à espera do usuário digitar no
        // celular — estado claro no painel (nada de "reconectando" girando).
        botstate.setStatus('aguardando_pareamento', {}, accountState);
        verticalLog({ event: 'PAREAMENTO', text: `[${accountState.id}] Código de pareamento: ${formatted}` });
        return { ok: true, code: formatted };
    } catch (error) {
        if (attempt < 3) {
            await new Promise(r => setTimeout(r, 5000));
            return requestPairing(sock, cleanNum, accountState, attempt + 1);
        }
        botstate.setPairingCode(null, error.message, accountState);
        verticalLog({ event: 'ERRO', text: `[${accountState.id}] Nao foi possivel pedir o codigo de pareamento: ${error.message}` });
        return { ok: false, motivo: error.message };
    }
}

/**
 * Inicia o socket de UMA conta.
 *   sessionPath  — pasta da sessão desta conta (lib/sessions/<id>)
 *   accountState — estado desta conta no botstate (QR/status/pareamento)
 *   numeroParear — número para pedir código de pareamento (opcional)
 * Retorna o socket cru (o index.js envolve-o na fila anti-ban e anexa
 * os handlers).
 */
async function startSocket({ sessionPath, accountState, numeroParear = '' }) {
    fs.mkdirSync(sessionPath, { recursive: true });
    const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
    const version = await resolveBaileysVersion();

    const sock = makeWASocket({
        ...(version ? { version } : {}),
        logger: silentLogger,
        // QR NO TERMINAL DESLIGADO: o QR infinito travava deploys (logs
        // inundados de QR) e atrapalhava o painel. O QR passa a existir
        // SÓ quando o dono pede no painel web (botão "Gerar QR"); no
        // arranque o bot pede CÓDIGO DE PAREAMENTO pelo número.
        printQRInTerminal: false,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, silentLogger),
        },
        browser: ['Ubuntu', 'Chrome', '20.0.04'],
        markOnlineOnConnect: true,
    });

    sock.ev.on('creds.update', saveCreds);

    // Registra o socket cru desta conta para o painel web
    botstate.setSocket(sock, accountState);

    // Estado partilhado para o painel web: QR + status da conexão.
    // Guarda anti-socket-velho: só atualiza o estado se este sock for
    // AINDA o socket registado da conta — eventos tardios de um socket
    // substituído (QR fantasma, "reconectando" atrasado) são ignorados.
    sock.ev.on('connection.update', (update) => {
        if (botstate.getSocket(accountState.id) !== sock) return;
        const { connection, qr } = update;
        if (qr) {
            // QR SÓ QUANDO PEDIDO: o Baileys emite um QR novo a cada ~20s
            // enquanto a conta não está pareada — não dependemos de nós.
            // Guardamos o QR cru em silêncio e SÓ o transformamos em imagem
            // quando o dono pede no painel (botstate.pedirQr). Sem pedido,
            // um aviso único por tentativa de conexão — nunca QR infinito.
            accountState.qrRaw = qr;
            if (accountState.pedirQr) {
                botstate.setQr(qr, accountState);
            } else if (!accountState.qrAvisado) {
                accountState.qrAvisado = true;
                verticalLog({ event: 'PAREAMENTO', text: `[${accountState.id}] Sessão ausente — pareie pelo painel web: informe o número e use o CÓDIGO DE PAREAMENTO (o QR só é gerado se você clicar em "Gerar QR").` });
            }
        }
        if (connection === 'connecting') botstate.setStatus('conectando', {}, accountState);
        if (connection === 'open') {
            const user = sock.user ? { id: sock.user.id, name: sock.user.name || '' } : null;
            botstate.setStatus('conectado', { user }, accountState);
            botstate.setPairingCode(null, null, accountState);
            if (user?.id) accountState.numero = String(user.id).split(':')[0];
        }
        if (connection === 'close') {
            // Guarda o motivo para o painel mostrar o que aconteceu; a decisão
            // de reconectar/limpar é SEMPRE do index.js (onConnectionUpdate).
            const code = update.lastDisconnect?.error instanceof Boom
                ? update.lastDisconnect.error?.output?.statusCode
                : undefined;
            const motivo = update.lastDisconnect?.error?.message || (code != null ? `código ${code}` : '');
            botstate.setStatus('reconectando', motivo ? { error: motivo } : {}, accountState);
            accountState.qrAvisado = false; // próxima tentativa avisa 1 vez de novo
        }
    });

    // Sem sessão registrada: pede CÓDIGO DE PAREAMENTO (nunca QR
    // automático — o QR só existe se o dono pedir no painel web).
    if (!sock.authState?.creds?.registered) {
        let phoneNumber = numeroParear || config.botNumber;

        // Conta PRINCIPAL em terminal interativo (Termux/PC): perguntar número
        if (!phoneNumber && accountState.id === 'main' && process.stdin.isTTY === true) {
            console.log('\n--- CONFIGURACAO DE NUMERO (conta principal) ---');
            try {
                phoneNumber = await question('Digite o numero do WhatsApp (ex: 258834888228):\n> ');
            } catch (_) {
                phoneNumber = ''; // terminal fechado: segue sem QR, pareia pelo painel
            }
        }

        if (phoneNumber) {
            // O Baileys precisa de alguns segundos para o websocket abrir
            // antes de aceitar o pedido de pareamento. CÓDIGO, não QR:
            // este é o comportamento pedido para arranque e para deploy.
            verticalLog({ event: 'PAREAMENTO', text: `[${accountState.id}] Pedindo código de pareamento para +${phoneNumber} (digite no WhatsApp: Aparelhos ligados -> Ligar com número de telefone).` });
            setTimeout(() => {
                requestPairing(sock, phoneNumber, accountState).catch(() => {});
            }, 3000);
        } else {
            // Sem número: não há nada para conectar em loop — estado claro de
            // "aguardando pareamento" no painel até o dono pedir o código.
            botstate.setStatus('aguardando_pareamento', {}, accountState);
            verticalLog({ event: 'PAREAMENTO', text: `[${accountState.id}] Sem número configurado. Abra o painel web -> Números & contas, informe o número e peça o código de pareamento (ou defina BOT_NUMBER).` });
        }
    }

    return sock;
}

module.exports = { startSocket, requestPairing };

/* Este arquivo contém a lógica de conexão do bot. CarsaiBot - CarsaiDev */
