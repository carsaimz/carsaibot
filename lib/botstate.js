/**
 * lib/botstate.js - Estado partilhado da conexão WhatsApp do CarsaiBot
 *
 * MULTI-CONTA: mantém um mapa de estados por conta (cada número tem o seu
 * QR, código de pareamento, estado e utilizador) + estado "principal"
 * compatível com as versões anteriores (usado pelo painel e pela camada
 * antiga de pareamento).
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const QRCode = require('qrcode');

/** Estado base de uma conta (uma por número de WhatsApp ligado ao bot). */
function estadoContaNovo() {
    return {
        id: 'main',
        numero: '',
        status: 'iniciando',   // iniciando | aguardando_qr | conectando | conectado | reconectando | encerrando | removida
        qrDataUrl: null,       // imagem PNG em data-URL para o painel (SÓ se o dono pediu QR)
        qrRaw: null,           // QR cru do Baileys guardado em silêncio (virá imagem só sob pedido)
        qrAt: null,            // quando o QR foi gerado
        pedirQr: false,        // o dono pediu QR no painel? Só então o QR vira imagem
        qrAvisado: false,      // evita repetir o aviso "pareie pelo painel" a cada QR rotativo
        user: null,            // { id, name } após conectar
        connectedAt: null,
        lastError: null,
        socket: null,          // referência ao sock cru (pareamento via painel)
        pairingCode: null,     // código de pareamento ativo (XXXX-XXXX)
        pairingError: null,    // erro do último pedido de código de pareamento
        conectouUmaVez: false, // já chegou a abrir a conexão alguma vez?
        // NOTA: a sessão nunca é limpa por falhas — só na desvinculação
        // (loggedOut) ou por pedido do dono (ver index.js).
    };
}

const state = {
    // Conta PRINCIPAL — mantém a API antiga intacta (setStatus/setQr/getBotState)
    ...estadoContaNovo(),
    // Mapa de contas extra (o 'main' fica fora do mapa; listagem junta tudo)
    contas: new Map(), // id -> estado (sem 'main')
};

/** Criar/registar o estado de uma conta nova (ou obter o existente). */
function ensureAccountState(id, numero = '') {
    const chave = String(id || 'main');
    if (chave === 'main') {
        state.numero = numero || state.numero;
        return state;
    }
    if (!state.contas.has(chave)) {
        const novo = estadoContaNovo();
        novo.id = chave;
        novo.numero = numero || '';
        state.contas.set(chave, novo);
    } else if (numero) {
        state.contas.get(chave).numero = numero;
    }
    return state.contas.get(chave);
}

/** Remover o estado runtime de uma conta. */
function dropAccountState(id) {
    const chave = String(id || '');
    if (chave && chave !== 'main') state.contas.delete(chave);
}

function setStatus(status, extra = {}, accountState = state) {
    accountState.status = status;
    if (status === 'conectado') {
        accountState.qrDataUrl = null;
        accountState.qrRaw = null;
        accountState.pedirQr = false;
        accountState.qrAvisado = false;
        accountState.connectedAt = Date.now();
        accountState.conectouUmaVez = true;
    }
    if (extra.user) accountState.user = extra.user;
    if (extra.error) accountState.lastError = String(extra.error).slice(0, 300);
}

async function setQr(qrString, accountState = state) {
    try {
        accountState.qrDataUrl = await QRCode.toDataURL(qrString, { width: 512, margin: 1 });
        accountState.qrAt = Date.now();
        accountState.status = 'aguardando_qr';
    } catch (_) {
        accountState.qrDataUrl = null;
    }
}

/**
 * QR SÓ QUANDO PEDIDO: o dono clicou "Gerar QR" no painel (on=true) ou
 * "Fechar" (on=false). Com on=true, se já existe um QR cru guardado do
 * servidor do WhatsApp ele vira imagem NA HORA; senão o próximo evento
 * qr (chega em segundos) preenche — nada de QR girando sem pedir.
 */
function pedirQr(accountState = state, on = true) {
    accountState.pedirQr = !!on;
    if (!on) {
        accountState.qrDataUrl = null;
        if (accountState.status === 'aguardando_qr') accountState.status = 'conectando';
        return;
    }
    if (accountState.qrRaw) setQr(accountState.qrRaw, accountState);
}

function getBotState() {
    return {
        status: state.status,
        qrDataUrl: state.qrDataUrl,
        qrAt: state.qrAt,
        pedirQr: !!state.pedirQr,
        user: state.user,
        connectedAt: state.connectedAt,
        lastError: state.lastError,
        pairingCode: state.pairingCode,
        pairingError: state.pairingError,
        // Multi-conta: resumo por conta para o painel
        contas: listarEstados(),
    };
}

/** Lista compacta dos estados de TODAS as contas (principal primeiro). */
function listarEstados() {
    const principal = resumoConta(state);
    const extras = [...state.contas.values()].map(resumoConta);
    return [principal, ...extras];
}

function resumoConta(c) {
    return {
        id: c.id,
        numero: c.numero || (c.user?.id ? String(c.user.id).split(':')[0] : ''),
        status: c.status,
        user: c.user,
        qrDataUrl: c.qrDataUrl,
        qrAt: c.qrAt,
        connectedAt: c.connectedAt,
        lastError: c.lastError,
        pairingCode: c.pairingCode,
        pairingError: c.pairingError,
        pedirQr: !!c.pedirQr,
    };
}

function getAccountState(id) {
    const chave = String(id || 'main');
    return chave === 'main' ? state : state.contas.get(chave) || null;
}

/** Socket cru de uma conta ('main' por omissão). */
function getSocket(id = 'main') {
    const c = getAccountState(id);
    return c ? c.socket : null;
}

/** Código de pareamento mostrado no painel. `erro` preenche pairingError. */
function setPairingCode(code, erro = null, accountState = state) {
    accountState.pairingCode = (code === null || code === '') ? null : String(code);
    accountState.pairingError = erro ? String(erro).slice(0, 200) : null;
}

/** Registra o socket cru de uma conta para operações do painel. */
function setSocket(sock, accountState = state) { accountState.socket = sock || null; }

module.exports = {
    ensureAccountState,
    dropAccountState,
    setStatus,
    setQr,
    pedirQr,
    getBotState,
    getAccountState,
    getSocket,
    setSocket,
    setPairingCode,
    listarEstados,
};

/* CarsaiBot - carsai - CarsaiDev */
