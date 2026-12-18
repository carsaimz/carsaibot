/* CarsaiBot management pages */
let token = localStorage.getItem('carsai_token') || '';
const $ = selector => document.querySelector(selector);
const page = document.body.dataset.page;

function showMessage(text, kind = '') {
    const node = $('#pageMessage');
    if (!node) return;
    node.textContent = text;
    node.className = `notice alert ${kind === 'error' ? 'alert-danger' : 'alert-success'}`;
}

function showLogin(message = '') {
    $('#loginOverlay').classList.remove('hidden');
    $('#loginErro').textContent = message;
}

function hideLogin() {
    $('#loginOverlay').classList.add('hidden');
}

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

async function login(event) {
    event.preventDefault();
    $('#loginErro').textContent = '';
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ senha: $('#senha').value }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.erro || 'Não foi possível iniciar sessão.');
        token = data.token;
        localStorage.setItem('carsai_token', token);
        hideLogin();
        await loadPage();
    } catch (error) {
        $('#loginErro').textContent = error.message || 'Falha de rede. Tente novamente.';
    }
}

async function logout() {
    try {
        await request('/api/logout', { method: 'POST' });
    } catch (_) {
        // Clear the local session even if the server is unreachable.
    }
    token = '';
    localStorage.removeItem('carsai_token');
    showLogin();
}

function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}

function createButton(text, className, onClick) {
    const button = element('button', text, className);
    button.type = 'button';
    button.addEventListener('click', onClick);
    return button;
}

async function loadChannels() {
    const { channels } = await request('/api/channels');
    $('#channelCount').textContent = `${channels.length} ${channels.length === 1 ? 'canal' : 'canais'}`;
    const list = $('#channelsList');
    list.replaceChildren();
    if (!channels.length) {
        list.append(element('p', 'Ainda não há canais registados.', 'empty-state'));
        return;
    }
    for (const jid of channels) {
        const row = element('article', undefined, 'record-row');
        const details = element('div', undefined, 'record-details');
        details.append(element('strong', jid), element('span', 'Canal autorizado'));
        row.append(details, createButton('Remover', 'btn btn-outline-danger danger-button', async () => {
            if (!confirm(`Remover o canal ${jid}?`)) return;
            try {
                await request('/api/channels', { method: 'DELETE', body: JSON.stringify({ jid }) });
                showMessage('Canal removido.');
                await loadChannels();
            } catch (error) {
                showMessage(error.message, 'error');
            }
        }));
        list.append(row);
    }
}

async function loadOwners() {
    const { owners } = await request('/api/owners');
    $('#ownerCount').textContent = `${owners.length} ${owners.length === 1 ? 'dono' : 'donos'}`;
    const list = $('#ownersList');
    list.replaceChildren();
    for (const owner of owners) {
        const row = element('article', undefined, 'record-row');
        const details = element('div', undefined, 'record-details');
        details.append(element('strong', `+${owner.number}`), element('span', owner.isDefault ? 'Dono padrão protegido' : 'Dono adicional'));
        row.append(details);
        if (!owner.isDefault) {
            row.append(createButton('Remover', 'btn btn-outline-danger danger-button', async () => {
                if (!confirm(`Remover +${owner.number} da lista de donos?`)) return;
                try {
                    await request('/api/owners', { method: 'DELETE', body: JSON.stringify({ number: owner.number }) });
                    showMessage('Dono removido.');
                    await loadOwners();
                } catch (error) {
                    showMessage(error.message, 'error');
                }
            }));
        } else {
            row.append(element('span', 'Protegido', 'badge text-bg-secondary protected-tag'));
        }
        list.append(row);
    }
}

async function loadCommands() {
    const [{ commands }, stats] = await Promise.all([
        request('/api/commands'),
        request('/api/stats'),
    ]);
    const body = $('#commandsList');
    const filter = ($('#commandFilter').value || '').trim().toLowerCase();
    const filtered = commands.filter(command =>
        !filter || [command.nome, command.descricao, command.categoria].some(value =>
            String(value || '').toLowerCase().includes(filter)
        )
    );
    body.replaceChildren();
    if (!filtered.length) {
        const row = element('tr');
        row.append(element('td', 'Nenhum comando encontrado.', 'empty-state'));
        row.firstChild.colSpan = 4;
        body.append(row);
        return;
    }
    for (const command of filtered) {
        const row = element('tr');
        const name = element('td', `!${command.nome}`, 'command-name');
        if (command.aliases?.length) name.append(element('small', command.aliases.map(alias => `!${alias}`).join(' · ')));
        row.append(
            name,
            element('td', command.descricao || '—', 'wrap'),
            element('td', command.categoria || '—'),
            element('td', String(stats.commands?.[command.nome] || 0))
        );
        body.append(row);
    }
}

function createSettingCard(setting) {
    const card = element('article', undefined, 'card setting-card p-3 p-md-4');
    const heading = element('div', undefined, 'setting-heading');
    heading.append(
        element('h2', setting.chave),
        element('span', setting.tipo, 'type-tag')
    );
    card.append(heading, element('p', setting.desc, 'setting-description'));

    const form = element('form', undefined, 'setting-form');
    let input;
    if (setting.tipo === 'sim/nao') {
        input = document.createElement('select');
        input.className = 'form-select';
        for (const [value, label] of [['true', 'Ativado'], ['false', 'Desativado']]) {
            const option = element('option', label);
            option.value = value;
            input.append(option);
        }
        input.value = String(setting.valor);
    } else {
        input = document.createElement('input');
        input.className = 'form-control';
        input.type = setting.tipo === 'segredo' ? 'password' : setting.tipo === 'numero' ? 'number' : 'text';
        input.autocomplete = 'off';
        if (setting.tipo === 'numero') input.min = '0';
        if (setting.tipo === 'segredo') {
            input.placeholder = setting.valor ? 'Introduza para substituir o valor actual' : 'Ainda não definido';
        } else {
            input.value = String(setting.valor ?? '');
        }
        if (setting.tipo === 'texto') input.required = true;
    }
    input.name = 'value';
    input.setAttribute('aria-label', `Novo valor para ${setting.chave}`);
    const actions = element('div', undefined, 'setting-actions');
    const save = element('button', 'Guardar', 'btn btn-primary primary');
    save.type = 'submit';
    actions.append(save);
    if (setting.alteradaNoChat) {
        actions.append(createButton('Repor padrão', 'btn btn-outline-secondary ghost', async () => {
            if (!confirm(`Repor ${setting.chave} ao valor padrão?`)) return;
            try {
                await request('/api/settings', { method: 'DELETE', body: JSON.stringify({ key: setting.chave }) });
                showMessage(`${setting.chave} reposta ao valor padrão.`);
                await loadSettings();
            } catch (error) {
                showMessage(error.message, 'error');
            }
        }));
    }
    form.append(input, actions);
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const value = input.value;
        if (!value.trim()) {
            showMessage('Introduza um valor antes de guardar.', 'error');
            return;
        }
        try {
            await request('/api/settings', {
                method: 'POST',
                body: JSON.stringify({ key: setting.chave, value }),
            });
            if (setting.chave === 'dashboard.password') {
                token = '';
                localStorage.removeItem('carsai_token');
                showLogin('Senha alterada. Entre novamente com a nova senha.');
                return;
            }
            showMessage(`${setting.chave} atualizada.`);
            await loadSettings();
        } catch (error) {
            showMessage(error.message, 'error');
        }
    });
    card.append(form);
    if (setting.chave.startsWith('dashboard.')) {
        card.append(element('small', 'Esta opção do painel requer novo início de sessão ou reinício do bot para ter efeito.', 'form-hint'));
    }
    return card;
}

let allSettings = [];
async function loadSettings() {
    const { settings } = await request('/api/settings');
    allSettings = settings;
    const filter = ($('#settingsFilter').value || '').trim().toLowerCase();
    const list = $('#settingsList');
    list.replaceChildren();
    const filtered = allSettings.filter(setting =>
        !filter || [setting.chave, setting.desc, setting.tipo].some(value => String(value).toLowerCase().includes(filter))
    );
    for (const setting of filtered) list.append(createSettingCard(setting));
    if (!filtered.length) list.append(element('p', 'Nenhuma configuração encontrada.', 'empty-state'));
}

async function loadPage() {
    try {
        if (page === 'channels') await loadChannels();
        if (page === 'owners') await loadOwners();
        if (page === 'commands') await loadCommands();
        if (page === 'settings') await loadSettings();
    } catch (error) {
        if (error.message !== 'Sessão expirada') showMessage(error.message, 'error');
    }
}

$('#loginForm').addEventListener('submit', login);
$('#btnSair').addEventListener('click', logout);
$('#channelForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    try {
        await request('/api/channels', { method: 'POST', body: JSON.stringify({ jid: $('#channelJid').value.trim() }) });
        $('#channelJid').value = '';
        showMessage('Canal registado com sucesso.');
        await loadChannels();
    } catch (error) {
        showMessage(error.message, 'error');
    }
});
$('#ownerForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    try {
        await request('/api/owners', { method: 'POST', body: JSON.stringify({ number: $('#ownerNumber').value.trim() }) });
        $('#ownerNumber').value = '';
        showMessage('Dono adicionado com sucesso.');
        await loadOwners();
    } catch (error) {
        showMessage(error.message, 'error');
    }
});
$('#commandFilter')?.addEventListener('input', () => loadCommands().catch(error => showMessage(error.message, 'error')));
$('#settingsFilter')?.addEventListener('input', () => loadSettings().catch(error => showMessage(error.message, 'error')));

(async function boot() {
    if (!token) return showLogin();
    try {
        await request('/api/status');
        hideLogin();
        await loadPage();
    } catch (_) {
        showLogin();
    }
})();
