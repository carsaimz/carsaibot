#!/bin/bash
# start.sh - Inicializador do CarsaiBot (cbot)
# Uso: sh start.sh   |   npm start

cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
    echo "ERRO: Node.js nao encontrado. Instale Node 18 ou superior."
    exit 1
fi

if [ ! -d node_modules ]; then
    echo "Dependencias ausentes. Executando instalacao..."
    npm install --no-audit --no-fund || exit 1
fi

# Diagnostico rapido: bloqueia o boot se alguma dependencia estiver quebrada
node scripts/verificar-deps.js || {
    echo "Diagnostico falhou. Rode 'npm run setup' para reinstalar as dependencias de forma limpa."
    exit 1
}

echo "============================="
echo "INICIALIZANDO O BOT"
echo "============================="
# Porta do painel web: PORT -> SERVER_PORT -> 13221 (padrao Wispbyte/freesrv).
# O painel escuta em 0.0.0.0 (todas as interfaces), exigido pela plataforma.
PORTA_PAINEL="${PORT:-${SERVER_PORT:-${DASH_PORT:-8080}}}"
echo "Painel web: 0.0.0.0:${PORTA_PAINEL} (Termux: localhost:$PORTA_PAINEL • freesrv: $DASHBOARD_URL)"
exec node index.js
