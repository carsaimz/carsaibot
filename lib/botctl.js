/**
 * lib/botctl.js - Controle operacional do bot para o painel web (cbot)
 *
 * Registro de handlers operacionais (reiniciar, limpar sessão) definidos
 * pelo index.js. O painel (lib/dashboard.js) chama estes handlers sem
 * criar dependência circular com o index.js.
 *
 * Funciona em qualquer ambiente: na hospedagem a plataforma reinicia o
 * processo; no Termux/PC o bot reinicia dentro do próprio processo.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */

const handlers = {
    restart: null,
    wipeSession: null,
};

function register(nome, fn) {
    if (typeof fn === 'function' && nome in handlers) handlers[nome] = fn;
}

/** Reinicia a conexão do bot dentro do mesmo processo. */
function restart() {
    if (handlers.restart) return handlers.restart();
    // Fallback universal: encerra o processo (plataformas com auto-restart)
    setTimeout(() => process.exit(0), 300);
    return true;
}

/** Limpa a sessão (pareamento) e reinicia — conecta um número novo. */
function wipeSession() {
    if (handlers.wipeSession) return handlers.wipeSession();
    return { ok: false, motivo: 'handler de sessão não registado' };
}

module.exports = { register, restart, wipeSession };

/* CarsaiBot - cbot - carsai - CarsaiDev */
