/**
 * scripts/teste-dashboard-api.js — Verificação rápida do painel web.
 * Sobe o dashboard numa porta de teste, consulta as rotas principais e sai.
 *
 * Uso: node scripts/teste-dashboard-api.js
 */
const PORTA = 13245;

process.env.DASH_PORT = String(PORTA);
const config = require('../configuration');
config.dashboard.enabled = true;
config.dashboard.port = PORTA;
config.dashboard.password = 'teste123';

const { startDashboard } = require('../lib/dashboard');
startDashboard();

const rotas = ['/api/settings', '/api/ai', '/api/config', '/api/status', '/api/accounts', '/api/channels', '/api/logs', '/api/commands'];
const paginas = ['/', '/config', '/contas', '/comandos', '/canais', '/donos', '/logs', '/sobre'];

(async () => {
    // Espera o servidor abrir
    for (let i = 0; i < 20; i++) {
        try { await fetch(`http://127.0.0.1:${PORTA}/health`); break; } catch (_) { await new Promise(r => setTimeout(r, 250)); }
    }

    let falhas = 0;
    const login = await fetch(`http://127.0.0.1:${PORTA}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senha: 'teste123' }),
    });
    const { token } = await login.json();
    const H = { Authorization: `Bearer ${token}` };
    console.log(`login: ${login.status}${token ? ' (token ok)' : ' (SEM TOKEN)'}`);
    if (!token) falhas += 1;

    for (const rota of rotas) {
        try {
            const r = await fetch(`http://127.0.0.1:${PORTA}${rota}`, { headers: H });
            const t = await r.text();
            const ok = r.status === 200 && t.trim().startsWith('{');
            if (!ok) falhas += 1;
            console.log(`${ok ? 'OK ' : 'FAIL'} ${rota} -> ${r.status}`);
        } catch (e) {
            falhas += 1;
            console.log(`FAIL ${rota} -> ${e.message}`);
        }
    }
    for (const p of paginas) {
        try {
            const r = await fetch(`http://127.0.0.1:${PORTA}${p}`);
            const t = await r.text();
            const ok = r.status === 200 && t.includes('CarsaiBot') && t.includes('app.js?v=');
            if (!ok) falhas += 1;
            console.log(`${ok ? 'OK ' : 'FAIL'} página ${p} -> ${r.status} (${t.length}b, cache-busting ${t.includes('app.js?v=') ? 'sim' : 'NÃO'})`);
        } catch (e) {
            falhas += 1;
            console.log(`FAIL página ${p} -> ${e.message}`);
        }
    }
    console.log(falhas === 0 ? '\nTodas as rotas do painel OK.' : `\n${falhas} falha(s) no painel.`);
    process.exit(falhas === 0 ? 0 : 1);
})();
