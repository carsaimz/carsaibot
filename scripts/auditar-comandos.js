// Auditoria: quais comandos carregam, quais falham, contagem de aliases
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'commands');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js') && !f.startsWith('_'));

const ok = [];
const invalid = [];
const erro = [];
const todosNomes = new Set();
const aliasesTotal = new Set();

for (const file of files) {
    try {
        const cmd = require(path.join(dir, file));
        if (cmd && cmd.nome && cmd.executar) {
            ok.push({ file, nome: cmd.nome, categoria: cmd.categoria || '(sem categoria)', desc: !!cmd.descricao });
            todosNomes.add(cmd.nome.toLowerCase());
            if (Array.isArray(cmd.aliases)) cmd.aliases.forEach(a => aliasesTotal.add(String(a).toLowerCase()));
        } else {
            invalid.push({ file, nome: cmd && cmd.nome, temExec: !!(cmd && cmd.executar), temDesc: !!(cmd && cmd.descricao) });
        }
    } catch (e) {
        erro.push({ file, msg: e.message });
    }
}

console.log(`Arquivos: ${files.length}`);
console.log(`Carregados OK: ${ok.length}`);
console.log(`Invalidos (sem nome/executar): ${invalid.length}`);
console.log(`Erros de require: ${erro.length}`);
console.log(`Aliases unicos: ${aliasesTotal.size}`);
console.log(`Map total (nomes+aliases): ${todosNomes.size + aliasesTotal.size}`);

if (invalid.length) {
    console.log('\n--- INVALIDOS ---');
    invalid.forEach(i => console.log(`  ${i.file} nome=${JSON.stringify(i.nome)} exec=${i.temExec} desc=${i.temDesc}`));
}
if (erro.length) {
    console.log('\n--- ERROS ---');
    erro.forEach(e => console.log(`  ${e.file}: ${e.msg}`));
}

// Sem categoria
const semCat = ok.filter(c => c.categoria === '(sem categoria)');
if (semCat.length) {
    console.log('\n--- SEM CATEGORIA ---');
    semCat.forEach(c => console.log(`  ${c.file}`));
}

// Por categoria
const cats = {};
ok.forEach(c => { cats[c.categoria] = (cats[c.categoria] || 0) + 1; });
console.log('\n--- POR CATEGORIA ---');
Object.entries(cats).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
