/**
 * lib/botstate.js - Estado partilhado da conexão WhatsApp do CarsaiBot (cbot)
 *
 * Guarda o QR de pareamento (como imagem data-URL), o estado da conexão e os
 * dados do utilizador ligado. É consumido pelo painel web para mostrar em
 * tempo real se o bot está ligado e para permitir o pareamento pelo navegador
 * em plataformas como a freesrv/wispbyte (onde não há acesso ao terminal).
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const QRCode = require('qrcode');

const state = {
    status: 'iniciando',    // iniciando | aguardando_qr | conectando | conectado | reconectando | encerrando
    qrDataUrl: null,        // imagem PNG em data-URL para o painel
    qrAt: null,             // quando o QR foi gerado
    user: null,             // { id, name } após conectar
    connectedAt: null,
    lastError: null,
    socket: null,           // referência ao sock cru (pareamento via painel)
    pairingCode: null,      // código de pareamento ativo (XXXX-XXXX) para o painel
    pairingError: null,     // erro do último pedido de código de pareamento
};

function setStatus(status, extra = {}) {
    state.status = status;
    if (status === 'conectado') {
        state.qrDataUrl = null;
        state.connectedAt = Date.now();
    }
    if (extra.user) state.user = extra.user;
    if (extra.error) state.lastError = String(extra.error).slice(0, 300);
}

async function setQr(qrString) {
    try {
        state.qrDataUrl = await QRCode.toDataURL(qrString, { width: 512, margin: 1 });
        state.qrAt = Date.now();
        state.status = 'aguardando_qr';
    } catch (_) {
        state.qrDataUrl = null;
    }
}

function getBotState() {
    return {
        status: state.status,
        qrDataUrl: state.qrDataUrl,
        qrAt: state.qrAt,
        user: state.user,
        connectedAt: state.connectedAt,
        lastError: state.lastError,
        pairingCode: state.pairingCode,
        pairingError: state.pairingError,
    };
}

/** Código de pareamento mostrado no painel. `erro` preenche pairingError. */
function setPairingCode(code, erro = null) {
    state.pairingCode = (code === null || code === '') ? null : String(code);
    state.pairingError = erro ? String(erro).slice(0, 200) : null;
}

/** Registra o socket cru para operações do painel (código de pareamento). */
function setSocket(sock) { state.socket = sock || null; }
function getSocket() { return state.socket; }

module.exports = { setStatus, setQr, getBotState, setSocket, getSocket, setPairingCode };

/* CarsaiBot - cbot - carsai - CarsaiDev */
