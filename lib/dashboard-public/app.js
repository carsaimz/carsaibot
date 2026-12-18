/* CarsaiBot — Painel Web (frontend) • página inicial • por CarsaiDev */

let token = localStorage.getItem('carsai_token') || '';
let charts = { msgs: null, cmds: null, tipos: null };

const $ = (id) => document.getElementById(id);

/* ===================== API ===================== */
async function api(path, opts = {}) {
    const res = await fetch(path, {
        ...opts,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    });
    if (res.status === 401) { showLogin(); throw new Error('unauthorized'); }
    return res.json();
}

/* ===================== LOGIN ===================== */
function showLogin() { $('loginOverlay').classList.remove('hidden'); }
function hideLogin() { $('loginOverlay').classList.add('hidden'); }

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'loginForm') return;
    e.preventDefault();
    $('loginErro').textContent = '';
    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ senha: $('senha').value }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.erro || 'erro');
        token = data.token;
        localStorage.setItem('carsai_token', token);
        hideLogin();
        refreshAll();
    } catch (err) {
        $('loginErro').textContent = err.message === 'unauthorized' ? 'Senha incorreta.' : 'Falha de rede, tente novamente.';
    }
});

/* ===================== HELPERS ===================== */
function fmtUptime(s) {
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600),
          m = Math.floor((s % 3600) / 60), seg = s % 60;
    return d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${seg}s` : `${seg}s`;
}

const STATUS_LABEL = {
    iniciando: 'A iniciar…', aguardando_qr: 'Aguardando QR', conectando: 'A conectar…',
    conectado: 'Conectado', reconectando: 'Reconectando…', encerrando: 'A encerrar…',
};
const STATUS_CLASS = {
    iniciando: 'text-bg-secondary', aguardando_qr: 'text-bg-warning', conectando: 'text-bg-warning',
    conectado: 'text-bg-success', reconectando: 'text-bg-warning', encerrando: 'text-bg-danger',
};

/* ===================== RENDER ===================== */
function renderStatus(status) {
    const badge = $('statusBadge');
    if (badge) {
        badge.textContent = STATUS_LABEL[status.status] || status.status;
        badge.className = 'badge rounded-pill d-inline-flex align-items-center ' + (STATUS_CLASS[status.status] || 'text-bg-secondary');
    }
    const dot = $('sideDot'), ss = $('sideStatus');
    if (dot) dot.className = 'bi bi-heart-pulse cb-status-dot ' + (status.status === 'conectado' ? 'text-success' : 'text-warning');
    if (ss) ss.textContent = STATUS_LABEL[status.status] || status.status;

    document.querySelectorAll('.ver').forEach(el => el.textContent = status.versao);
    const pu = $('painelUrl'); if (pu) pu.textContent = window.location.host || window.location.origin;

    const qrCard = $('qrCard');
    if (qrCard) {
        if (status.status === 'aguardando_qr' && status.bot?.qrDataUrl) {
            qrCard.classList.remove('hidden');
            $('qrImg').src = status.bot.qrDataUrl;
        } else {
            qrCard.classList.add('hidden');
        }
    }
}

function renderStats(snap) {
    $('stUptime').textContent = fmtUptime(snap.uptimeSec);
    $('stIn').textContent = (snap.totalIn || 0).toLocaleString('pt');
    $('stOut').textContent = (snap.messagesOut || 0).toLocaleString('pt');
    $('stErr').textContent = (snap.errors || 0).toLocaleString('pt');

    $('sysHeap').textContent = `${snap.memory?.heapUsedMB ?? '—'} MB`;
    $('sysRss').textContent = `${snap.memory?.rssMB ?? '—'} MB`;
    $('sysNode').textContent = snap.nodeVersion || '—';
    $('sysPlat').textContent = snap.platform || '—';
    $('sysCanais').textContent = (snap.groups && snap.groups.length !== undefined) ? snap.groups.length : '—';

    desenharGraficos(snap);
}

/* ===================== GRÁFICOS (Chart.js) ===================== */
function chartDefaults() {
    if (!window.Chart) return;
    Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
    Chart.defaults.font.size = 11.5;
    Chart.defaults.color = '#6b7280';
    Chart.defaults.plugins.legend.display = false;
    Chart.defaults.plugins.tooltip.backgroundColor = '#10151d';
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
}

function desenharGraficos(snap) {
    if (!window.Chart) return;
    chartDefaults();

    // Linha: mensagens por hora
    const serie = snap.hourSeries || [];
    const ctxM = $('chartMsgs');
    if (ctxM) {
        const labels = serie.map(p => p.hora);
        const vals = serie.map(p => p.count);
        if (charts.msgs) charts.msgs.destroy();
        charts.msgs = new Chart(ctxM, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Mensagens', data: vals, tension: .38,
                    borderColor: '#4f7df9', borderWidth: 2.5,
                    pointRadius: 0, pointHoverRadius: 5,
                    fill: true,
                    backgroundColor: (ctx) => {
                        const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, ctx.chart.height);
                        g.addColorStop(0, 'rgba(79,125,249,.25)');
                        g.addColorStop(1, 'rgba(79,125,249,0)');
                        return g;
                    },
                }],
            },
            options: { maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
        });
    }

    // Barra: comandos mais usados
    const top = snap.topCommands || [];
    const ctxC = $('chartCmds');
    if (ctxC) {
        if (charts.cmds) charts.cmds.destroy();
        charts.cmds = new Chart(ctxC, {
            type: 'bar',
            data: {
                labels: top.map(c => `!${c.nome}`),
                datasets: [{
                    data: top.map(c => c.count),
                    backgroundColor: top.map((_, i) => `rgba(79,125,249,${0.9 - i * 0.09})`),
                    borderRadius: 8, maxBarThickness: 34,
                }],
            },
            options: { maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
        });
    }

    // Donut: tipos de conversa
    const mi = snap.messagesIn || {};
    const ctxT = $('chartTipos');
    if (ctxT) {
        if (charts.tipos) charts.tipos.destroy();
        charts.tipos = new Chart(ctxT, {
            type: 'doughnut',
            data: {
                labels: ['Privado', 'Grupos', 'Canais'],
                datasets: [{
                    data: [mi.privado || 0, mi.grupo || 0, mi.canal || 0],
                    backgroundColor: ['#4f7df9', '#34c98e', '#f5a623'],
                    borderWidth: 0, hoverOffset: 6,
                }],
            },
            options: {
                maintainAspectRatio: false,
                cutout: '68%',
                plugins: { legend: { display: true, position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } },
            },
        });
    }
}

/* ===================== REFRESH ===================== */
async function refreshAll() {
    try {
        const st = await api('/api/status');
        renderStatus({ ...st.bot, versao: st.versao });
    } catch (_) { return; }

    try {
        const snap = await api('/api/stats');
        renderStats(snap);
    } catch (_) { /* silencioso */ }
}

window.cbRefresh = refreshAll;
refreshAll();
setInterval(refreshAll, 20000);
