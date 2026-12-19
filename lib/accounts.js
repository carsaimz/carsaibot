/**
 * lib/accounts.js - MULTI-CONTA (multi-device) e ALUGUEL do CarsaiBot
 *
 * O bot corre vários números de WhatsApp no MESMO processo: a conta
 * principal ("main") + contas extra. Cada conta tem:
 *   • sessão própria em lib/sessions/<id>/ (com migração automática da
 *     antiga lib/session_data para lib/sessions/main — nada se perde)
 *   • socket Baileys próprio, comandos e fila anti-ban (ver index.js)
 *   • estado próprio no painel (QR, código de pareamento, status)
 *   • DURAÇÃO/ALUGUEL opcional: !contas add <num> 7d / !alugar <num> 1h
 *
 * Registos guardados em database/accounts.json:
 *   [{ id, numero, label, createdAt, addedBy,
 *      plano, expiraEm, expirada, alugadoPor }]
 *
 * Operações runtime (iniciar/parar/limpar/parear/renovar) são delegadas
 * ao "driver" registado pelo index.js — evita dependência circular.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const fs = require('fs');
const path = require('path');
const config = require('../configuration');

const REGISTO_PATH = path.join(__dirname, '..', 'database', 'accounts.json');
const SESSIONS_BASE = path.join(__dirname, 'sessions');
const SESSAO_LEGACY = path.join(__dirname, 'session_data');

// Driver runtime (preenchido pelo index.js no arranque)
const driver = {
    iniciar: null,      // async (account) => void
    parar: null,        // (id) => void
    limparSessao: null, // (id) => { ok, motivo? }
    parear: null,       // async (id, numero) => { ok, codigo?, erro?, motivo? }
    renovar: null,      // async (id, periodo) => { ok, motivo? }
};

// ===================== MIGRAÇÃO DA SESSÃO ANTIGA =====================
// Se existir a pasta antiga lib/session_data (uma conta só) e ainda não
// houver lib/sessions/main, move para lib/sessions/main — o dono mantém
// o pareamento sem precisar escanear QR outra vez.
function migrarSessaoAntiga() {
    try {
        const destino = path.join(SESSIONS_BASE, 'main');
        if (fs.existsSync(SESSAO_LEGACY) && fs.readdirSync(SESSAO_LEGACY).length > 0 && !fs.existsSync(destino)) {
            fs.mkdirSync(SESSIONS_BASE, { recursive: true });
            fs.renameSync(SESSAO_LEGACY, destino);
            console.log(`[CONTA] Sessão antiga migrada: lib/session_data -> lib/sessions/main`);
        }
    } catch (e) {
        console.log(`[CONTA] Aviso: não consegui migrar a sessão antiga (${e.message})`);
    }
}

// ===================== PERÍODOS (ALUGUEL / DURAÇÃO) =====================
// Formatos aceites: 30m | 30min | 90m | 1h | 2h | 1d | 7d | 14d | 30d |
// 1semana | 2semanas | teste (30 minutos) | vazio = indeterminado.
function parsePeriodo(texto) {
    const t = String(texto || '').trim().toLowerCase();
    if (!t) return { ms: null, label: 'indeterminado' };
    if (['teste', 'test', 'demo', 'trial'].includes(t)) {
        return { ms: 30 * 60000, label: 'teste (30 min)' };
    }
    const m = t.match(/^(\d{1,5})\s*(min|minutos?|m|h|horas?|d|dias?|semanas?|semana|s)$/);
    if (!m) return null;
    const n = parseInt(m[1], 10);
    if (!Number.isFinite(n) || n <= 0) return null;
    const un = m[2];
    let ms = null;
    let nome = '';
    if (/^(m|min|minutos?)$/.test(un)) { ms = n * 60000; nome = n === 1 ? 'minuto' : 'minutos'; }
    else if (/^(h|horas?)$/.test(un)) { ms = n * 3600000; nome = n === 1 ? 'hora' : 'horas'; }
    else if (/^(d|dias?)$/.test(un)) { ms = n * 86400000; nome = n === 1 ? 'dia' : 'dias'; }
    else if (/^(semanas?|s)$/.test(un)) { ms = n * 7 * 86400000; nome = n === 1 ? 'semana' : 'semanas'; }
    if (ms === null) return null;
    if (ms > 366 * 86400000) return null; // teto sanitário: 366 dias
    return { ms, label: `${n} ${nome}` };
}

/** "6d 23h" | "45 min" | "indeterminado" | "expirado" a partir de expiraEm. */
function formatarRestante(expiraEm) {
    if (!expiraEm) return 'indeterminado';
    const restante = new Date(expiraEm).getTime() - Date.now();
    if (!Number.isFinite(restante)) return 'indeterminado';
    if (restante <= 0) return 'expirado';
    const min = Math.floor(restante / 60000);
    const h = Math.floor(min / 60);
    const d = Math.floor(h / 24);
    if (d > 0) return `${d}d ${h % 24}h`;
    if (h > 0) return `${h}h ${min % 60}min`;
    if (min > 0) return `${min} min`;
    return 'menos de 1 min';
}

// ===================== REGISTO EM DISCO =====================
function lerRegisto() {
    try {
        if (!fs.existsSync(REGISTO_PATH)) return [];
        const dados = JSON.parse(fs.readFileSync(REGISTO_PATH, 'utf-8'));
        return Array.isArray(dados) ? dados : [];
    } catch (_) {
        return [];
    }
}

function gravarRegisto(contas) {
    fs.mkdirSync(path.dirname(REGISTO_PATH), { recursive: true });
    const tmp = `${REGISTO_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(contas, null, 2));
    fs.renameSync(tmp, REGISTO_PATH);
}

/** Contas gravadas SEM a principal (main é implícita e sempre existe). */
function listar() {
    return lerRegisto();
}

/** Só as contas que ainda NÃO expiraram (as expiradas não religam sozinhas). */
function listarAtivas() {
    return lerRegisto().filter(c => !c.expirada);
}

/** Conta por id ou por número (procura no registo; main respondida à parte). */
function obter(idOuNumero) {
    const chave = String(idOuNumero || '').replace(/[^0-9a-zA-Z]/g, '');
    if (!chave) return null;
    const todas = lerRegisto();
    const direto = todas.find(c => String(c.id) === idOuNumero);
    if (direto) return direto;
    const numero = chave;
    return todas.find(c => String(c.numero).endsWith(numero.slice(-9))) || null;
}

function sessaoPath(id) {
    const chave = String(id || 'main');
    return path.join(SESSIONS_BASE, chave === 'main' ? 'main' : chave);
}

// ===================== ADICIONAR / REMOVER =====================
/**
 * Registo em disco de uma conta nova (runtime inicia no driver).
 *   periodo  — '30m', '1h', '7d', 'teste'... (vazio = indeterminado)
 *   alugadoPor — JID de quem alugou (opcional; preenchido pelo !alugar)
 */
function adicionar(numero, label = '', addedBy = '', periodo = '', alugadoPor = '') {
    const limpo = String(numero || '').replace(/[^0-9]/g, '');
    if (limpo.length < 10 || limpo.length > 15) {
        return { ok: false, motivo: 'Número inválido — use formato internacional só com dígitos (ex: 258840000000).' };
    }
    const todas = lerRegisto();
    if (todas.some(c => c.numero === limpo)) {
        return { ok: false, motivo: `O número ${limpo} já está registado como conta.` };
    }
    // Limite de contas (configurável no site/chat: maxContas)
    const max = Number(config.maxContas) > 0 ? Number(config.maxContas) : 0;
    if (max && todas.length >= max) {
        return { ok: false, motivo: `Limite de contas atingido (${max} extra(s)). Aumente com ${config.prefix}config set maxContas <n> ou no site.` };
    }
    // Período de aluguel/duração
    let plano = 'indeterminado';
    let expiraEm = null;
    if (periodo) {
        const p = parsePeriodo(periodo);
        if (!p) {
            return { ok: false, motivo: 'Período inválido. Use: 30m, 90m, 1h, 2h, 1d, 7d, 30d, 1semana ou teste (=30 min). Sem período fica indeterminado.' };
        }
        if (p.ms) {
            plano = p.label;
            expiraEm = new Date(Date.now() + p.ms).toISOString();
        }
    }
    const id = 'conta-' + limpo.slice(-4) + '-' + Math.random().toString(36).slice(2, 6);
    const conta = {
        id,
        numero: limpo,
        label: label || '',
        createdAt: new Date().toISOString(),
        addedBy: String(addedBy || ''),
        alugadoPor: String(alugadoPor || '') || undefined,
        plano,
        expiraEm,
        expirada: false,
    };
    todas.push(conta);
    gravarRegisto(todas);
    return { ok: true, conta, todas };
}

function remover(idOuNumero) {
    const conta = obter(idOuNumero);
    if (!conta) return { ok: false, motivo: 'Conta não encontrada.' };
    const todas = lerRegisto().filter(c => c.id !== conta.id);
    gravarRegisto(todas);
    // Limpa a sessão em disco dessa conta
    try { fs.rmSync(sessaoPath(conta.id), { recursive: true, force: true }); } catch (_) { /* */ }
    return { ok: true, conta, todas };
}

/** Marca que o aluguel/duração desta conta terminou (sessão fecha, não religa). */
function marcarExpirada(id) {
    const todas = lerRegisto();
    const conta = todas.find(c => c.id === id);
    if (!conta) return { ok: false, motivo: 'Conta não encontrada.' };
    conta.expirada = true;
    gravarRegisto(todas);
    return { ok: true, conta };
}

/**
 * Renova/altera a duração de uma conta (só o dono pode — ver comandos).
 *   periodo vazio => indeterminado (sem expiração)
 *   se ainda ativa, o novo tempo soma ao que falta (extensão)
 */
function renovar(idOuNumero, periodo = '') {
    const conta = obter(idOuNumero);
    if (!conta) return { ok: false, motivo: 'Conta não encontrada.' };
    const todas = lerRegisto();
    const alvo = todas.find(c => c.id === conta.id);
    if (periodo) {
        const p = parsePeriodo(periodo);
        if (!p) {
            return { ok: false, motivo: 'Período inválido. Use: 30m, 90m, 1h, 2h, 1d, 7d, 30d, 1semana ou teste (=30 min).' };
        }
        if (p.ms) {
            const ativa = alvo.expiraEm && !alvo.expirada && new Date(alvo.expiraEm).getTime() > Date.now();
            const base = ativa ? new Date(alvo.expiraEm).getTime() : Date.now();
            alvo.expiraEm = new Date(base + p.ms).toISOString();
            alvo.plano = p.label;
        } else {
            alvo.expiraEm = null;
            alvo.plano = 'indeterminado';
        }
    } else {
        alvo.expiraEm = null;
        alvo.plano = 'indeterminado';
    }
    alvo.expirada = false;
    gravarRegisto(todas);
    return { ok: true, conta: alvo };
}

module.exports = {
    migrarSessaoAntiga,
    listar,
    listarAtivas,
    obter,
    adicionar,
    remover,
    renovar,
    marcarExpirada,
    sessaoPath,
    parsePeriodo,
    formatarRestante,
    SESSAO_LEGACY,
    // Pontes runtime (preenchidas pelo index.js)
    setDriver(d) { Object.assign(driver, d || {}); },
    iniciarConta(idOuNumero) {
        const conta = obter(idOuNumero);
        if (!conta) return { ok: false, motivo: 'Conta não encontrada.' };
        if (conta.expirada) return { ok: false, motivo: 'A duração/aluguel desta conta expirou. Só o dono pode reativar: !contas renovar ' + conta.numero + ' <período>.' };
        if (!driver.iniciar) return { ok: false, motivo: 'O bot ainda não terminou de arrancar; tente em alguns segundos.' };
        driver.iniciar(conta).catch(() => {});
        return { ok: true, conta };
    },
    pararConta(idOuNumero) {
        const conta = obter(idOuNumero);
        if (!conta) return { ok: false, motivo: 'Conta não encontrada.' };
        if (driver.parar) driver.parar(conta.id);
        return { ok: true };
    },
    limparSessaoConta(idOuNumero) {
        const conta = obter(idOuNumero);
        if (!conta) {
            // 'main' também é aceite para compatibilidade
            if (String(idOuNumero).toLowerCase() === 'main' && driver.limparSessao) return driver.limparSessao('main');
            return { ok: false, motivo: 'Conta não encontrada.' };
        }
        if (driver.limparSessao) return driver.limparSessao(conta.id);
        return { ok: false, motivo: 'Runtime indisponível.' };
    },
    /** Pareia (pede código de pareamento) uma conta — reinicia o socket dela. */
    async parearConta(idOuNumero, numero) {
        if (!driver.parear) return { ok: false, motivo: 'Runtime indisponível; tente em alguns segundos.' };
        return driver.parear(idOuNumero, numero);
    },
    /** Renova a duração e religa a conta (runtime no index.js). */
    async renovarConta(idOuNumero, periodo) {
        if (!driver.renovar) return { ok: false, motivo: 'Runtime indisponível; tente em alguns segundos.' };
        return driver.renovar(idOuNumero, periodo);
    },
};

/* CarsaiBot - carsai - CarsaiDev */
