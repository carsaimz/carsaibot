// Verifica conflitos de nome/alias entre comandos (CarsaiBot)
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'commands');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
const mapa = new Map();
const conflitos = [];
let nomes = 0;

for (const f of files) {
    try {
        delete require.cache[require.resolve(path.join(dir, f))];
        const c = require(path.join(dir, f));
        if (!c.nome) continue;
        nomes++;
        [c.nome.toLowerCase(), ...(c.aliases || []).map(a => String(a).toLowerCase())].forEach(k => {
            if (mapa.has(k) && mapa.get(k) !== c.nome) conflitos.push(k + ' (' + mapa.get(k) + ' vs ' + c.nome + ')');
            else mapa.set(k, c.nome);
        });
    } catch (e) {
        console.log('ERRO', f, e.message);
    }
}
console.log('Comandos:', nomes, '| Chaves:', mapa.size, '| Conflitos:', conflitos.length ? conflitos : 'nenhum');
