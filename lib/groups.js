/**
 * lib/groups.js - APROVAÇÃO DE GRUPOS do CarsaiBot
 *
 * Nova regra pedida pelo dono (v0.3.0): o bot SÓ responde em grupos
 * APROVADOS — não importa se o bot é admin ou não. Grupo sem aprovação
 * tem comandos ignorados (silencioso para os membros; o dono recebe um
 * aviso com o passo-a-passo para aprovar).
 *
 * - Estado persistido em database/grupos.json (sobrevive a reinícios).
 * - Aprovação: pelo chat (!aprovargrupo / !grupos aprovar N) ou pelo
 *   painel web (página Grupos).
 * - requireGroupApproval=false desliga o portão (responde em todos).
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database', 'grupos.json');

/** Notificação "grupo não aprovado" para o dono: no máximo 1 a cada 10 min por grupo. */
const AVISO_COOLDOWN_MS = 10 * 60 * 1000;
const ultimoAviso = new Map(); // jid -> timestamp

function lerDB() {
    try {
        if (!fs.existsSync(DB_PATH)) return {};
        const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
        return data && typeof data === 'object' ? data : {};
    } catch (_) {
        return {};
    }
}

function gravarDB(data) {
    try {
        const dir = path.dirname(DB_PATH);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        const tmp = `${DB_PATH}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
        fs.renameSync(tmp, DB_PATH);
        return true;
    } catch (e) {
        console.error(`[GRUPOS] Falha ao gravar ${DB_PATH}: ${e.message}`);
        return false;
    }
}

/** O grupo está aprovado para o bot responder? */
function foiAprovado(jid) {
    if (!jid) return false;
    const db = lerDB();
    return !!(db[jid] && db[jid].aprovado === true);
}

/** Registo completo de um grupo (ou null). */
function obter(jid) {
    if (!jid) return null;
    const db = lerDB();
    return db[jid] || null;
}

/** Aprova um grupo. porJid/porNumero = quem aprovou (dono). */
function aprovar(jid, { nome = '', por = '' } = {}) {
    if (!jid || !String(jid).endsWith('@g.us')) {
        return { ok: false, motivo: 'JID inválido — tem de terminar em @g.us (use !grupos para ver os IDs).' };
    }
    const db = lerDB();
    const anterior = db[jid] || {};
    db[jid] = {
        ...anterior,
        jid,
        nome: nome || anterior.nome || '',
        aprovado: true,
        aprovadoEm: new Date().toISOString(),
        aprovadoPor: por || anterior.aprovadoPor || '',
    };
    gravarDB(db);
    return { ok: true, grupo: db[jid] };
}

/** Retira a aprovação (o bot volta a ignorar os comandos desse grupo). */
function desaprovar(jid) {
    const db = lerDB();
    if (!db[jid]) return { ok: false, motivo: 'Este grupo não está na lista de grupos conhecidos.' };
    db[jid].aprovado = false;
    db[jid].aprovadoEm = null;
    db[jid].aprovadoPor = '';
    delete db[jid].removidoEm;
    gravarDB(db);
    return { ok: true, grupo: db[jid] };
}

/** Remove o registo (deixa de aparecer na lista; o grupo volta a "desconhecido"). */
function remover(jid) {
    const db = lerDB();
    if (!db[jid]) return { ok: false, motivo: 'Grupo não encontrado na lista.' };
    delete db[jid];
    gravarDB(db);
    return { ok: true };
}

/** Guarda/atualiza o nome do grupo (chamado quando chegamos a ver o nome). */
function atualizarMeta(jid, { nome = '', tamanho = null } = {}) {
    if (!jid) return;
    const db = lerDB();
    const anterior = db[jid] || {};
    db[jid] = {
        ...anterior,
        jid,
        nome: nome || anterior.nome || '',
        ...(tamanho != null ? { membros: tamanho } : {}),
        vistoEm: new Date().toISOString(),
    };
    gravarDB(db);
}

/** Lista todos os registos: [{ jid, nome, aprovado, aprovadoEm, ... }] */
function listar() {
    const db = lerDB();
    return Object.values(db).sort((a, b) => {
        // aprovados primeiro, depois por nome
        if (!!a.aprovado !== !!b.aprovado) return a.aprovado ? -1 : 1;
        return String(a.nome || a.jid).localeCompare(String(b.nome || b.jid));
    });
}

/**
 * Deve o bot avisar AGORA o dono de que este grupo não está aprovado?
 * (limitado a 1 aviso por grupo a cada 10 min — nunca vira spam)
 */
function podeAvisarAgora(jid) {
    const agora = Date.now();
    const ultimo = ultimoAviso.get(jid) || 0;
    if (agora - ultimo < AVISO_COOLDOWN_MS) return false;
    ultimoAviso.set(jid, agora);
    return true;
}

module.exports = {
    foiAprovado,
    obter,
    aprovar,
    desaprovar,
    remover,
    listar,
    atualizarMeta,
    podeAvisarAgora,
    DB_PATH,
};

/* CarsaiBot - carsai - CarsaiDev */
