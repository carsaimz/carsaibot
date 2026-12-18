/* CarsaiBot — Painel Web • páginas de gestão (canais/donos/config/IA/logs) • CarsaiDev */

let token = localStorage.getItem('carsai_token') || '';
const $ = (sel) => document.querySelector(sel);
const page = document.body.dataset.page;

/* ===================== HELPERS ===================== */
function showMessage(text, kind = '') {
    const node = $('#pageMessage');
    if (!node) return;
    node.textContent = text;
    node.className = `alert ${kind === 'error' ? 'alert-danger' : 'alert-success'} py-2 px-3`;
    node.classList.remove('d-none');
    clearTimeout(node._t);
    node._t = setTimeout(() => node.classList.add('d-none'), 4000);
}

function showLogin(message = '') {
    $('#loginOverlay').classList.remove('hidden');
    $('#loginErro').textContent = message;
}
function hideLogin() { $('#loginOverlay').classList.add('hidden'); }

async function request(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers,
        },
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
        token = '';
        localStorage.removeItem('carsai_token');
        showLogin('A sessão terminou. Entre novamente para continuar.');
        throw new Error('Sessão expirada');
    }
    if (!response.ok) throw new Error(data.erro || 'Não foi possível concluir o pedido.');
    return data;
}

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'loginForm') return;
    e.preventDefault();
    $('#loginErro').textContent = '';
    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ senha: $('#senha').value }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.erro || 'erro');
        token = data.token;
        localStorage.setItem('carsai_token', token);
        hideLogin();
        carregar();
    } catch (err) {
        $('#loginErro').textContent = err.message === 'unauthorized' ? 'Senha incorreta.' : 'Falha de rede.';
    }
});

function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ===================== COMANDOS ===================== */
async function carregarComandos() {
    const { commands } = await request('/api/commands');
    const lista = Array.isArray(commands) ? commands : [];

    const tbody = $('#tabelaComandos tbody');
    const contagem = $('#cmdContagem');
    if (contagem) contagem.textContent = lista.length;

    const cats = [...new Set(lista.map(c => c.categoria || 'geral'))].sort();
    const sel = $('#filtroCategoria');
    if (sel) {
        sel.innerHTML = '<option value="">Todas as categorias</option>' +
            cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    }

    function render(filtroCat = '', busca = '') {
        const termo = busca.toLowerCase();
        const visiveis = lista.filter(c =>
            (!filtroCat || (c.categoria || 'geral') === filtroCat) &&
            (!termo || `${c.nome} ${c.descricao || ''} ${(c.aliases || []).join(' ')}`.toLowerCase().includes(termo))
        );
        tbody.innerHTML = visiveis.length ? visiveis.map(c => `
            <tr>
                <td class="fw-semibold">!${esc(c.nome)}</td>
                <td><span class="badge text-bg-light border text-capitalize">${esc(c.categoria || 'geral')}</span></td>
                <td class="small text-secondary">${esc((c.aliases || []).join(', ') || '—')}</td>
                <td class="small">${esc(c.descricao || '')}</td>
            </tr>`).join('')
            : `<tr><td colspan="4" class="text-center text-secondary py-4">Nenhum comando encontrado</td></tr>`;
    }

    $('#buscaComandos')?.addEventListener('input', () => render($('#filtroCategoria').value, $('#buscaComandos').value));
    $('#filtroCategoria')?.addEventListener('change', () => render($('#filtroCategoria').value, $('#buscaComandos').value));
    render();
}

/* ===================== CANAIS ===================== */
async function carregarCanais() {
    const { channels } = await request('/api/channels');
    const lista = Array.isArray(channels) ? channels : [];
    $('#canaisContagem').textContent = lista.length;

    const tbody = $('#tabelaCanais tbody');
    tbody.innerHTML = lista.length ? lista.map(jid => `
        <tr>
            <td class="font-monospace small">${esc(jid)}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-danger" data-del-canal="${esc(jid)}" title="Remover"><i class="bi bi-trash3"></i></button>
            </td>
        </tr>`).join('')
        : `<tr><td colspan="2" class="text-center text-secondary py-4">Nenhum canal registado — o bot não lê nenhum canal</td></tr>`;

    tbody.querySelectorAll('[data-del-canal]').forEach(btn =>
        btn.addEventListener('click', async () => {
            if (!confirm(`Remover o canal ${btn.dataset.delCanal}?`)) return;
            try {
                await request('/api/channels', { method: 'DELETE', body: JSON.stringify({ jid: btn.dataset.delCanal }) });
                showMessage('Canal removido com sucesso.');
                carregarCanais();
            } catch (e) { showMessage(e.message, 'error'); }
        })
    );
}

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'formCanal') return;
    e.preventDefault();
    try {
        await request('/api/channels', { method: 'POST', body: JSON.stringify({ jid: $('#canalJid').value.trim() }) });
        $('#canalJid').value = '';
        showMessage('Canal registado com sucesso!');
        carregarCanais();
    } catch (err) { showMessage(err.message, 'error'); }
});

/* ===================== DONOS ===================== */
async function carregarDonos() {
    const { owners } = await request('/api/owners');
    const lista = Array.isArray(owners) ? owners : [];
    $('#donosContagem').textContent = lista.length;

    const tbody = $('#tabelaDonos tbody');
    tbody.innerHTML = lista.length ? lista.map(o => `
        <tr>
            <td class="font-monospace">+${esc(o.number)}</td>
            <td>${o.isDefault
                ? '<span class="badge text-bg-secondary">Padrão</span>'
                : '<span class="badge text-bg-light border">Adicionado no chat</span>'}</td>
            <td class="text-end">
                ${o.isDefault
                    ? '<span class="text-secondary small" title="Os donos padrão não podem ser removidos">protegido</span>'
                    : `<button class="btn btn-sm btn-outline-danger" data-del-dono="${esc(o.number)}" title="Remover"><i class="bi bi-trash3"></i></button>`}
            </td>
        </tr>`).join('')
        : `<tr><td colspan="3" class="text-center text-secondary py-4">Nenhum dono registado</td></tr>`;

    tbody.querySelectorAll('[data-del-dono]').forEach(btn =>
        btn.addEventListener('click', async () => {
            if (!confirm(`Remover o dono +${btn.dataset.delDono}?`)) return;
            try {
                await request('/api/owners', { method: 'DELETE', body: JSON.stringify({ number: btn.dataset.delDono }) });
                showMessage('Dono removido.');
                carregarDonos();
            } catch (e) { showMessage(e.message, 'error'); }
        })
    );
}

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'formDono') return;
    e.preventDefault();
    try {
        await request('/api/owners', { method: 'POST', body: JSON.stringify({ number: $('#donoNumero').value.trim() }) });
        $('#donoNumero').value = '';
        showMessage('Dono adicionado com sucesso!');
        carregarDonos();
    } catch (err) { showMessage(err.message, 'error'); }
});

/* ===================== CONFIGURAÇÕES ===================== */
async function carregarSettings() {
    const { settings } = await request('/api/settings');
    const lista = Array.isArray(settings) ? settings : [];
    const tbody = $('#tabelaSettings tbody');
    tbody.innerHTML = lista.length ? lista.map(s => `
        <tr>
            <td class="fw-semibold"><code>${esc(s.chave)}</code></td>
            <td><span class="badge text-bg-light border small">${esc(s.tipo)}</span></td>
            <td class="small text-secondary">${esc(s.desc)}</td>
            <td class="font-monospace small">${esc(String(s.valor))}${s.alteradaNoChat ? ' <span class="badge text-bg-info ms-1">alterada</span>' : ''}</td>
            <td class="text-end text-nowrap">
                <button class="btn btn-sm btn-outline-secondary me-1" data-editar="${esc(s.chave)}" title="Editar"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-danger" data-reset="${esc(s.chave)}" title="Repor padrão"><i class="bi bi-arrow-counterclockwise"></i></button>
            </td>
        </tr>`).join('')
        : '<tr><td colspan="5" class="text-center text-secondary py-4">Sem configurações</td></tr>';

    tbody.querySelectorAll('[data-editar]').forEach(btn => btn.addEventListener('click', () => {
        const chave = btn.dataset.editar;
        $('#editChave').value = chave;
        $('#editValor').value = '';
        new bootstrap.Offcanvas('#offcanvasEditar').show();
        $('#editValor').focus();
    }));
    tbody.querySelectorAll('[data-reset]').forEach(btn => btn.addEventListener('click', async () => {
        if (!confirm(`Repor "${btn.dataset.reset}" ao valor padrão?`)) return;
        try {
            await request('/api/settings', { method: 'DELETE', body: JSON.stringify({ key: btn.dataset.reset }) });
            showMessage('Valor reposto ao padrão.');
            carregarSettings();
        } catch (e) { showMessage(e.message, 'error'); }
    }));
}

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'formEdit') return;
    e.preventDefault();
    try {
        const r = await request('/api/settings', {
            method: 'POST',
            body: JSON.stringify({ key: $('#editChave').value, value: $('#editValor').value }),
        });
        showMessage(r.restartRequired ? 'Guardado! Reinicie o bot para aplicar ao painel.' : 'Guardado e aplicado!');
        bootstrap.Offcanvas.getInstance('#offcanvasEditar')?.hide();
        carregarSettings();
    } catch (err) { showMessage(err.message, 'error'); }
});

/* ===================== IA (multi-provedor) ===================== */
let provedoresIA = [];

async function carregarIA() {
    const box = $('#iaBox');
    if (!box) return;
    const data = await request('/api/ai');
    provedoresIA = data.provedores || [];

    $('#iaProvedor').innerHTML = provedoresIA.map(p =>
        `<option value="${p.id}" ${p.id === data.provedor ? 'selected' : ''}>${p.nome}</option>`).join('');
    $('#iaModelo').value = data.modelo || '';
    $('#iaBaseUrl').value = data.baseUrl === '(padrão)' ? '' : (data.baseUrl || '');
    $('#iaEstado').innerHTML = `
        <div class="row g-2 small">
            <div class="col-12"><span class="text-secondary">Provedor:</span> <span class="fw-semibold">${esc(data.nome)}</span></div>
            <div class="col-12"><span class="text-secondary">Modelo:</span> <span class="font-monospace">${esc(data.modelo || '(padrão)')}</span></div>
            <div class="col-12"><span class="text-secondary">Chave:</span> <span class="font-monospace">${esc(data.chave)}</span></div>
        </div>
        ${data.precisaChave ? '<div class="alert alert-warning py-2 px-3 mt-2 mb-0 small"><i class="bi bi-exclamation-triangle me-1"></i>Falta a chave de API deste provedor — a IA usa o fallback gratuito automaticamente.</div>' : ''}`;
}

document.addEventListener('change', async (e) => {
    if (e.target?.id !== 'iaProvedor') return;
    const p = provedoresIA.find(x => x.id === e.target.value);
    $('#iaModelo').value = p?.modeloPadrao || '';
    $('#iaModelo').placeholder = p?.modeloPadrao || 'nome-do-modelo';
    $('#iaSugestoes').innerHTML = (p?.modelosSugeridos || []).map(m =>
        `<code class="me-1 mb-1 d-inline-block" style="cursor:pointer" data-modelo="${esc(m)}">${esc(m)}</code>`).join('');
    $('#iaSugestoes').querySelectorAll('[data-modelo]').forEach(el =>
        el.addEventListener('click', () => { $('#iaModelo').value = el.dataset.modelo; }));
});

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'formIA') return;
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
        await request('/api/ai', { method: 'POST', body: JSON.stringify({ campo: 'provedor', valor: $('#iaProvedor').value }) });
        await request('/api/ai', { method: 'POST', body: JSON.stringify({ campo: 'modelo', valor: $('#iaModelo').value.trim() }) });
        await request('/api/ai', { method: 'POST', body: JSON.stringify({ campo: 'baseUrl', valor: $('#iaBaseUrl').value.trim() }) });
        const chaveNova = $('#iaChave').value.trim();
        if (chaveNova) {
            await request('/api/ai', { method: 'POST', body: JSON.stringify({ campo: 'chave', valor: chaveNova }) });
            $('#iaChave').value = '';
        }
        showMessage('Configuração da IA guardada (database/ai.json, fora do repositório).');
        await carregarIA();
    } catch (err) { showMessage(err.message, 'error'); }
    btn.disabled = false;
});

document.addEventListener('click', async (e) => {
    if (e.target?.id !== 'btnTestarIA' && e.target?.closest?.('#btnTestarIA') === null) return;
    if (!e.target.closest('#btnTestarIA')) return;
    const btn = $('#btnTestarIA');
    btn.disabled = true;
    $('#iaTesteSaida').innerHTML = '<span class="text-secondary small"><span class="spinner-border spinner-border-sm me-1"></span>Testando…</span>';
    try {
        const r = await request('/api/ai/test', {
            method: 'POST',
            body: JSON.stringify({ pergunta: $('#iaTestePergunta').value.trim() || 'Diz "olá" em uma frase.' }),
        });
        $('#iaTesteSaida').innerHTML = `
            <div class="alert ${r.usadoFallback ? 'alert-warning' : 'alert-success'} py-2 px-3 mb-2 small">
                <strong>OK — provedor ${esc(r.provedor)}</strong>${r.usadoFallback ? ' (fallback grátis — o principal falhou!)' : ''} • modelo: ${esc(r.modelo || '(padrão)')}
            </div>
            <div class="small">${esc(r.resposta)}</div>`;
    } catch (err) {
        $('#iaTesteSaida').innerHTML = `<div class="alert alert-danger py-2 px-3 mb-0 small">${esc(err.message)}</div>`;
    }
    btn.disabled = false;
});

/* ===================== LOGS ===================== */
const LVL_CLASS = { info: 'lvl-info', warning: 'lvl-warning', error: 'lvl-error', success: 'lvl-success' };
const LVL_BADGE = { info: 'text-bg-light border', warning: 'text-bg-warning', error: 'text-bg-danger', success: 'text-bg-success' };
let filtroNivel = '';

async function carregarLogs() {
    const { logs } = await request('/api/logs');
    const lista = (Array.isArray(logs) ? logs : []).filter(l => !filtroNivel || l.level === filtroNivel);
    const tbody = $('#tabelaLogs tbody');
    if (!tbody) return;
    tbody.innerHTML = lista.length ? lista.slice().reverse().map(l => {
        const hora = new Date(l.t).toLocaleTimeString('pt', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        return `<tr>
            <td class="text-secondary small text-nowrap">${hora}</td>
            <td><span class="badge small ${LVL_BADGE[l.level] || 'text-bg-light border'}">${esc(l.level)}</span></td>
            <td class="small ${LVL_CLASS[l.level] || ''}" style="word-break:break-word">${esc(l.text)}</td>
        </tr>`;
    }).join('') : '<tr><td colspan="3" class="text-center text-secondary py-4">Nenhum evento registado ainda</td></tr>';
}

document.addEventListener('change', (e) => {
    if (e.target?.id !== 'filtroNivel') return;
    filtroNivel = e.target.value;
    carregarLogs();
});

/* ===================== CONECTAR (QR + código de pareamento + sessão) ===================== */
const STATUS_LABEL = {
    iniciando: 'A iniciar…', aguardando_qr: 'Aguardando pareamento (QR)', conectando: 'A conectar…',
    conectado: 'Conectado', reconectando: 'Reconectando…', encerrando: 'A encerrar…',
};

async function carregarConectar() {
    const estado = $('#connEstado');
    if (!estado) return; // não está nesta página
    const { bot } = await request('/api/status');

    estado.innerHTML = `
        <div class="d-flex align-items-center gap-2 flex-wrap">
            <span class="badge ${bot.status === 'conectado' ? 'text-bg-success' : bot.status === 'aguardando_qr' ? 'text-bg-warning' : 'text-bg-secondary'}">${esc(STATUS_LABEL[bot.status] || bot.status)}</span>
            ${bot.user ? `<span class="text-secondary">Sessão: <span class="font-monospace">+${esc(String(bot.user.id).split(':')[0].replace('@s.whatsapp.net', ''))}</span></span>` : ''}
            ${bot.lastError ? `<span class="text-danger small">${esc(bot.lastError)}</span>` : ''}
        </div>`;

    const temQr = bot.status === 'aguardando_qr' && bot.qrDataUrl;
    const qrImg = $('#qrImg'), qrVazio = $('#qrVazio');
    if (temQr) {
        qrImg.src = bot.qrDataUrl;
        qrImg.classList.remove('d-none');
        qrVazio.classList.add('d-none');
    } else {
        qrImg.classList.add('d-none');
        qrVazio.classList.remove('d-none');
        qrVazio.innerHTML = bot.status === 'conectado'
            ? '<i class="bi bi-check-circle fs-3 d-block mb-2 text-success"></i>Sessão ativa — o bot já está conectado.<br>Para conectar <strong>outro</strong> número, use "Desconectar e limpar sessão" abaixo.'
            : '<span class="spinner-border spinner-border-sm text-secondary"></span><span class="mt-2">' + esc(STATUS_LABEL[bot.status] || bot.status) + ' — o QR aparece aqui assim que for gerado…</span>';
    }

    // Código de pareamento (pedido pelo formulário ou pelo arranque)
    const saida = $('#pairingSaida');
    if (saida) {
        if (bot.pairingCode) {
            saida.innerHTML = `
                <div class="text-secondary small mb-2">Código gerado — digite no telemóvel:</div>
                <div class="cb-pairing-code" id="pairCodigo">${esc(bot.pairingCode)}</div>
                <button class="btn btn-sm btn-outline-secondary mt-2" id="btnCopiarCodigo"><i class="bi bi-clipboard me-1"></i>Copiar</button>`;
            $('#btnCopiarCodigo')?.addEventListener('click', () => {
                navigator.clipboard?.writeText(bot.pairingCode.replace('-', '')).then(() => showMessage('Código copiado.'));
            });
        } else if (bot.pairingError) {
            saida.innerHTML = `<div class="alert alert-danger py-2 px-3 mb-0 small"><i class="bi bi-exclamation-triangle me-1"></i>${esc(bot.pairingError)}</div>`;
        }
    }

    // Sessão atual
    const su = $('#sessaoUser'), sd = $('#sessaoDesde');
    if (su) su.textContent = bot.user ? `+${String(bot.user.id).split(':')[0].replace('@s.whatsapp.net', '')}` : 'Nenhuma sessão ativa';
    if (sd) sd.textContent = bot.connectedAt ? `Conectado desde ${new Date(bot.connectedAt).toLocaleString('pt')}` : '—';
}

document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'formPairing') return;
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
        await request('/api/connect/pairing', { method: 'POST', body: JSON.stringify({ number: $('#pairNumero').value.trim() }) });
        $('#pairingSaida').innerHTML = '<span class="text-secondary small"><span class="spinner-border spinner-border-sm me-1"></span>A pedir código… aparece aqui em alguns segundos.</span>';
        carregarConectar();
    } catch (err) { showMessage(err.message, 'error'); }
    btn.disabled = false;
});

document.addEventListener('click', async (e) => {
    if (e.target.closest('#btnLimparSessao')) {
        if (!confirm('Desconectar o número atual e limpar a sessão? O bot reinicia e mostra o QR para parear outro número.')) return;
        try {
            await request('/api/connect/logout', { method: 'POST' });
            showMessage('Sessão limpa! O bot está a reiniciar — o QR para o novo número aparece em alguns segundos.');
            setTimeout(carregarConectar, 4000);
        } catch (err) { showMessage(err.message, 'error'); }
    }
    if (e.target.closest('#btnReiniciar')) {
        if (!confirm('Reiniciar o bot agora?')) return;
        try {
            await request('/api/restart', { method: 'POST' });
            showMessage('Reinício em curso…');
            setTimeout(carregarConectar, 4000);
        } catch (err) { showMessage(err.message, 'error'); }
    }
});

/* ===================== ROUTER ===================== */
async function carregar() {
    try {
        switch (page) {
            case 'commands': await carregarComandos(); break;
            case 'channels': await carregarCanais(); break;
            case 'owners': await carregarDonos(); break;
            case 'settings': await Promise.all([carregarSettings(), carregarIA()]); break;
            case 'logs': await carregarLogs(); break;
            case 'connect': await carregarConectar(); break;
        }
    } catch (e) { /* 401 já mostrou login */ }
}

window.cbRefresh = carregar;
carregar();
if (page === 'logs') setInterval(carregarLogs, 10000);
if (page === 'connect') setInterval(carregarConectar, 5000);
