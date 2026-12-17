/**
 * scripts/verificar-deps.js - Diagnostico de dependencias do CarsaiBot
 *
 * Verifica se todas as dependencias do package.json estao resolvidas e,
 * em especial, se o ecossistema @cacheable (usado pelo Baileys) esta
 * integro. Um @cacheable/memory quebrado (sem dist/index.mjs) causa o erro
 * "ERR_MODULE_NOT_FOUND ... @cacheable/memory/dist/index.mjs" na inicializacao.
 *
 * Uso: npm run verificar
 */
const fs = require('fs');
const path = require('path');

const pkg = require('../package.json');
const root = path.join(__dirname, '..');
let falhas = 0;

function ok(msg) {
    console.log(`  [OK]    ${msg}`);
}

function falha(msg) {
    falhas += 1;
    console.log(`  [FALHA] ${msg}`);
}

console.log(`\nCarsaiBot v${pkg.version} - Verificacao de dependencias\n`);

// 1. node_modules existe?
if (!fs.existsSync(path.join(root, 'node_modules'))) {
    falha('Pasta node_modules nao existe. Rode "npm install" (ou "npm run setup" para instalacao limpa).');
    process.exit(1);
}
ok('Pasta node_modules encontrada');

// 2. Todas as dependencias resolvem?
const deps = Object.keys(pkg.dependencies || {});
for (const dep of deps) {
    try {
        require.resolve(dep, { paths: [root] });
        ok(`require('${dep}')`);
    } catch (e) {
        falha(`require('${dep}') -> ${e.code || e.message}`);
    }
}

// 3. Integridade do ecossistema @cacheable (causa do crash historico)
const cacheablePkgPath = path.join(root, 'node_modules', '@cacheable', 'memory', 'dist');
if (fs.existsSync(cacheablePkgPath)) {
    const arquivos = fs.readdirSync(cacheablePkgPath);
    if (arquivos.includes('index.mjs')) {
        ok('@cacheable/memory/dist/index.mjs presente');
    } else {
        falha('@cacheable/memory/dist/index.mjs AUSENTE. Instalacao corrompida ou versao dessincronizada.');
        console.log('         -> Corrigir com: npm run setup');
    }
    if (arquivos.includes('index.cjs')) {
        ok('@cacheable/memory/dist/index.cjs presente');
    } else {
        falha('@cacheable/memory/dist/index.cjs AUSENTE. Instalacao corrompida ou versao dessincronizada.');
        console.log('         -> Corrigir com: npm run setup');
    }
} else {
    falha('@cacheable/memory nao encontrado em node_modules.');
    console.log('         -> Corrigir com: npm run setup');
}

// 4. Versoes coerentes do ecossistema cacheable (sem copias aninhadas)
function versao(pacote) {
    try {
        return require(path.join(root, 'node_modules', pacote, 'package.json')).version;
    } catch (_) {
        return 'ausente';
    }
}
const pinados = pkg.overrides || {};
for (const pacote of ['@cacheable/node-cache', 'cacheable', '@cacheable/memory']) {
    const v = versao(pacote);
    const esperado = pinados[pacote];
    if (esperado && v === esperado) {
        ok(`${pacote}@${v} (versao fixada pelo package.json)`);
    } else if (esperado && v !== 'ausente') {
        falha(`${pacote}@${v} difere da versao fixada (${esperado}). Rode "npm run setup".`);
    } else if (v === 'ausente') {
        console.log(`  [AVISO] ${pacote} ausente (instalado como dependencia aninhada?)`);
    } else {
        ok(`${pacote}@${v}`);
    }
}

// 5. O Baileys carrega?
try {
    require(path.join(root, 'node_modules', '@whiskeysockets', 'baileys'));
    ok("require('@whiskeysockets/baileys') carregou sem erros");
} catch (e) {
    falha(`Baileys falhou ao carregar: ${e.message}`);
}

console.log('');
if (falhas > 0) {
    console.log(`Resultado: ${falhas} problema(s) encontrado(s).`);
    console.log('Solucao recomendada: npm run setup (reinstalacao limpa)\n');
    process.exit(1);
} else {
    console.log('Resultado: todas as dependencias OK. Bot pronto para iniciar com "npm start".\n');
}
