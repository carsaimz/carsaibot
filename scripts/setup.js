/**
 * scripts/setup.js - Instalacao limpa do CarsaiBot
 *
 * Resolve o erro "ERR_MODULE_NOT_FOUND ... @cacheable/memory/dist/index.mjs"
 * causado por node_modules dessincronizado (normalmente apos "npm audit fix
 * --force" ou instalacoes interrompidas). Remove node_modules e o lockfile,
 * reinstala tudo do zero com as versoes fixadas em "overrides" e roda o
 * diagnostico "verificar-deps" ao final.
 *
 * Uso: npm run setup
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

function remover(alvo) {
    const caminho = path.join(root, alvo);
    if (fs.existsSync(caminho)) {
        console.log(`Removendo ${alvo}...`);
        try {
            fs.rmSync(caminho, { recursive: true, force: true });
        } catch (err) {
            console.error(`Nao foi possivel remover ${alvo}: ${err.message}`);
            console.error('Feche o bot e rode "npm run setup" novamente.');
            process.exit(1);
        }
    }
}

console.log('\nCarsaiBot - Instalacao limpa de dependencias\n');

remover('node_modules');
remover('package-lock.json');

console.log('Instalando dependencias (isso pode levar alguns minutos)...\n');
const resultado = spawnSync('npm', ['install', '--no-audit', '--no-fund'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
});

if (resultado.status !== 0) {
    console.error('\nFalha no "npm install". Verifique sua conexao e permissoes de escrita.');
    process.exit(resultado.status || 1);
}

console.log('\nRodando diagnostico final...\n');
const diagnostico = spawnSync(process.execPath, [path.join(__dirname, 'verificar-deps.js')], {
    stdio: 'inherit',
});

if (diagnostico.status !== 0) {
    console.error('\nO diagnostico encontrou problemas. Nao inicie o bot antes de corrigi-los.');
    process.exit(diagnostico.status || 1);
}
