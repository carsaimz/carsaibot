/**
 * lib/accounts.js - MULTI-CONTA (multi-device) do CarsaiBot
 *
 * O bot corre vários números de WhatsApp no MESMO processo: a conta
 * principal ("main") + contas extra. Cada conta tem:
 *   • sessão própria em lib/sessions/<id>/ (com migração automática da
 *     antiga lib/session_data para lib/sessions/main — nada se perde)
 *   • socket Baileys próprio, comandos e fila anti-ban (ver index.js)
 *   • estado próprio no painel (QR, código de pareamento, status)
 *
 * Registos guardados em database/accounts.json:
 *   [{ id, numero, label, createdAt, addedBy }]
 *
 * Operações runtime (iniciar/parar/limpar) são delegadas ao "driver"
 * registado pelo index.js — evita dependência circular.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const fs = require('fs');
const path = require('path');

const REGISTO_PATH = path.join(__dirname, '..', 'database', 'accounts.json');
const SESSIONS_BASE = path.join(__dirname, 'sessions');
const SESSAO_LEGACY = path.join(__dirname, 'session_data');

// Driver runtime (preenchido pelo index.js no arranque)
const driver = {
    iniciar: null,      // async (account) => void
    parar: null,        // (id) => void
    limparSessao: null, // (id) => { ok, motivo? }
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
    fs.writeFileSync(REGISTO_PATH, JSON.stringify(contas, null, 2));
}

/** Contas gravadas SEM a principal (main é implícita e sempre existe). */
function listar() {
    return lerRegisto();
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
/** Registo em disco de uma conta nova (runtime inicia no driver). */
function adicionar(numero, label = '', addedBy = '') {
    const limpo = String(numero || '').replace(/[^0-9]/g, '');
    if (limpo.length < 10 || limpo.length > 15) {
        return { ok: false, motivo: 'Número inválido — use formato internacional só com dígitos (ex: 258840000000).' };
    }
    const todas = lerRegisto();
    if (todas.some(c => c.numero === limpo)) {
        return { ok: false, motivo: `O número ${limpo} já está registado como conta.` };
    }
    const id = 'conta-' + limpo.slice(-4) + '-' + Math.random().toString(36).slice(2, 6);
    const conta = { id, numero: limpo, label: label || '', createdAt: new Date().toISOString(), addedBy: String(addedBy || '') };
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

module.exports = {
    migrarSessaoAntiga,
    listar,
    obter,
    adicionar,
    remover,
    sessaoPath,
    SESSAO_LEGACY,
    // Pontes runtime (preenchidas pelo index.js)
    setDriver(d) { Object.assign(driver, d || {}); },
    iniciarConta(idOuNumero) {
        const conta = obter(idOuNumero);
        if (!conta) return { ok: false, motivo: 'Conta não encontrada.' };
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
};

/* CarsaiBot - carsai - CarsaiDev */
