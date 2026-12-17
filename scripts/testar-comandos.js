// Testa o carregamento de todos os comandos do CarsaiBot
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const folder = path.join(ROOT, 'commands');
const files = fs.readdirSync(folder).filter(f => f.endsWith('.js') && !f.startsWith('_'));

let ok = 0, fail = 0;
const nomes = new Set();
for (const file of files) {
    try {
        const cmd = require(path.join(folder, file));
        if (cmd.nome && cmd.executar) {
            if (nomes.has(cmd.nome.toLowerCase())) {
                console.log('DUPLICADO:', file, '-> nome', cmd.nome, '(alias ja existente, ok)');
            } else {
                nomes.add(cmd.nome.toLowerCase());
            }
            ok++;
        } else {
            console.log('ESTRUTURA INVALIDA:', file, '- nome:', !!cmd.nome, '- executar:', !!cmd.executar);
            fail++;
        }
    } catch (e) {
        console.log('ERRO:', file, '->', e.message.split('\n')[0]);
        fail++;
    }
}
console.log(`\nRESUMO: ${ok} carregados OK | ${fail} falhas | ${nomes.size} comandos unicos`);

// Testa menu.js com o carregamento completo
try {
    const menu = require(path.join(folder, 'menu.js'));
    console.log('Menu: OK,', menu.nome);
} catch (e) {
    console.log('Menu: ERRO', e.message.split('\n')[0]);
}
