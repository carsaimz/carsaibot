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
    aguardando_pareamento: 'Aguardando pareamento', expirada: 'Expirada', parada: 'Parada',
};

// Lista garantida: qualquer resposta inesperada vira array vazio, nunca um
// crash do tipo "Cannot read properties of undefined (reading 'filter')".
const comoLista = (valor) => (Array.isArray(valor) ? valor : []);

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
    const dados = await api('/api/commands');
    const lista = comoLista(dados?.commands);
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
    const dados = await api('/api/channels');
    const lista = comoLista(dados?.channels);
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

/* ===================== GRUPOS (aprovação) ===================== */
async function initGrupos() {
    let dados;
    try {
        dados = await api('/api/groups');
    } catch (e) {
        const tbody = $('#tabelaGrupos tbody');
        if (tbody && e.message !== 'unauthorized') {
            tbody.innerHTML = `<tr><td colspan="5" class="cb-empty"><i class="bi bi-wifi-off"></i> Não foi possível carregar os grupos: ${esc(e.message)}</td></tr>`;
        }
        return;
    }
    const lista = comoLista(dados?.grupos);
    const aprovados = Number(dados?.aprovados || lista.filter(g => g.aprovado).length);
    $('#gruposResumo').textContent = `${aprovados}/${lista.length} aprovados`;
    $('#gruposContagem').textContent = `${lista.length} grupos`;

    const filtro = $('#filtroGrupos')?.value || '';
    const visiveis = lista.filter(g => {
        if (filtro === 'aprovados') return g.aprovado;
        if (filtro === 'pendentes') return !g.aprovado && g.botEhMembro;
        if (filtro === 'fora') return g.botEhMembro === false;
        return true;
    });

    const tbody = $('#tabelaGrupos tbody');
    tbody.innerHTML = visiveis.length ? visiveis.map(g => `
        <tr>
            <td><strong>${esc(g.nome || '(sem nome)')}</strong></td>
            <td class="cb-mono">${esc(g.jid)}</td>
            <td class="cb-num">${g.membros != null ? esc(g.membros) : '—'}</td>
            <td>${g.aprovado
                ? '<span class="cb-tag cb-tag-ok">✅ Aprovado</span>'
                : (g.botEhMembro === false
                    ? '<span class="cb-tag cb-tag-muted">Bot saiu do grupo</span>'
                    : '<span class="cb-tag cb-tag-warn">⏳ Pendente — bot ignora</span>')}</td>
            <td class="cb-num">${g.aprovado
                ? `<button class="cb-btn cb-btn-outline cb-btn-sm" data-gp="desaprovar" data-jid="${esc(g.jid)}" data-nome="${esc(g.nome || '')}" title="Retirar aprovação"><i class="bi bi-shield-x"></i></button>`
                : `<button class="cb-btn cb-btn-primary cb-btn-sm" data-gp="aprovar" data-jid="${esc(g.jid)}" data-nome="${esc(g.nome || '')}" title="Aprovar"><i class="bi bi-shield-check"></i></button>`}
                <button class="cb-btn cb-btn-outline cb-btn-sm" data-gp="remover" data-jid="${esc(g.jid)}" title="Apagar registo da lista"><i class="bi bi-trash3"></i></button></td>
        </tr>`).join('')
        : '<tr><td colspan="5" class="cb-empty">Nenhum grupo neste filtro — os grupos aparecem quando o bot (conectado) é membro deles</td></tr>';

    if (!dados?.socketDisponivel) {
        tbody.insertAdjacentHTML('beforeend', '<tr><td colspan="5" class="cb-empty"><i class="bi bi-plug"></i> Conecte o bot ao WhatsApp para listar os grupos em que ele é membro</td></tr>');
    }

    tbody.querySelectorAll('[data-gp]').forEach(btn =>
        btn.addEventListener('click', async () => {
            const acao = btn.dataset.gp;
            const jid = btn.dataset.jid;
            const nome = btn.dataset.nome || jid;
            if (acao === 'remover') {
                if (!confirm(`Apagar o registo de "${nome}" da lista? (só afeta a lista; o grupo volta a ser "desconhecido")`)) return;
            } else if (acao === 'aprovar') {
                if (!confirm(`APROVAR "${nome}"? O bot passa a responder aos comandos neste grupo.`)) return;
            } else if (acao === 'desaprovar') {
                if (!confirm(`Retirar a aprovação de "${nome}"? O bot volta a IGNORAR os comandos neste grupo.`)) return;
            }
            try {
                await api('/api/groups', { method: 'POST', body: JSON.stringify({ acao, jid, nome }) });
                initGrupos();
            } catch (e) { alert(e.message); }
        }));
}

document.addEventListener('change', (e) => {
    if (e.target?.id === 'filtroGrupos') initGrupos();
});

/* ===================== DONOS ===================== */
async function initDonos() {
    const dados = await api('/api/owners');
    const lista = comoLista(dados?.owners);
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
        const dados = await api('/api/settings');
        const lista = comoLista(dados?.settings);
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
        provedoresIA = comoLista(data?.provedores);
        $('#iaProvedor').innerHTML = provedoresIA.map(p =>
            `<option value="${esc(p.id)}" ${p.id === data?.provedor ? 'selected' : ''}>${esc(p.nome)}</option>`).join('');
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
    $('#iaSugestoes').innerHTML = comoLista(p?.modelosSugeridos).map(m =>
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
        const dados = await api('/api/logs');
        const filtro = $('#filtroNivel')?.value || '';
        const lista = comoLista(dados?.logs).filter(l => !filtro || l.level === filtro);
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

/* ===================== CONTAS (multi-device) ===================== */
const CONTAS_ICON = { main: 'bi-star', extra: 'bi-phone' };

function statusTagConta(c) {
    const est = STATUS_LABEL[c.status] || c.status || '—';
    const cls = c.status === 'conectado' ? 'cb-tag cb-tag-green'
        : c.status === 'aguardando_qr' || c.status === 'aguardando_pareamento' ? 'cb-tag cb-tag-blue'
        : c.status === 'expirada' ? 'cb-tag cb-tag-red'
        : (c.status === 'reconectando' || c.status === 'conectando') ? 'cb-tag cb-tag-orange'
        : 'cb-tag';
    return `<span class="${cls}">${esc(est)}</span>`;
}

/* QR SÓ QUANDO PEDIDO: o QR nunca aparece sozinho — só depois de clicar
   "Gerar QR" (data-acao="qr"). Sem pedido, o cartão mostra o código de
   pareamento (formulário) e o botão opcional de QR. */
function qrAreaHtml(c) {
    if (c.status === 'conectado') {
        return `<div class="cb-qr-vazio"><i class="bi bi-check-circle" style="font-size:1.6rem;color:#34c98e;display:block;margin-bottom:.4rem"></i>Sessão ativa</div>`;
    }
    if (c.qrDataUrl) {
        const hora = c.qrAt ? new Date(c.qrAt).toLocaleTimeString('pt', { hour: '2-digit', minute: '2-digit' }) : '';
        return `<img src="${esc(c.qrDataUrl)}" alt="QR da conta ${esc(c.id)}" class="cb-qr-img">
            <div class="cb-muted" style="font-size:.78rem;margin:.35rem 0 0">Gerado às ${esc(hora)} — válido ~20s; se expirar, clique Atualizar</div>
            <div class="cb-btns-wrap cb-mt">
                <button class="cb-btn cb-btn-outline cb-btn-sm" data-acao="qr" data-id="${esc(c.id)}" type="button"><i class="bi bi-arrow-clockwise"></i> Atualizar</button>
                <button class="cb-btn cb-btn-outline cb-btn-sm" data-acao="qr-fechar" data-id="${esc(c.id)}" type="button"><i class="bi bi-x-lg"></i> Fechar</button>
            </div>`;
    }
    const esperando = c.pedirQr
        ? 'QR a caminho… chega em segundos (atualize em instantes).'
        : 'O QR NÃO é gerado automaticamente — prefira o código de pareamento (é mais rápido) ou clique abaixo.';
    return `<div class="cb-qr-vazio">${esc(esperando)}</div>
        <button class="cb-btn cb-btn-outline cb-btn-sm" data-acao="qr" data-id="${esc(c.id)}" type="button"><i class="bi bi-qr-code"></i> Gerar QR</button>`;
}

function cartaoConta(c) {
    const qrHtml = qrAreaHtml(c);

    const pareamentoHtml = c.pairingCode
        ? `<div class="cb-muted">Código gerado — digite no telemóvel:</div>
           <div class="cb-pairing-code">${esc(c.pairingCode)}</div>
           <button class="cb-btn cb-btn-outline cb-btn-sm" data-copiar="${esc(c.pairingCode)}" type="button"><i class="bi bi-clipboard"></i> Copiar</button>`
        : c.pairingError
            ? `<div class="cb-alert cb-alert-danger"><i class="bi bi-exclamation-triangle"></i><div>${esc(c.pairingError)}</div></div>`
            : '';

    // Aluguel / duração: linha informativa do período desta conta
    let aluguelHtml = '';
    if (c.expirada) {
        aluguelHtml = `<div class="cb-alert cb-alert-danger cb-mt"><i class="bi bi-hourglass-bottom"></i><div><strong>Duração/aluguel expirado</strong> (${esc(c.plano || 'plano')}) — a sessão foi encerrada e só o dono reativa. Use o botão <strong>Renovar</strong> abaixo.</div></div>`;
    } else if (c.expiraEm) {
        const ate = new Date(c.expiraEm).toLocaleString('pt');
        aluguelHtml = `<div class="cb-alert cb-alert-warning cb-mt"><i class="bi bi-hourglass-split"></i><div><strong>Aluguel/duração:</strong> ${esc(c.plano || 'plano')} — falta <strong>${esc(c.restante || '—')}</strong> (até ${esc(ate)}). No fim, a sessão é encerrada e só o dono reativa.</div></div>`;
    }

    const num = c.numero ? `+${esc(String(c.numero).replace('@s.whatsapp.net', ''))}` : (c.user ? `+${esc(String(c.user.id).split(':')[0])}` : '—');
    const desde = c.connectedAt ? new Date(c.connectedAt).toLocaleString('pt') : '—';

    const acoes = c.id === 'main'
        ? `<button class="cb-btn cb-btn-danger" data-acao="wipe" data-id="${esc(c.id)}" type="button"><i class="bi bi-trash3"></i> Limpar sessão</button>
           <button class="cb-btn cb-btn-outline" data-acao="restart" data-id="${esc(c.id)}" type="button"><i class="bi bi-arrow-clockwise"></i> Reconectar</button>`
        : `<button class="cb-btn cb-btn-danger" data-acao="wipe" data-id="${esc(c.id)}" type="button"><i class="bi bi-trash3"></i> Limpar sessão</button>
           <button class="cb-btn cb-btn-outline" data-acao="restart" data-id="${esc(c.id)}" type="button"><i class="bi bi-arrow-clockwise"></i> Reconectar</button>
           <button class="cb-btn cb-btn-primary" data-acao="renovar" data-id="${esc(c.id)}" type="button"><i class="bi bi-calendar-plus"></i> Renovar</button>
           <button class="cb-btn cb-btn-outline" data-acao="remove" data-id="${esc(c.id)}" type="button"><i class="bi bi-person-x"></i> Remover conta</button>`;

    const tituloConta = c.id === 'main' ? '⭐ Conta principal' : `Conta ${esc(c.id)}`;
    const avisoPendencia = (c.status === 'aguardando_pareamento' || c.status === 'reconectando' || c.status === 'conectando')
        ? `<div class="cb-alert cb-alert-info cb-mt"><i class="bi bi-key"></i><div>Esta conta não está pareada ainda. Informe o número no campo abaixo e clique <strong>Pedir código</strong> — digite o código de 8 dígitos no WhatsApp (Aparelhos ligados → Ligar com número de telefone).</div></div>`
        : '';

    return `
    <div class="cb-card" data-conta="${esc(c.id)}">
        <div class="cb-card-head">
            <i class="bi ${c.id === 'main' ? CONTAS_ICON.main : CONTAS_ICON.extra}"></i>
            ${tituloConta}
            ${statusTagConta(c)}
        </div>
        <div class="cb-card-body">
            ${aluguelHtml}
            <div class="cb-grid-2">
                <div>
                    <table class="cb-table cb-table-clean">
                        <tbody>
                            <tr><td>Número</td><td class="cb-num">${num}</td></tr>
                            <tr><td>Conectado desde</td><td class="cb-num">${esc(desde)}</td></tr>
                            <tr><td>Último erro</td><td class="cb-num">${esc(c.lastError || '—')}</td></tr>
                        </tbody>
                    </table>
                    ${avisoPendencia}
                    ${pareamentoHtml}
                    <form class="cb-mt" data-parear="${esc(c.id)}">
                        <label class="cb-label">Código de pareamento — informe o número desta conta</label>
                        <div class="cb-input-group">
                            <input type="tel" placeholder="258XXXXXXXXX" inputmode="numeric" required>
                            <button class="cb-btn cb-btn-primary" type="submit"><i class="bi bi-link-45deg"></i> Pedir código</button>
                        </div>
                    </form>
                </div>
                <div class="cb-center">
                    <div class="cb-qr-wrap">${qrHtml}</div>
                </div>
            </div>
            <div class="cb-danger-zone cb-mt">
                <div><strong>Ações desta conta</strong><p class="cb-muted">Limpar sessão força novo pareamento desta conta; as restantes continuam online. Renovar reativa/estende o aluguel (só dono).</p></div>
                <div class="cb-btns-wrap">${acoes}</div>
            </div>
        </div>
    </div>`;
}

async function initContas({ forcar = false } = {}) {
    let dados;
    try {
        dados = await api('/api/accounts');
    } catch (e) {
        // NUNCA silencioso: se a API falhar, a página mostra o porquê
        const lista = $('#listaContas');
        if (lista && e.message !== 'unauthorized') {
            lista.innerHTML = `<div class="cb-card"><div class="cb-card-body cb-empty"><i class="bi bi-wifi-off"></i> Não foi possível carregar as contas: ${esc(e.message)}. Clique em Atualizar no topo para tentar de novo.</div></div>`;
        }
        return;
    }
    try {
        const contas = comoLista(dados?.contas);
        const total = $('#contasTotal');
        if (total) total.textContent = `${contas.length} ${contas.length === 1 ? 'conta' : 'contas'}`;
        const conectada = contas.find(c => c.connectedAt);
        const desde = $('#contasDesde');
        if (desde) desde.textContent = conectada ? new Date(conectada.connectedAt).toLocaleString('pt') : '—';

        // ATUALIZAÇÃO SEM ATRAPALHAR: só redesenha a lista quando algo mudou
        // de verdade (status/código/QR/número) E você não está digitando em
        // um formulário dos cartões — fim do "atualiza a cada 3-5 segundos".
        const assinatura = contas.map(c => [
            c.id, c.status, c.numero || '', c.pairingCode || '', c.pairingError || '',
            c.qrAt || 0, c.connectedAt || 0, c.lastError || '', c.pedirQr ? 1 : 0,
            c.plano || '', c.expiraEm || '', c.expirada ? 1 : 0,
        ].join('~')).join(';;');
        const elAtivo = document.activeElement;
        const digitando = elAtivo && elAtivo.closest && elAtivo.closest('#listaContas')
            && (elAtivo.tagName === 'INPUT' || elAtivo.tagName === 'TEXTAREA');
        if (!forcar && assinatura === ultimaAssinaturaContas) return;
        if (!forcar && digitando) { contasPendente = true; return; }
        contasPendente = false;
        ultimaAssinaturaContas = assinatura;

        const lista = $('#listaContas');
        if (lista) {
            lista.innerHTML = contas.length
                ? contas.map(cartaoConta).join('')
                : '<div class="cb-card"><div class="cb-card-body cb-empty">Nenhuma conta registada ainda — adicione o primeiro número no formulário acima.</div></div>';
        }
    } catch (e) { /* erros de renderização: não derrubam a página */ }
}
let ultimaAssinaturaContas = '';
let contasPendente = false;

// Terminou de digitar num cartão? Aplica a atualização que ficou pendente.
document.addEventListener('focusout', (e) => {
    if (contasPendente && e.target?.closest?.('#listaContas')) {
        contasPendente = false;
        initContas({ forcar: true });
    }
});

document.addEventListener('submit', async (e) => {
    // Adicionar conta nova (com duração/aluguel opcional)
    if (e.target?.id === 'cbFormConta') {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"]');
        btn.disabled = true;
        $('#contaAdicaoSaida').innerHTML = '<div class="cb-muted">Adicionando e pedindo código de pareamento… (até ~12s)</div>';
        try {
            const r = await api('/api/accounts', { method: 'POST', body: JSON.stringify({
                number: $('#contaNumero').value.trim(),
                periodo: ($('#contaPeriodo')?.value || '').trim(),
            }) });
            const linhas = [`<strong>Conta adicionada!</strong> (id ${esc(r.conta?.id || '?')})`];
            if (r.conta?.expiraEm) linhas.push(`Duração: ${esc(r.conta.plano || 'plano')} — expira em ${new Date(r.conta.expiraEm).toLocaleString('pt')}`);
            if (r.codigo) linhas.push(`Código de pareamento: <strong class="cb-mono">${esc(r.codigo)}</strong> — digite no WhatsApp (Aparelhos ligados → Ligar com número de telefone).`);
            if (r.erro) linhas.push(`Aviso: ${esc(r.erro)}`);
            linhas.push('No cartão da conta você pode gerar QR manualmente (botão Gerar QR), só se quiser.');
            $('#contaAdicaoSaida').innerHTML = `<div class="cb-alert cb-alert-success"><i class="bi bi-check-circle"></i><div>${linhas.join('<br>')}</div></div>`;
            $('#contaNumero').value = '';
            initContas({ forcar: true });
        } catch (err) {
            $('#contaAdicaoSaida').innerHTML = `<div class="cb-alert cb-alert-danger"><div>${esc(err.message)}</div></div>`;
        }
        btn.disabled = false;
        return;
    }
    // Pedir código de pareamento numa conta específica (o socket é reiniciado
    // e o código volta na própria resposta)
    const formParear = e.target.closest?.('form[data-parear]');
    if (formParear) {
        e.preventDefault();
        const id = formParear.dataset.parear;
        const numero = formParear.querySelector('input').value.trim();
        const saida = formParear.querySelector('.cb-parear-saida') || (() => {
            const d = document.createElement('div');
            d.className = 'cb-parear-saida cb-mt';
            formParear.appendChild(d);
            return d;
        })();
        saida.innerHTML = '<span class="cb-muted">Pedindo código… (até ~12s)</span>';
        try {
            const r = await api(`/api/accounts/${encodeURIComponent(id)}/pairing`, { method: 'POST', body: JSON.stringify({ number: numero }) });
            formParear.querySelector('input').value = '';
            saida.innerHTML = r.codigo
                ? `<div class="cb-alert cb-alert-success"><i class="bi bi-key"></i><div>Código de pareamento: <strong class="cb-mono">${esc(r.codigo)}</strong> — digite no WhatsApp (Aparelhos ligados → Ligar com número de telefone).</div></div>`
                : `<div class="cb-alert cb-alert-warning"><div>O código não chegou a tempo — tente pedir de novo em alguns segundos.</div></div>`;
            initContas({ forcar: true });
        } catch (err) {
            saida.innerHTML = `<div class="cb-alert cb-alert-danger"><div>${esc(err.message)}</div></div>`;
        }
    }
});

document.addEventListener('click', async (e) => {
    const btnCopiar = e.target.closest('[data-copiar]');
    if (btnCopiar) {
        navigator.clipboard?.writeText(String(btnCopiar.dataset.copiar).replace('-', '')).catch(() => {});
        return;
    }
    // Reinício geral (todas as contas) — botão "Manutenção geral"
    if (e.target.closest('#btnReiniciar')) {
        if (!confirm('Reiniciar o bot agora (todas as contas)?')) return;
        try {
            await api('/api/restart', { method: 'POST' });
            alert('Reinício em curso…');
            setTimeout(initContas, 5000);
        } catch (err) { alert(err.message); }
        return;
    }
    const btn = e.target.closest('[data-acao]');
    if (!btn) return;
    const { acao, id } = btn.dataset;
    try {
        if (acao === 'qr') {
            // GERA QR SÓ AGORA (pedido explícito do dono)
            await api(`/api/accounts/${encodeURIComponent(id)}/qr`, { method: 'POST' });
            setTimeout(() => initContas({ forcar: true }), 1200);
            setTimeout(() => initContas({ forcar: true }), 4000);
        } else if (acao === 'qr-fechar') {
            await api(`/api/accounts/${encodeURIComponent(id)}/qr`, { method: 'DELETE' });
            initContas({ forcar: true });
        } else if (acao === 'wipe') {
            if (!confirm(`Limpar a sessão da conta ${id}? Esta conta volta ao pareamento; as restantes continuam online.`)) return;
            await api(`/api/accounts/${encodeURIComponent(id)}/wipe`, { method: 'POST' });
            alert('Sessão limpa! Pareie de novo pelo painel: peça o CÓDIGO de pareamento no cartão (QR só se você clicar em Gerar QR).');
        } else if (acao === 'restart') {
            if (!confirm(`Reconectar a conta ${id} sem limpar a sessão?`)) return;
            await api(`/api/accounts/${encodeURIComponent(id)}/restart`, { method: 'POST' });
            alert('Reconexão em curso…');
        } else if (acao === 'renovar') {
            const periodo = prompt('Duração do aluguel (30m, 1h, 6h, 1d, 7d, 30d, teste = 30 min; vazio = indeterminado):', '7d');
            if (periodo === null) return;
            const r = await api(`/api/accounts/${encodeURIComponent(id)}/renovar`, { method: 'POST', body: JSON.stringify({ periodo: String(periodo).trim() }) });
            alert(r.restante === 'indeterminado'
                ? 'Duração atualizada: indeterminado (não expira). Conta sendo religada…'
                : `Duração atualizada: falta ${r.restante}. Conta sendo religada…`);
        } else if (acao === 'remove') {
            if (!confirm(`Remover a conta ${id} e apagar a sessão dela do disco?`)) return;
            await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'DELETE' });
            alert('Conta removida.');
        }
        setTimeout(initContas, 4000);
    } catch (err) { alert(err.message); }
});

/* ===================== ROUTER ===================== */
const INITS = {
    home: initHome,
    comandos: initComandos,
    canais: initCanais,
    grupos: initGrupos,
    donos: initDonos,
    config: initConfig,
    logs: initLogs,
    contas: initContas,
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
if (page === 'contas') setInterval(() => initContas(), 8000); // assinatura: só redesenha se algo mudou e não há digitação

/* CarsaiBot — CarsaiDev */
