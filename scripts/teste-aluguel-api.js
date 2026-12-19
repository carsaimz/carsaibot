/**
 * scripts/teste-aluguel-api.js — Integração: painel web + contas + aluguel (v0.2.0)
 * Sobe o dashboard com um driver runtime SIMULADO, exercita
 * adicionar com período → código → listar → renovar → expirar → remover.
 */
const PORTA = 13246;
process.env.DASH_PORT = String(PORTA);
const config = require('../configuration');
config.dashboard.enabled = true;
config.dashboard.port = PORTA;
config.dashboard.password = 'teste123';

const assert = require('assert');
const botstate = require('../lib/botstate');
const accounts = require('../lib/accounts');

// Driver runtime simulado: "inicia" a conta e emite um código fake em ~1s
accounts.setDriver({
    iniciar: async (conta) => {
        const st = botstate.ensureAccountState(conta.id, conta.numero);
        botstate.setStatus('conectando', {}, st);
        setTimeout(() => botstate.setPairingCode('ABCD-1234', null, st), 1000);
    },
    parar: (id) => {
        const st = botstate.getAccountState(id);
        if (st) botstate.setStatus('encerrando', {}, st);
    },
    limparSessao: (id) => ({ ok: true, id }),
    parear: async (id, numero) => {
        const st = botstate.ensureAccountState(id, numero);
        setTimeout(() => botstate.setPairingCode('9876-ABCD', null, st), 800);
        await new Promise(r => setTimeout(r, 1100));
        return { ok: true, codigo: '9876-ABCD' };
    },
    renovar: async () => ({ ok: false, motivo: 'runtime real ausente no teste (renovar usa contasAPI do index.js)' }),
});

const { startDashboard } = require('../lib/dashboard');
startDashboard();

const BASE = `http://127.0.0.1:${PORTA}`;
let TOKEN = '';

async function api(path, opts = {}) {
    const res = await fetch(BASE + path, {
        ...opts,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN, ...(opts.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
}

async function main() {
    const login = await api('/api/login', { method: 'POST', body: JSON.stringify({ senha: 'teste123' }) });
    assert.strictEqual(login.status, 200, 'login');
    TOKEN = login.data.token;

    const num = '2588' + String(Date.now()).slice(-8);

    // 1) adicionar com período
    const add = await api('/api/accounts', { method: 'POST', body: JSON.stringify({ number: num, periodo: '1h' }) });
    assert.strictEqual(add.status, 201, 'POST /api/accounts -> 201');
    assert.strictEqual(add.data.codigo, 'ABCD-1234', 'código devolvido na resposta');
    assert.strictEqual(add.data.conta.plano, '1 hora', 'plano na conta');
    assert.ok(add.data.conta.expiraEm, 'expiraEm');
    const idConta = add.data.conta.id;

    // 2) listar — campos de aluguel presentes
    const lista = await api('/api/accounts');
    const c = lista.data.contas.find(x => x.id === idConta);
    assert.ok(c, 'conta na listagem');
    assert.strictEqual(c.restante.includes('h') || c.restante.includes('min'), true, 'restante: ' + c.restante);
    assert.strictEqual(lista.data.contas[0].id, 'main', 'main sempre primeiro');

    // 3) parear de novo → código novo
    const par = await api(`/api/accounts/${idConta}/pairing`, { method: 'POST', body: JSON.stringify({ number: num }) });
    assert.strictEqual(par.status, 200, 'pairing 200');
    assert.strictEqual(par.data.codigo, '9876-ABCD', 'novo código');

    // 4) renovar via runtime real não existe no teste → endpoint devolve 400 com motivo claro
    const ren = await api(`/api/accounts/${idConta}/renovar`, { method: 'POST', body: JSON.stringify({ periodo: '7d' }) });
    assert.strictEqual(ren.status, 400, 'renovar sem runtime -> 400 claro');

    // 5) expirar manualmente (registado em disco) → conta sai das ativas
    accounts.marcarExpirada(idConta);
    const lista2 = await api('/api/accounts');
    const c2 = lista2.data.contas.find(x => x.id === idConta);
    assert.strictEqual(c2.expirada, true, 'expirada na listagem');
    const par2 = await api(`/api/accounts/${idConta}/pairing`, { method: 'POST', body: JSON.stringify({ number: num }) });
    assert.strictEqual(par2.status, 400, 'parear conta expirada -> 400');
    assert.ok(/renovar/i.test(par2.data.erro), 'mensagem aponta para renovar');

    // 6) remover
    const del = await api(`/api/accounts/${idConta}`, { method: 'DELETE' });
    assert.strictEqual(del.status, 200, 'DELETE conta');

    // 7) páginas renderizam
    for (const p of ['/', '/contas', '/sobre']) {
        const res = await fetch(BASE + p);
        assert.strictEqual(res.status, 200, `página ${p}`);
    }

    console.log('INTEGRAÇÃO ALUGUEL/PAINEL: TODOS OS TESTES PASSARAM ✔');
    process.exit(0);
}

main().catch((e) => { console.error('FALHA:', e.message); process.exit(1); });
