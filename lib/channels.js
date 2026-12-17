/**
 * lib/channels.js - Registro de Canais (newsletter) do CarsaiBot (cbot)
 *
 * O bot NÃO lê/age em todos os canais — apenas nos canais registados
 * pelo dono (database/canais.json). Em canais não registados, as
 * mensagens são ignoradas silenciosamente.
 *
 * Usado por:
 *  - index.js (gate de mensagens: só processa canais registados)
 *  - commands/canais.js (gestão: !canais add/del, inclusive "aqui")
 *  - commands/postcanal.js (publicação)
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const fs = require('fs');
const path = require('path');

const CANAIS_PATH = path.join(__dirname, '..', 'database', 'canais.json');

function lerCanais() {
    try {
        if (!fs.existsSync(CANAIS_PATH)) return [];
        const data = JSON.parse(fs.readFileSync(CANAIS_PATH, 'utf-8'));
        return Array.isArray(data) ? data : [];
    } catch (_) {
        return [];
    }
}

function guardarCanais(lista) {
    const dir = path.dirname(CANAIS_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${CANAIS_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(lista, null, 2));
    fs.renameSync(tmp, CANAIS_PATH);
}

/** O JID é um canal registado pelo dono? */
function isRegistered(jid) {
    return lerCanais().includes(jid);
}

/** Adiciona um canal ao registro. Retorna { ok, motivo? }. */
function addCanal(jid) {
    const limpo = String(jid || '').trim();
    if (!limpo.endsWith('@newsletter')) {
        return { ok: false, motivo: 'JID inválido: deve terminar em @newsletter' };
    }
    const canais = lerCanais();
    if (canais.includes(limpo)) return { ok: false, motivo: 'já está registado' };
    canais.push(limpo);
    guardarCanais(canais);
    return { ok: true, canais: lerCanais() };
}

/** Remove um canal do registro. */
function removeCanal(jid) {
    const canais = lerCanais();
    const idx = canais.indexOf(String(jid || '').trim());
    if (idx === -1) return { ok: false, motivo: 'não está na lista' };
    canais.splice(idx, 1);
    guardarCanais(canais);
    return { ok: true, canais: lerCanais() };
}

module.exports = { lerCanais, guardarCanais, isRegistered, addCanal, removeCanal };
/* CarsaiBot - cbot - carsai - CarsaiDev */
