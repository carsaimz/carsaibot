/* Teste rápido do sistema de aluguel/períodos (v0.2.0) */
const assert = require('assert');
const accounts = require('../lib/accounts');

// parsePeriodo
const casos = [
    ['', { ms: null, label: 'indeterminado' }],
    ['teste', 30 * 60000, 'teste (30 min)'],
    ['TESTE', 30 * 60000, 'teste (30 min)'],
    ['30m', 30 * 60000, '30 minutos'],
    ['90min', 90 * 60000, '90 minutos'],
    ['1h', 3600000, '1 hora'],
    ['2h', 2 * 3600000, '2 horas'],
    ['7d', 7 * 86400000, '7 dias'],
    ['1dia', 86400000, '1 dia'],
    ['2semanas', 14 * 86400000, '2 semanas'],
    ['1s', 7 * 86400000, '1 semana'],
    ['1semana', 7 * 86400000, '1 semana'],
    ['banana', null, null],
    ['0d', null, null],
    ['999d', null, null], // acima do teto de 366 dias? 999 > 366 => null
];
for (const [entrada, esperado, labelEsperado] of casos) {
    const p = accounts.parsePeriodo(entrada);
    if (esperado === null) {
        assert.strictEqual(p, null, `parsePeriodo(${entrada}) devia ser null, veio ${JSON.stringify(p)}`);
    } else if (typeof esperado === 'object') {
        assert.deepStrictEqual(p, esperado, `parsePeriodo(${entrada})`);
    } else {
        assert.strictEqual(p.ms, esperado, `parsePeriodo(${entrada}).ms`);
        assert.strictEqual(p.label, labelEsperado, `parsePeriodo(${entrada}).label`);
    }
}
console.log('OK parsePeriodo (15 casos)');

// formatarRestante
assert.strictEqual(accounts.formatarRestante(null), 'indeterminado');
assert.strictEqual(accounts.formatarRestante(new Date(Date.now() - 1000).toISOString()), 'expirado');
const r = accounts.formatarRestante(new Date(Date.now() + 7 * 86400000 + 3600000).toISOString());
assert.ok(/^7d \d+h$/.test(r), `formatarRestante 7d+1h => ${r}`);
console.log('OK formatarRestante');

// Registo em disco (usa database/accounts.json real do repositório de teste)
const antes = accounts.listar().length;
const TESTNUM = '2588' + String(Date.now()).slice(-8);
const add = accounts.adicionar(TESTNUM, '', 'teste', '7d');
assert.ok(add.ok, 'adicionar com período');
assert.strictEqual(add.conta.plano, '7 dias');
assert.ok(add.conta.expiraEm, 'expiraEm preenchido');
const addDup = accounts.adicionar(TESTNUM);
assert.strictEqual(addDup.ok, false, 'número duplicado rejeitado');
const addInv = accounts.adicionar('258840000002', '', '', 'semana-x');
assert.strictEqual(addInv.ok, false, 'período inválido rejeitado');
// renovar
const ren = accounts.renovar(TESTNUM, '1h');
assert.ok(ren.ok && ren.conta.plano === '1 hora', 'renovar altera o plano');
const renIndef = accounts.renovar(TESTNUM, '');
assert.ok(renIndef.ok && renIndef.conta.expiraEm === null && renIndef.conta.plano === 'indeterminado', 'renovar sem período => indeterminado');
const renNovo = accounts.renovar(TESTNUM, 'teste');
assert.ok(renNovo.ok && renNovo.conta.plano === 'teste (30 min)', 'renovar teste');
// expirar
accounts.marcarExpirada(add.conta.id);
const depois = accounts.listar();
const exp = depois.find(c => c.numero === TESTNUM);
assert.strictEqual(exp.expirada, true, 'marcarExpirada');
assert.strictEqual(accounts.listarAtivas().length, antes, 'listarAtivas exclui expiradas');
// remover (limpa)
const rm = accounts.remover(TESTNUM);
assert.ok(rm.ok, 'remover conta de teste');
assert.strictEqual(accounts.listar().length, antes, 'registo restaurado');
console.log('OK contas: adicionar/renovar/expirar/remover');

console.log('\nTODOS OS TESTES PASSARAM ✔');
