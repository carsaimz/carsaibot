/**
 * scripts/verificar-aliases.js — deteta conflitos de nomes/aliases entre comandos.
 * O loader do index.js regista com Map.set (última escrita ganha), por isso
 * qualquer conflito aqui = alias silenciosamente roubado no bot real.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'commands');
const seen = new Map(); // nome -> ficheiro
const dups = [];
let total = 0;

for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js') && !f.startsWith('_')).sort()) {
    const full = path.join(dir, f);
    try {
        delete require.cache[require.resolve(full)];
        const c = require(full);
        if (!c?.nome) continue;
        total++;
        const nomes = [c.nome, ...(Array.isArray(c.aliases) ? c.aliases : [])];
        for (const n of nomes) {
            const k = String(n).toLowerCase();
            if (seen.has(k)) dups.push(`  "${k}": ${seen.get(k)} rouba de ${f}`);
            else seen.set(k, f);
        }
    } catch (e) {
        console.log(`ERR ${f}: ${e.message}`);
    }
}

console.log(`Comandos: ${total} | Nomes+aliases únicos: ${seen.size}`);
console.log(dups.length ? `CONFLITOS (${dups.length}):\n${dups.join('\n')}` : 'Sem conflitos de aliases.');
console.log(`!about -> ${seen.get('about')} | !sobre -> ${seen.get('sobre')} | !info -> ${seen.get('info')} | !menu -> ${seen.get('menu')}`);
process.exit(dups.length ? 1 : 0);
