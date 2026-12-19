// Normaliza categorias de comandos antigos (CarsaiBot)
const fs = require('fs');
const path = require('path');

const MAPA = {
    'interacao': 'diversao',   // abracar, beijar
    'midia': 'multimidia',     // audio, toimg
    'conversao': 'utilidades', // base64, topdf
    'geral': 'utilidades',     // estado
    'Download': 'download',    // fb, gdrive, ytmp4
    'musica': 'download',      // letra, spotify
    'figurinhas': 'multimidia',// roubar, semoji
    'voz': 'multimidia',       // transcrever, tts
};

const dir = path.join(__dirname, '..', 'commands');
const alterados = [];
for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.js')) continue;
    const caminho = path.join(dir, f);
    const conteudo = fs.readFileSync(caminho, 'utf8');
    const m = conteudo.match(/categoria:\s*["']([^"']+)["']/);
    if (m && MAPA[m[1]] && MAPA[m[1]] !== m[1]) {
        const novo = conteudo.replace(/categoria:\s*["']([^"']+)["']/, `categoria: "${MAPA[m[1]]}"`);
        fs.writeFileSync(caminho, novo);
        alterados.push(`${f}: ${m[1]} -> ${MAPA[m[1]]}`);
    }
}
console.log('Alterados:', alterados.length);
alterados.forEach(a => console.log(' ', a));
