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
    const texto = STATUS_LABEL[status.status] || status.status;
    const classe = STATUS_CLASS[status.status] || 'text-bg-secondary';

    const badge = $('statusBadge');
    if (badge) { badge.textContent = texto; badge.className = 'badge rounded-pill d-none d-sm-inline-flex align-items-center gap-1 ' + classe; }
    const badgeSm = $('statusBadgeSm');
    if (badgeSm) { badgeSm.textContent = texto; badgeSm.className = 'badge rounded-pill d-sm-none align-items-center gap-1 ' + classe; }

    const dot = $('sideDot'), ss = $('sideStatus'), ocDot = $('ocDot'), ocStatus = $('ocStatus');
    const cor = status.status === 'conectado' ? 'text-success' : 'text-warning';
    if (dot) dot.className = 'bi bi-heart-pulse cb-status-dot ' + cor;
    if (ss) ss.textContent = texto;
    if (ocDot) ocDot.className = 'bi bi-heart-pulse cb-status-dot ' + cor;
    if (ocStatus) ocStatus.textContent = texto;

    document.querySelectorAll('.ver').forEach(el => el.textContent = status.versao);
    const pu = $('painelUrl'); if (pu) pu.textContent = window.location.host || window.location.origin;

    // Cartão de pareamento: aparece só quando há QR disponível
    const qrCard = $('qrCard');
    if (qrCard) {
        if (status.status === 'aguardando_qr' && status.bot?.qrDataUrl) {
            qrCard.classList.remove('hidden');
            $('qrImg').src = status.bot.qrDataUrl;
        } else if (status.status === 'conectado') {
            qrCard.classList.add('hidden');
        }
    }

    // Atalho para a página Conectar quando o bot está sem sessão
    const conectarCard = $('conectarCard');
    if (conectarCard) {
        const semSessao = ['aguardando_qr', 'reconectando'].includes(status.status);
        conectarCard.classList.toggle('d-none', !semSessao);
    }
}

function renderStats(snap) {
    $('stUptime').textContent = fmtUptime(snap.uptimeSec ?? 0);
    $('stIn').textContent = (snap.totalIn || 0).toLocaleString('pt');
    $('stOut').textContent = (snap.messagesOut || 0).toLocaleString('pt');
    $('stErr').textContent = (snap.errors || 0).toLocaleString('pt');

    $('sysHeap').textContent = `${snap.memory?.heapUsedMB ?? '—'} MB`;
    $('sysRss').textContent = `${snap.memory?.rssMB ?? '—'} MB`;
    $('sysNode').textContent = snap.nodeVersion || '—';
    $('sysPlat').textContent = snap.platform || '—';
    $('sysGrupos').textContent = Array.isArray(snap.groups) ? String(snap.groups.length) : '0';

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

/** Mostra/esconde o estado vazio sobre cada canvas. */
function estadoVazio(id, vazio) {
    const box = $(id);
    if (!box) return;
    let aviso = box.querySelector('.cb-chart-empty');
    if (vazio && !aviso) {
        aviso = document.createElement('div');
        aviso.className = 'cb-chart-empty';
        aviso.innerHTML = '<i class="bi bi-inboxes"></i><span>Sem dados por agora —<br>assim que o bot receber mensagens os gráficos aparecem aqui.</span>';
        box.appendChild(aviso);
    } else if (!vazio && aviso) {
        aviso.remove();
    }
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
        estadoVazio('chartMsgsBox', vals.every(v => !v));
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
        estadoVazio('chartCmdsBox', top.length === 0);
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
    const dados = [mi.privado || 0, mi.grupo || 0, mi.canal || 0];
    const ctxT = $('chartTipos');
    if (ctxT) {
        estadoVazio('chartTiposBox', dados.every(v => !v));
        if (charts.tipos) charts.tipos.destroy();
        charts.tipos = new Chart(ctxT, {
            type: 'doughnut',
            data: {
                labels: ['Privado', 'Grupos', 'Canais'],
                datasets: [{
                    data: dados,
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
    let statusOk = false;
    try {
        const st = await api('/api/status');
        renderStatus({ ...st.bot, versao: st.versao });
        statusOk = true;
    } catch (_) { return; }

    try {
        const snap = await api('/api/stats');
        renderStats(snap);
    } catch (_) { /* silencioso */ }

    try {
        const cfg = await api('/api/config');
        const sc = $('sysCanais');
        if (sc) sc.textContent = String(cfg.canaisRegistados ?? 0);
    } catch (_) { /* silencioso */ }
}

window.cbRefresh = refreshAll;
refreshAll();
setInterval(refreshAll, 20000);
