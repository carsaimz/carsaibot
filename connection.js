/**
 * connection.js - Camada de conexão do CarsaiBot (cbot)
 *
 * Responsável APENAS por criar e configurar o socket do WhatsApp.
 * A lógica de reconexão e o registro dos handlers de mensagens ficam
 * no index.js, garantindo que toda queda de conexão gere um socket
 * novo com todos os comandos reanexados corretamente.
 */
const {
    default: makeWASocket,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const readline = require('readline');
const path = require('path');
const { verticalLog } = require('./lib/utils');
const botstate = require('./lib/botstate');
const stats = require('./lib/stats');
const config = require('./configuration');

// Caminho ABSOLUTO da sessão: funciona em qualquer ambiente e a partir de
// qualquer diretório atual (Termux, Pterodactyl, Windows, npm start, etc.)
const SESSION_PATH = path.join(__dirname, 'lib', 'session_data');
const silentLogger = pino({ level: 'silent' });

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));

// Busca a versão mais recente do protocolo. Se estiver offline, o Baileys
// usa a versão embutida em vez de derrubar o bot.
async function resolveBaileysVersion() {
    try {
        const { version, isLatest } = await fetchLatestBaileysVersion();
        verticalLog({ event: 'SISTEMA', text: `Protocolo WhatsApp: ${version.join('.')} (${isLatest ? 'atualizado' : 'desatualizado'})` });
        return version;
    } catch (err) {
        verticalLog({ event: 'AVISO', text: 'Não foi possível consultar a versão do protocolo. Usando versão padrão do Baileys.' });
        return undefined;
    }
}

async function requestPairing(sock, phoneNumber, attempt = 1) {
    const cleanNum = String(phoneNumber).replace(/[^0-9]/g, '');
    try {
        const code = await sock.requestPairingCode(cleanNum);
        const formatted = code && code.length >= 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
        botstate.setPairingCode(formatted || '');
        verticalLog({ event: 'PAREAMENTO', text: `Código de pareamento: ${formatted}` });
        console.log('\n>>> Abra o WhatsApp no celular: Ajustes > Dispositivos conectados > Conectar um dispositivo > "Conectar com número de telefone" e informe o codigo acima.\n');
    } catch (error) {
        if (attempt < 3) {
            verticalLog({ event: 'PAREAMENTO', text: `Falha ao solicitar codigo (tentativa ${attempt}). Tentando novamente em 5s...` });
            setTimeout(() => requestPairing(sock, cleanNum, attempt + 1), 5000);
        } else {
            botstate.setPairingCode(null, error.message);
            verticalLog({ event: 'ERRO', text: `Nao foi possivel solicitar o codigo de pareamento apos 3 tentativas: ${error.message}` });
        }
    }
}

async function startSocket() {
    const { state, saveCreds } = await useMultiFileAuthState(SESSION_PATH);
    const version = await resolveBaileysVersion();

    const sock = makeWASocket({
        ...(version ? { version } : {}),
        logger: silentLogger,
        printQRInTerminal: true,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, silentLogger),
        },
        browser: ['Ubuntu', 'Chrome', '20.0.04'],
        markOnlineOnConnect: true,
    });

    sock.ev.on('creds.update', saveCreds);

    // Registra o socket cru para o painel web (pareamento por número via site)
    botstate.setSocket(sock);

    // Estado partilhado para o painel web: QR + status da conexão
    sock.ev.on('connection.update', (update) => {
        const { connection, qr } = update;
        if (qr) {
            botstate.setQr(qr);
            stats.pushLog('info', 'QR de pareamento gerado — escaneie pelo painel web');
            verticalLog({ event: 'PAREAMENTO', text: 'QR gerado. Escaneie pelo painel web ou terminal.' });
        }
        if (connection === 'connecting') botstate.setStatus('conectando');
        if (connection === 'open') {
            const user = sock.user ? { id: sock.user.id, name: sock.user.name || '' } : null;
            botstate.setStatus('conectado', { user });
            botstate.setPairingCode(null);
            stats.pushLog('success', `WhatsApp conectado: ${user ? user.id.split(':')[0] : '?'}`);
        }
        if (connection === 'close') botstate.setStatus('reconectando');
    });

    // Sem sessão registrada: pede número para código de pareamento OU usa QR.
    // Em hospedagem sem terminal (freesrv/wispbyte) o readline não funciona,
    // por isso o fallback automático é o QR do painel web (botstate).
    if (!sock.authState?.creds?.registered) {
        let phoneNumber = config.botNumber;
        const temTerminal = process.stdin.isTTY === true;

        if (!phoneNumber && temTerminal) {
            console.log('\n--- CONFIGURACAO DE NUMERO ---');
            try {
                phoneNumber = await question('Digite o numero do WhatsApp (ex: 258834888228):\n> ');
            } catch (_) {
                phoneNumber = ''; // terminal fechado: cai para o QR
            }
        }

        if (phoneNumber) {
            // O Baileys precisa de alguns segundos para o websocket abrir antes
            // de aceitar o pedido de pareamento.
            setTimeout(() => requestPairing(sock, phoneNumber), 3000);
        } else {
            stats.pushLog('info', 'Pareamento por QR: escaneie o código no painel web');
            verticalLog({ event: 'PAREAMENTO', text: 'Sem terminal/numero definido. Pareie escaneando o QR no painel web.' });
            console.log('\n>>> Pareamento por QR: abra o painel web e escaneie o codigo.\n>>> (Ou defina BOT_NUMBER para receber um codigo de pareamento.)\n');
            // O QR chega pelo evento connection.update -> botstate.setQr
        }
    }

    return sock;
}

module.exports = startSocket;

/* Este arquivo contém a lógica de conexão do bot. CarsaiBot / cbot */
