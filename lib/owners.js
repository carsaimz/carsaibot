/**
 * lib/owners.js - Gestão de donos (owners) do CarsaiBot (cbot)
 *
 * Suporta VÁRIOS donos ao mesmo tempo. Os donos podem ser alterados
 * diretamente no chat com o comando !dono (apenas pelos próprios donos).
 *
 *  - Donos padrão (configuration.js / env OWNER_NUMBERS):
 *      258847545020 e 258874512581
 *  - Donos extra adicionados no chat ficam guardados em database/owners.json
 *    e sobrevivem a reinícios do bot.
 *  - Donos padrão não podem ser removidos (garante que o bot nunca fica
 *    sem dono). Os extra podem ser removidos a qualquer momento.
 *
 * Uso em comandos:
 *   const { isOwner } = require('../lib/owners');
 *   if (!isOwner(sender)) { ... }
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const fs = require('fs');
const path = require('path');
const config = require('../configuration');

const OWNERS_PATH = path.join(__dirname, '..', 'database', 'owners.json');

// LIDs confirmados como pertencentes a um dono (grupos/comunidades LID).
// Preenchido em tempo de execução pelo index.js via noteSender().
const lidConfirmados = new Set();

function normalizar(numero) {
    const digits = String(numero || '').replace(/[^0-9]/g, '');
    return digits.length === 9 ? `258${digits}` : digits;
}

function getSenderIdentifiers(msg) {
    const key = msg?.key || {};
    return {
        sender: key.participant || key.remoteJid || '',
        altSender: msg?.senderPn || key.participantAlt || (!key.participant && key.remoteJidAlt) || '',
    };
}

function lerFicheiro() {
    try {
        if (!fs.existsSync(OWNERS_PATH)) return [];
        const data = JSON.parse(fs.readFileSync(OWNERS_PATH, 'utf-8'));
        return Array.isArray(data) ? data : [];
    } catch (_) {
        return [];
    }
}

function guardarFicheiro(lista) {
    const dir = path.dirname(OWNERS_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${OWNERS_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(lista, null, 2));
    fs.renameSync(tmp, OWNERS_PATH);
}

/** Donos padrão definidos em configuration.js (ou env OWNER_NUMBERS). */
function donosPadrao() {
    const base = Array.isArray(config.ownerNumbers) && config.ownerNumbers.length
        ? config.ownerNumbers
        : ['258847545020', '258874512581'];
    return base.map(normalizar).filter(Boolean);
}

/** Lista completa de donos (padrão + adicionados no chat), sem duplicados. */
function getOwners() {
    const todos = new Set(donosPadrao());
    for (const n of lerFicheiro()) {
        const num = normalizar(n);
        if (num) todos.add(num);
    }
    return Array.from(todos);
}

/** Primeiro dono (compatibilidade com código antigo que usa config.ownerNumber). */
function primaryOwner() {
    return getOwners()[0] || '';
}

/**
 * Extrai os dígitos de um JID/numero de remetente.
 * Aceita: "258...", "258...@s.whatsapp.net", "258...:2@s.whatsapp.net".
 */
function extrairRemetente(sender) {
    const antes = String(sender || '').split('@')[0];
    return normalizar(antes.split(':')[0]);
}

/** Verifica se o remetente é dono (por número; LIDs confirmados contam). */
function isOwner(sender, altSender) {
    if (!sender) return false;
    const rem = extrairRemetente(sender);

    // LID confirmado anteriormente como dono
    if (String(sender).includes('@lid') && lidConfirmados.has(String(sender))) return true;

    const donos = getOwners();
    if (donos.includes(rem)) return true;

    // O número alternativo permite validar remetentes identificados por LID.
    if (altSender && isOwner(altSender)) return true;
    return false;
}

/**
 * Regista a correspondência LID <-> número do dono. Chamado pelo index.js
 * para cada mensagem recebida; se o altSender (número real) for dono, o
 * LID passa a ser tratado como dono nas próximas mensagens.
 */
function noteSender(sender, altSender) {
    if (!sender || !altSender) return;
    if (String(sender).includes('@lid') && isOwner(altSender)) {
        lidConfirmados.add(String(sender));
    }
}

/** Adiciona um dono extra (guardado em database/owners.json). */
function addOwner(numero) {
    const num = normalizar(numero);
    if (!num || num.length < 7) return { ok: false, motivo: 'número inválido (use formato internacional, ex: 258847545020)' };
    if (getOwners().includes(num)) return { ok: false, motivo: 'já é dono' };
    if (!/^[0-9]{7,15}$/.test(num)) return { ok: false, motivo: 'número inválido' };

    const lista = lerFicheiro();
    lista.push(num);
    guardarFicheiro(lista);
    return { ok: true, donos: getOwners() };
}

/** Remove um dono extra. Donos padrão não podem ser removidos. */
function removeOwner(numero) {
    const num = normalizar(numero);
    if (donosPadrao().includes(num)) {
        return { ok: false, motivo: 'é dono padrão do bot e não pode ser removido' };
    }
    const lista = lerFicheiro();
    const idx = lista.indexOf(num);
    if (idx === -1) return { ok: false, motivo: 'não está na lista de donos' };

    lista.splice(idx, 1);
    guardarFicheiro(lista);
    return { ok: true, donos: getOwners() };
}

module.exports = {
    getOwners,
    isOwner,
    getSenderIdentifiers,
    noteSender,
    addOwner,
    removeOwner,
    primaryOwner,
    donosPadrao,
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
