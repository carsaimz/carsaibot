#!/bin/bash
# install.sh - Instalador de dependencias do CarsaiBot (cbot)
#
# IMPORTANTE: instale SEMPRE a partir do package.json (npm install).
# Nao instale pacotes avulsos com "npm install <pacote>": isso gera
# copias aninhadas e versoes dessincronizadas que causam o erro
# "ERR_MODULE_NOT_FOUND ... @cacheable/memory/dist/index.mjs".

cd "$(dirname "$0")" || exit 1

echo "Instalador de Dependencias - CarsaiBot"
echo "======================================="

if ! command -v node >/dev/null 2>&1; then
    echo "ERRO: Node.js nao encontrado. Instale Node 18 ou superior."
    exit 1
fi

echo "Versao do Node: $(node --version)"
echo "Versao do npm:  $(npm --version)"
echo ""
echo "Instalando dependencias do package.json..."
npm install --no-audit --no-fund || exit 1

echo ""
echo "Rodando diagnostico de dependencias..."
node scripts/verificar-deps.js

echo ""
echo "Se o diagnostico indicar problemas, rode:"
echo "  npm run setup   (reinstalacao limpa)"
echo ""
echo "Depois configure o numero do bot em configuration.js (campo botNumber)"
echo "ou use a variavel de ambiente BOT_NUMBER. Iniciar com: sh start.sh"
