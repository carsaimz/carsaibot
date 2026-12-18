/* ═══════════════════════════════════════════════════════════════════════
   CarsaiBot — Painel Web • app.js refeito do zero (v0.1.0) • CarsaiDev
   Um único script para todas as páginas. Só preenche DADOS nos locais
   criados pelo servidor — nunca recria estrutura, nunca duplica conteúdo.
   ═══════════════════════════════════════════════════════════════════════ */

'use strict';

const token = () => localStorage.getItem('carsai_token') || '';
const $ = (sel) => document.querySelector(sel);
const page = document.body.dataset.page || 'home';

/* ===================== HELPERS ===================== */
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
}

function fmtUptime(s) {
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600),
          m = Math.floor((s % 3600) / 60);
    return d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${Math.floor(s % 60)}s` : `${Math.floor(s)}s`;
}

const STATUS_LABEL = {
    iniciando: 'A iniciar…', aguardando_qr: 'Aguardando QR', conectando: 'A conectar…',
    conectado: 'Conectado', reconectando: 'Reconectando…', encerrando: 'A encerrar…',
};

async function api(path, opts = {}) {
    const res = await fetch(path, {
        ...opts,
        headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token(),
            ...(opts.headers || {}),
        },
    });
    if (res.status === 401) { showLogin('A sessão terminou. Entre novamente.'); throw new Error('unauthorized'); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.erro || 'Não foi possível concluir o pedido.');
    return data;
}

/* ===================== LOGIN ===================== */
function showLogin(msg = '') {
    const o = $('#cbLogin');
    if (o) {
        o.hidden = false;
        $('#cbLoginErro').textContent = msg;
    }
}
function hideLogin() { const o = $('#cbLogin'); if (o) o.hidden = true; }

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'cbLoginForm') return;
    e.preventDefault();
    $('#cbLoginErro').textContent = '';
    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ senha: $('#cbSenha').value }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.erro || 'erro');
        localStorage.setItem('carsai_token', data.token);
        location.reload();
    } catch (err) {
        $('#cbLoginErro').textContent = err.message === 'unauthorized' ? 'Senha incorreta.' : 'Falha de rede, tente novamente.';
    }
});

$('#cbLogout')?.addEventListener('click', async () => {
    try { await fetch('/api/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + token() } }); } catch (_) {}
    localStorage.removeItem('carsai_token');
    location.reload();
});

/* ===================== SIDEBAR (mobile) ===================== */
$('#cbBurger')?.addEventListener('click', () => document.body.classList.add('cb-menu-open'));
$('#cbClose')?.addEventListener('click', () => document.body.classList.remove('cb-menu-open'));
$('#cbOverlay')?.addEventListener('click', () => document.body.classList.remove('cb-menu-open'));
document.querySelectorAll('.cb-nav-link').forEach(a =>
    a.addEventListener('click', () => document.body.classList.remove('cb-menu-open')));

/* ===================== ESTADO GLOBAL (badge + dot) ===================== */
function renderEstado(bot) {
    const badge = $('#cbStatusBadge');
    if (badge) {
        badge.textContent = STATUS_LABEL[bot.status] || bot.status;
        badge.dataset.state = bot.status;
    }
    const dot = $('#cbDot');
    const ss = $('#cbSideStatus');
    const ok = bot.status === 'conectado';
    if (dot) dot.className = 'cb-dot ' + (ok ? 'ok' : 'warn');
    if (ss) ss.textContent = STATUS_LABEL[bot.status] || bot.status;
    const aviso = $('#homeAviso');
    if (aviso) aviso.hidden = ['conectado'].includes(bot.status);
    return bot;
}

async function atualizarEstado() {
    try {
        const st = await api('/api/status');
        renderEstado(st.bot);
        return true;
    } catch (e) {
        if (e.message !== 'unauthorized') console.warn(e);
        return false;
    }
}

/* ===================== HOME (gráficos + stats) ===================== */
const charts = { msgs: null, cmds: null, tipos: null };

function chartDefaults() {
    if (!window.Chart) return;
    Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
    Chart.defaults.font.size = 11.5;
    Chart.defaults.color = '#7b8496';
    Chart.defaults.plugins.legend.display = false;
    Chart.defaults.plugins.tooltip.backgroundColor = '#10151d';
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
}

function estadoVazio(id, vazio) {
    const box = $(id);
    if (!box) return;
    let aviso = box.querySelector('.cb-chart-empty');
    if (vazio && !aviso) {
        aviso = document.createElement('div');
        aviso.className = 'cb-chart-empty';
        aviso.innerHTML = '<i class="bi bi-inboxes"></i><span>Sem dados por agora —<br>assim que o bot receber mensagens o gráfico aparece aqui.</span>';
        box.appendChild(aviso);
    } else if (!vazio && aviso) {
        aviso.remove();
    }
}

function desenharGraficos(snap) {
    if (!window.Chart) return;
    chartDefaults();

    const serie = snap.hourSeries || [];
    const cM = $('#chartMsgs');
    if (cM) {
        estadoVazio('#chartMsgsBox', serie.every(p => !p.count));
        charts.msgs?.destroy();
        charts.msgs = new Chart(cM, {
            type: 'line',
            data: {
                labels: serie.map(p => p.hora),
                datasets: [{
                    label: 'Mensagens', data: serie.map(p => p.count), tension: .38,
                    borderColor: '#4f7df9', borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 5,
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

    const top = snap.topCommands || [];
    const cC = $('#chartCmds');
    if (cC) {
        estadoVazio('#chartCmdsBox', top.length === 0);
        charts.cmds?.destroy();
        charts.cmds = new Chart(cC, {
            type: 'bar',
            data: {
                labels: top.map(c => '!' + c.nome),
                datasets: [{
                    data: top.map(c => c.count),
                    backgroundColor: top.map((_, i) => `rgba(79,125,249,${0.9 - i * 0.09})`),
                    borderRadius: 8, maxBarThickness: 34,
                }],
            },
            options: { maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
        });
    }

    const mi = snap.messagesIn || {};
    const dados = [mi.privado || 0, mi.grupo || 0, mi.canal || 0];
    const cT = $('#chartTipos');
    if (cT) {
        estadoVazio('#chartTiposBox', dados.every(v => !v));
        charts.tipos?.destroy();
        charts.tipos = new Chart(cT, {
            type: 'doughnut',
            data: {
                labels: ['Privado', 'Grupos', 'Canais'],
                datasets: [{ data: dados, backgroundColor: ['#4f7df9', '#34c98e', '#f5a623'], borderWidth: 0, hoverOffset: 6 }],
            },
            options: {
                maintainAspectRatio: false, cutout: '68%',
                plugins: { legend: { display: true, position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } },
            },
        });
    }
}

async function initHome() {
    try {
        const snap = await api('/api/stats');
        $('#stUptime').textContent = fmtUptime(snap.uptimeSec ?? 0);
        $('#stIn').textContent = (snap.totalIn || 0).toLocaleString('pt');
        $('#stOut').textContent = (snap.messagesOut || 0).toLocaleString('pt');
        $('#stErr').textContent = (snap.errors || 0).toLocaleString('pt');
        $('#sysHeap').textContent = `${snap.memory?.heapUsedMB ?? '—'} MB`;
        $('#sysRss').textContent = `${snap.memory?.rssMB ?? '—'} MB`;
        $('#sysNode').textContent = snap.nodeVersion || '—';
        $('#sysPlat').textContent = snap.platform || '—';
        $('#sysGrupos').textContent = Array.isArray(snap.groups) ? String(snap.groups.length) : '0';
        desenharGraficos(snap);
    } catch (_) { /* silencioso */ }
    try {
        const cfg = await api('/api/config');
        $('#sysCanais').textContent = String(cfg.canaisRegistados ?? 0);
        $('#sysPainel').textContent = window.location.host || window.location.origin;
    } catch (_) { /* silencioso */ }
}

/* ===================== COMANDOS ===================== */
async function initComandos() {
    const { commands } = await api('/api/commands');
    const lista = Array.isArray(commands) ? commands : [];
    $('#cmdContagem').textContent = lista.length;

    const cats = [...new Set(lista.map(c => c.categoria || 'geral'))].sort();
    const sel = $('#filtroCategoria');
    sel.innerHTML = '<option value="">Todas as categorias</option>' +
        cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');

    function render() {
        const termo = ($('#buscaComandos').value || '').toLowerCase();
        const cat = sel.value;
        const vis = lista.filter(c =>
            (!cat || (c.categoria || 'geral') === cat) &&
            (!termo || `${c.nome} ${c.descricao || ''} ${(c.aliases || []).join(' ')}`.toLowerCase().includes(termo)));
        const tbody = $('#tabelaComandos tbody');
        tbody.innerHTML = vis.length ? vis.map(c => `
            <tr>
                <td class="cb-cmd">!${esc(c.nome)}</td>
                <td><span class="cb-cat">${esc(c.categoria || 'geral')}</span></td>
                <td class="cb-alias">${esc((c.aliases || []).join(', ') || '—')}</td>
                <td>${esc(c.descricao || '')}</td>
            </tr>`).join('')
            : '<tr><td colspan="4" class="cb-empty">Nenhum comando encontrado</td></tr>';
    }

    $('#buscaComandos').addEventListener('input', render);
    sel.addEventListener('change', render);
    render();
}

/* ===================== CANAIS ===================== */
async function initCanais() {
    const { channels } = await api('/api/channels');
    const lista = Array.isArray(channels) ? channels : [];
    $('#canaisContagem').textContent = lista.length;
    const tbody = $('#tabelaCanais tbody');
    tbody.innerHTML = lista.length ? lista.map(jid => `
        <tr>
            <td class="cb-mono">${esc(jid)}</td>
            <td class="cb-num"><button class="cb-btn cb-btn-outline cb-btn-sm" data-del-canal="${esc(jid)}" title="Remover"><i class="bi bi-trash3"></i></button></td>
        </tr>`).join('')
        : '<tr><td colspan="2" class="cb-empty">Nenhum canal registado — o bot não lê nenhum canal</td></tr>';

    tbody.querySelectorAll('[data-del-canal]').forEach(btn =>
        btn.addEventListener('click', async () => {
            if (!confirm(`Remover o canal ${btn.dataset.delCanal}?`)) return;
            try {
                await api('/api/channels', { method: 'DELETE', body: JSON.stringify({ jid: btn.dataset.delCanal }) });
                initCanais();
            } catch (e) { alert(e.message); }
        }));
}

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'cbFormCanal') return;
    e.preventDefault();
    try {
        await api('/api/channels', { method: 'POST', body: JSON.stringify({ jid: $('#canalJid').value.trim() }) });
        $('#canalJid').value = '';
        initCanais();
    } catch (err) { alert(err.message); }
});

/* ===================== DONOS ===================== */
async function initDonos() {
    const { owners } = await api('/api/owners');
    const lista = Array.isArray(owners) ? owners : [];
    $('#donosContagem').textContent = lista.length;
    const tbody = $('#tabelaDonos tbody');
    tbody.innerHTML = lista.length ? lista.map(o => `
        <tr>
            <td class="cb-mono">+${esc(o.number)}</td>
            <td>${o.isDefault
                ? '<span class="cb-tag cb-tag-muted">Padrão</span>'
                : '<span class="cb-tag">Adicionado no chat</span>'}</td>
            <td class="cb-num">${o.isDefault
                ? '<span class="cb-muted" title="Donos padrão não podem ser removidos">protegido</span>'
                : `<button class="cb-btn cb-btn-outline cb-btn-sm" data-del-dono="${esc(o.number)}" title="Remover"><i class="bi bi-trash3"></i></button>`}</td>
        </tr>`).join('')
        : '<tr><td colspan="3" class="cb-empty">Nenhum dono registado</td></tr>';

    tbody.querySelectorAll('[data-del-dono]').forEach(btn =>
        btn.addEventListener('click', async () => {
            if (!confirm(`Remover o dono +${btn.dataset.delDono}?`)) return;
            try {
                await api('/api/owners', { method: 'DELETE', body: JSON.stringify({ number: btn.dataset.delDono }) });
                initDonos();
            } catch (e) { alert(e.message); }
        }));
}

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'cbFormDono') return;
    e.preventDefault();
    try {
        await api('/api/owners', { method: 'POST', body: JSON.stringify({ number: $('#donoNumero').value.trim() }) });
        $('#donoNumero').value = '';
        initDonos();
    } catch (err) { alert(err.message); }
});

/* ===================== CONFIGURAÇÕES ===================== */
let provedoresIA = [];

async function initConfig() {
    // Settings
    try {
        const { settings } = await api('/api/settings');
        const lista = Array.isArray(settings) ? settings : [];
        const tbody = $('#tabelaSettings tbody');
        tbody.innerHTML = lista.length ? lista.map(s => `
            <tr>
                <td><code>${esc(s.chave)}</code></td>
                <td><span class="cb-tag cb-tag-muted">${esc(s.tipo)}</span></td>
                <td class="cb-muted">${esc(s.desc)}</td>
                <td class="cb-mono">${esc(String(s.valor))}${s.alteradaNoChat ? ' <span class="cb-tag">alterada</span>' : ''}</td>
                <td class="cb-num cb-nowrap">
                    <button class="cb-btn cb-btn-outline cb-btn-sm" data-editar="${esc(s.chave)}" title="Editar"><i class="bi bi-pencil"></i></button>
                    <button class="cb-btn cb-btn-outline cb-btn-sm" data-reset="${esc(s.chave)}" title="Repor padrão"><i class="bi bi-arrow-counterclockwise"></i></button>
                </td>
            </tr>`).join('')
            : '<tr><td colspan="5" class="cb-empty">Sem configurações</td></tr>';

        tbody.querySelectorAll('[data-editar]').forEach(btn => btn.addEventListener('click', () => {
            $('#editChave').value = btn.dataset.editar;
            $('#editValor').value = '';
            $('#cbPanelEditar').hidden = false;
            $('#editValor').focus();
        }));
        tbody.querySelectorAll('[data-reset]').forEach(btn => btn.addEventListener('click', async () => {
            if (!confirm(`Repor "${btn.dataset.reset}" ao valor padrão?`)) return;
            try { await api('/api/settings', { method: 'DELETE', body: JSON.stringify({ key: btn.dataset.reset }) }); initConfig(); }
            catch (e) { alert(e.message); }
        }));
    } catch (_) { /* silencioso */ }

    // IA
    try {
        const data = await api('/api/ai');
        provedoresIA = data.provedores || [];
        $('#iaProvedor').innerHTML = provedoresIA.map(p =>
            `<option value="${esc(p.id)}" ${p.id === data.provedor ? 'selected' : ''}>${esc(p.nome)}</option>`).join('');
        $('#iaModelo').value = data.modelo || '';
        $('#iaBaseUrl').value = data.baseUrl === '(padrão)' ? '' : (data.baseUrl || '');
        $('#iaEstado').innerHTML = `
            <div class="cb-ia-estado">
                <span>Provedor: <strong>${esc(data.nome)}</strong></span>
                <span>Modelo: <code>${esc(data.modelo || '(padrão)')}</code></span>
                <span>Chave: <code>${esc(data.chave)}</code></span>
            </div>
            ${data.precisaChave ? '<div class="cb-alert cb-alert-warning cb-mt"><i class="bi bi-exclamation-triangle"></i><div>Falta a chave de API deste provedor — a IA usa o fallback gratuito automaticamente.</div></div>' : ''}`;
        atualizarSugestoes();
    } catch (_) { /* silencioso */ }
}

function atualizarSugestoes() {
    const p = provedoresIA.find(x => x.id === $('#iaProvedor').value);
    $('#iaModelo').placeholder = p?.modeloPadrao || 'nome-do-modelo';
    $('#iaSugestoes').innerHTML = (p?.modelosSugeridos || []).map(m =>
        `<code data-modelo="${esc(m)}">${esc(m)}</code>`).join('');
    $('#iaSugestoes').querySelectorAll('[data-modelo]').forEach(el =>
        el.addEventListener('click', () => { $('#iaModelo').value = el.dataset.modelo; }));
}

document.addEventListener('change', (e) => {
    if (e.target?.id === 'iaProvedor') {
        const p = provedoresIA.find(x => x.id === e.target.value);
        $('#iaModelo').value = p?.modeloPadrao || '';
        atualizarSugestoes();
    }
    if (e.target?.id === 'filtroNivel') initLogs();
});

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'cbFormIA') return;
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
        await api('/api/ai', { method: 'POST', body: JSON.stringify({ campo: 'provedor', valor: $('#iaProvedor').value }) });
        await api('/api/ai', { method: 'POST', body: JSON.stringify({ campo: 'modelo', valor: $('#iaModelo').value.trim() }) });
        await api('/api/ai', { method: 'POST', body: JSON.stringify({ campo: 'baseUrl', valor: $('#iaBaseUrl').value.trim() }) });
        const chaveNova = $('#iaChave').value.trim();
        if (chaveNova) {
            await api('/api/ai', { method: 'POST', body: JSON.stringify({ campo: 'chave', valor: chaveNova }) });
            $('#iaChave').value = '';
        }
        await initConfig();
    } catch (err) { alert(err.message); }
    btn.disabled = false;
});

document.addEventListener('click', async (e) => {
    const fechar = $('#cbPanelFechar');
    if (fechar && (e.target === fechar || e.target === $('#cbPanelEditar'))) $('#cbPanelEditar').hidden = true;

    if (e.target.closest('#btnTestarIA')) {
        const btn = $('#btnTestarIA');
        btn.disabled = true;
        $('#iaTesteSaida').innerHTML = '<span class="cb-muted">Testando…</span>';
        try {
            const r = await api('/api/ai/test', {
                method: 'POST',
                body: JSON.stringify({ pergunta: $('#iaTestePergunta').value.trim() || 'Diz "olá" em uma frase.' }),
            });
            $('#iaTesteSaida').innerHTML = `
                <div class="cb-alert ${r.usadoFallback ? 'cb-alert-warning' : 'cb-alert-success'}">
                    <div><strong>OK — provedor ${esc(r.provedor)}</strong>${r.usadoFallback ? ' (fallback grátis — o principal falhou!)' : ''} · modelo: ${esc(r.modelo || '(padrão)')}</div>
                </div>
                <div class="cb-muted" style="color:var(--text)">${esc(r.resposta)}</div>`;
        } catch (err) {
            $('#iaTesteSaida').innerHTML = `<div class="cb-alert cb-alert-danger"><div>${esc(err.message)}</div></div>`;
        }
        btn.disabled = false;
    }
});

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'cbFormEdit') return;
    e.preventDefault();
    try {
        const r = await api('/api/settings', {
            method: 'POST',
            body: JSON.stringify({ key: $('#editChave').value, value: $('#editValor').value }),
        });
        $('#cbPanelEditar').hidden = true;
        alert(r.restartRequired ? 'Guardado! Reinicie o bot para aplicar ao painel.' : 'Guardado e aplicado!');
        initConfig();
    } catch (err) { alert(err.message); }
});

/* ===================== LOGS ===================== */
const LVL_BADGE = { info: 'cb-tag cb-tag-blue', success: 'cb-tag cb-tag-green', warning: 'cb-tag cb-tag-orange', error: 'cb-tag cb-tag-red' };

async function initLogs() {
    try {
        const { logs } = await api('/api/logs');
        const filtro = $('#filtroNivel')?.value || '';
        const lista = (Array.isArray(logs) ? logs : []).filter(l => !filtro || l.level === filtro);
        $('#logsContagem').textContent = `${lista.length} eventos`;
        const tbody = $('#tabelaLogs tbody');
        tbody.innerHTML = lista.length ? lista.slice().reverse().map(l => {
            const hora = new Date(l.t).toLocaleTimeString('pt', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            return `<tr>
                <td class="cb-muted cb-nowrap">${hora}</td>
                <td><span class="${LVL_BADGE[l.level] || 'cb-tag'}">${esc(l.level)}</span></td>
                <td class="lvl-${esc(l.level)}" style="word-break:break-word">${esc(l.text)}</td>
            </tr>`;
        }).join('') : '<tr><td colspan="3" class="cb-empty">Nenhum evento registado ainda</td></tr>';
    } catch (_) { /* silencioso */ }
}

/* ===================== CONECTAR ===================== */
async function initConectar() {
    try {
        const { bot } = await api('/api/status');
        renderEstado(bot);

        const temQr = bot.status === 'aguardando_qr' && bot.qrDataUrl;
        const qrImg = $('#qrImg'), qrVazio = $('#qrVazio');
        if (qrImg && qrVazio) {
            if (temQr) {
                qrImg.src = bot.qrDataUrl;
                qrImg.hidden = false;
                qrVazio.hidden = true;
            } else {
                qrImg.hidden = true;
                qrVazio.hidden = false;
                qrVazio.innerHTML = bot.status === 'conectado'
                    ? '<i class="bi bi-check-circle" style="font-size:1.6rem;color:#34c98e;display:block;margin-bottom:.5rem"></i>Sessão ativa — o bot já está conectado.<br>Para conectar <strong>outro</strong> número, use "Limpar sessão" abaixo.'
                    : `<span class="cb-muted">${esc(STATUS_LABEL[bot.status] || bot.status)} — o QR aparece aqui assim que for gerado…</span>`;
            }
        }

        const saida = $('#pairingSaida');
        if (saida) {
            if (bot.pairingCode) {
                saida.innerHTML = `
                    <div class="cb-muted">Código gerado — digite no telemóvel:</div>
                    <div class="cb-pairing-code">${esc(bot.pairingCode)}</div>
                    <button class="cb-btn cb-btn-outline cb-btn-sm" id="btnCopiarCodigo" type="button"><i class="bi bi-clipboard"></i> Copiar</button>`;
                $('#btnCopiarCodigo').addEventListener('click', () => {
                    navigator.clipboard?.writeText(bot.pairingCode.replace('-', '')).catch(() => {});
                });
            } else if (bot.pairingError) {
                saida.innerHTML = `<div class="cb-alert cb-alert-danger"><i class="bi bi-exclamation-triangle"></i><div>${esc(bot.pairingError)}</div></div>`;
            }
        }

        $('#sessaoUser').textContent = bot.user
            ? `+${String(bot.user.id).split(':')[0].replace('@s.whatsapp.net', '')}`
            : 'Nenhuma sessão ativa';
        $('#sessaoDesde').textContent = bot.connectedAt
            ? new Date(bot.connectedAt).toLocaleString('pt') : '—';
        $('#sessaoErro').textContent = bot.lastError || '—';
    } catch (_) { /* silencioso */ }
}

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'cbFormPairing') return;
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
        await api('/api/connect/pairing', { method: 'POST', body: JSON.stringify({ number: $('#pairNumero').value.trim() }) });
        $('#pairingSaida').innerHTML = '<span class="cb-muted">A pedir código… aparece aqui em alguns segundos.</span>';
        setTimeout(initConectar, 3000);
    } catch (err) { alert(err.message); }
    btn.disabled = false;
});

document.addEventListener('click', async (e) => {
    if (e.target.closest('#btnLimparSessao')) {
        if (!confirm('Desconectar o número atual e limpar a sessão? O bot reinicia e mostra o QR para parear outro número.')) return;
        try {
            await api('/api/connect/logout', { method: 'POST' });
            alert('Sessão limpa! O bot está a reiniciar — o QR para o novo número aparece em alguns segundos.');
            setTimeout(initConectar, 4000);
        } catch (err) { alert(err.message); }
    }
    if (e.target.closest('#btnReiniciar')) {
        if (!confirm('Reiniciar o bot agora?')) return;
        try {
            await api('/api/restart', { method: 'POST' });
            alert('Reinício em curso…');
            setTimeout(initConectar, 4000);
        } catch (err) { alert(err.message); }
    }
});

/* ===================== ROUTER ===================== */
const INITS = {
    home: initHome,
    comandos: initComandos,
    canais: initCanais,
    donos: initDonos,
    config: initConfig,
    logs: initLogs,
    conectar: initConectar,
    sobre: () => {}, // página estática
};

window.cbRefresh = async () => {
    if (await atualizarEstado() && INITS[page]) await INITS[page]();
};

(async function boot() {
    const logado = await atualizarEstado();
    if (logado) {
        hideLogin();
        if (INITS[page]) INITS[page]();
    } else {
        showLogin('');
    }
})();

setInterval(atualizarEstado, 20000);
if (page === 'logs') setInterval(initLogs, 10000);
if (page === 'conectar') setInterval(initConectar, 5000);

/* CarsaiBot — cbot — CarsaiDev */
