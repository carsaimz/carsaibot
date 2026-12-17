/* CarsaiBot — Painel Web (frontend) • por CarsaiDev • carsaidev.vercel.app */

let token = localStorage.getItem('carsai_token') || '';
let charts = { msgs: null, cmds: null, tipos: null };
let ultimaStats = null;
let listaComandos = [];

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

async function doLogin() {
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
    } catch (e) {
        $('loginErro').textContent = e.message === 'unauthorized' ? 'Senha incorreta.' : 'Falha de rede, tente novamente.';
    }
}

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
    iniciando: 'idle', aguardando_qr: 'warn', conectando: 'warn',
    conectado: 'ok', reconectando: 'warn', encerrando: 'err',
};

function hora(t) {
    const d = new Date(t);
    return d.toLocaleTimeString('pt', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/* ===================== RENDER ===================== */
function renderStatus(status) {
    const badge = $('statusBadge');
    badge.textContent = STATUS_LABEL[status.status] || status.status;
    badge.className = 'badge ' + (STATUS_CLASS[status.status] || 'idle');

    document.querySelectorAll('.ver').forEach(el => el.textContent = status.versao);
    if (status.painel?.url) $('painelUrl').textContent = status.painel.url.replace(/^https?:\/\//, '');

    const qrCard = $('qrCard');
    if (status.status === 'aguardando_qr' && status.bot.qrDataUrl) {
        qrCard.classList.remove('hidden');
        $('qrImg').src = status.bot.qrDataUrl;
    } else {
        qrCard.classList.add('hidden');
    }
}

function renderStats(d) {
    ultimaStats = d;

    const totalCmds = Object.values(d.commands || {}).reduce((a, b) => a + b, 0);
    const cards = [
        { num: d.totalIn, lbl: 'Mensagens recebidas' },
        { num: d.messagesOut, lbl: 'Mensagens enviadas' },
        { num: totalCmds, lbl: 'Comandos executados' },
        { num: d.messagesIn.grupo, lbl: 'Grupos' },
        { num: d.messagesIn.canal, lbl: 'Canais' },
        { num: d.errors, lbl: 'Erros' },
        { num: fmtUptime(d.uptimeSec), lbl: 'Uptime do bot' },
        { num: d.memory.heapUsedMB + 'MB', lbl: 'Memória em uso' },
    ];
    $('statCards').innerHTML = cards.map(c =>
        `<div class="stat"><div class="num">${c.num}</div><div class="lbl">${c.lbl}</div></div>`
    ).join('');

    // Sistema
    $('sysInfo').innerHTML = [
        ['Estado WhatsApp', STATUS_LABEL[d.botStatus?.status] || '-'],
        ['Conta', d.botStatus?.user ? d.botStatus.user.id.split(':')[0] : '-'],
        ['Node.js', d.nodeVersion],
        ['Plataforma', d.platform],
        ['Memória RSS', d.memory.rssMB + 'MB'],
        ['Ligado desde', new Date(d.bootTime).toLocaleString('pt')],
    ].map(([k, v]) => `<li><span class="k">${k}</span><span class="v">${v}</span></li>`).join('');

    // Gráfico: mensagens por hora
    const labels = d.hourSeries.map(x => x.hora);
    const valores = d.hourSeries.map(x => x.count);
    if (charts.msgs) {
        charts.msgs.data.labels = labels;
        charts.msgs.data.datasets[0].data = valores;
        charts.msgs.update();
    } else {
        charts.msgs = new Chart($('chartMsgs'), {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Mensagens', data: valores,
                    borderColor: '#00d9ff', backgroundColor: 'rgba(0,217,255,0.15)',
                    fill: true, tension: 0.35, pointRadius: 2,
                }],
            },
            options: chartOpts(),
        });
    }

    // Gráfico: comandos mais usados
    const cmdLabels = d.topCommands.map(c => '!' + c.nome);
    const cmdVals = d.topCommands.map(c => c.count);
    if (charts.cmds) {
        charts.cmds.data.labels = cmdLabels;
        charts.cmds.data.datasets[0].data = cmdVals;
        charts.cmds.update();
    } else {
        charts.cmds = new Chart($('chartCmds'), {
            type: 'bar',
            data: {
                labels: cmdLabels,
                datasets: [{ label: 'Usos', data: cmdVals, backgroundColor: '#98fb98', borderRadius: 6 }],
            },
            options: chartOpts(),
        });
    }

    // Gráfico: tipos de conversa
    const tipos = d.messagesIn;
    if (charts.tipos) {
        charts.tipos.data.datasets[0].data = [tipos.privado, tipos.grupo, tipos.canal];
        charts.tipos.update();
    } else {
        charts.tipos = new Chart($('chartTipos'), {
            type: 'doughnut',
            data: {
                labels: ['Privado', 'Grupos', 'Canais'],
                datasets: [{
                    data: [tipos.privado, tipos.grupo, tipos.canal],
                    backgroundColor: ['#00d9ff', '#98fb98', '#ffc857'],
                    borderWidth: 0,
                }],
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#dbe6f0' } } } },
        });
    }

    // Tabela de grupos
    const tbGrupos = $('tblGrupos').querySelector('tbody');
    tbGrupos.innerHTML = (d.groups || []).map(g => `
        <tr>
            <td class="wrap">${(g.nome || g.jid).replace(/</g, '&lt;')}</td>
            <td class="${g.botAdmin ? 'sim' : 'nao'}">${g.botAdmin ? '✅ Sim' : '— Não'}</td>
            <td>${g.membros ?? '-'}</td>
        </tr>`).join('') || '<tr><td colspan="3" class="nao">Nenhum grupo em cache ainda.</td></tr>';
}

function chartOpts() {
    return {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { ticks: { color: '#7d8ca0' }, grid: { color: 'rgba(35,45,61,0.6)' } },
            y: { ticks: { color: '#7d8ca0' }, grid: { color: 'rgba(35,45,61,0.6)' }, beginAtZero: true },
        },
    };
}

function renderLogs(logs) {
    $('logs').innerHTML = logs.map(l => {
        const cls = 'log-' + (l.level || 'info');
        return `<div class="${cls}"><span class="log-time">[${hora(l.t)}]</span> ${l.text.replace(/</g, '&lt;')}</div>`;
    }).join('');
    $('logs').scrollTop = $('logs').scrollHeight;
}

function renderCommands(commands) {
    listaComandos = commands || [];
    aplicarFiltro();
}

function aplicarFiltro() {
    const filtro = ($('filtroCmd').value || '').toLowerCase();
    const usos = (ultimaStats && ultimaStats.commands) || {};
    const linhas = listaComandos
        .filter(c => !filtro || c.nome.includes(filtro) || (c.descricao || '').toLowerCase().includes(filtro) || (c.categoria || '').includes(filtro))
        .map(c => `
        <tr>
            <td><b>!${c.nome}</b>${(c.aliases || []).length ? `<br><span class="nao">aliases: ${c.aliases.map(a => '!' + a).join(' ')}</span>` : ''}</td>
            <td class="wrap">${(c.descricao || '').replace(/</g, '&lt;')}</td>
            <td>${c.categoria || '-'}</td>
            <td>${usos[c.nome] || 0}</td>
        </tr>`);
    $('tblCmds').querySelector('tbody').innerHTML = linhas.join('') || '<tr><td colspan="4" class="nao">Nenhum comando encontrado.</td></tr>';
}

/* ===================== REFRESH ===================== */
async function refreshAll() {
    if (!token) return;
    try {
        const [status, statsData] = await Promise.all([api('/api/status'), api('/api/stats')]);
        renderStatus(status);
        renderStats(statsData);
    } catch (_) { /* login ou rede */ }
    try {
        const l = await api('/api/logs');
        renderLogs(l.logs);
    } catch (_) {}
    try {
        const c = await api('/api/commands');
        renderCommands(c.commands);
    } catch (_) {}
}

/* ===================== BOOT ===================== */
$('btnLogin').addEventListener('click', doLogin);
$('senha').addEventListener('keydown', (e) => { if (e.key === 'Enter') doLogin(); });
$('filtroCmd').addEventListener('input', aplicarFiltro);

$('btnSair').addEventListener('click', async () => {
    try { await api('/api/logout', { method: 'POST' }); } catch (_) {}
    token = '';
    localStorage.removeItem('carsai_token');
    showLogin();
});

$('btnRestart').addEventListener('click', async () => {
    if (!confirm('Reiniciar o bot agora? (a plataforma reinicia o processo automaticamente)')) return;
    try { await api('/api/restart', { method: 'POST' }); } catch (_) {}
});

(async function boot() {
    if (token) {
        try {
            await api('/api/status');
            hideLogin();
            refreshAll();
            return;
        } catch (_) { /* token inválido: mostra login */ }
    }
    showLogin();
})();

setInterval(refreshAll, 8000);
