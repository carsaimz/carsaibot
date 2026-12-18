/* CarsaiBot — Painel Web • layout partilhado (sidebar offcanvas + navbar) • CarsaiDev */

/**
 * Injecta a estrutura comum em qualquer página:
 *  <body data-page="home|commands|channels|owners|settings|logs|connect">
 *    ... conteúdo em #conteudo ...
 *  </body>
 * Usa Bootstrap 5.3 (sidebar fixa no desktop, offcanvas no mobile).
 *
 * IMPORTANTE: o conteúdo original é MOVIDO (appendChild) para dentro do
 * shell — nunca é interpolado na template E movido ao mesmo tempo, senão
 * tudo aparece duplicado no ecrã.
 */
(function () {
    const PAGINA = document.body.dataset.page || 'home';
    const LOGO = '/assets/carsaibot.svg';

    const NAV = [
        { id: 'home', href: '/', icone: 'bi-speedometer2', titulo: 'Visão geral' },
        { id: 'connect', href: '/conectar.html', icone: 'bi-phone', titulo: 'Conectar número' },
        { id: 'commands', href: '/commands.html', icone: 'bi-terminal', titulo: 'Comandos' },
        { id: 'channels', href: '/channels.html', icone: 'bi-broadcast-pin', titulo: 'Canais' },
        { id: 'owners', href: '/owners.html', icone: 'bi-person-lock', titulo: 'Donos' },
        { id: 'settings', href: '/settings.html', icone: 'bi-sliders', titulo: 'Configurações' },
        { id: 'logs', href: '/logs.html', icone: 'bi-journal-text', titulo: 'Logs' },
    ];

    const TITULOS = Object.fromEntries(NAV.map(n => [n.id, n.titulo]));

    function navItems(classeInativo) {
        return NAV.map(n => `
            <li class="nav-item">
                <a class="nav-link d-flex align-items-center gap-2 ${n.id === PAGINA ? 'active' : classeInativo}"
                   href="${n.href}" ${n.id === PAGINA ? 'aria-current="page"' : ''}>
                    <i class="bi ${n.icone}"></i><span>${n.titulo}</span>
                </a>
            </li>`).join('');
    }

    const shell = document.createElement('div');
    shell.innerHTML = `
    <!-- ===== Sidebar fixa (desktop) ===== -->
    <aside class="cb-sidebar d-none d-lg-flex flex-column flex-shrink-0 p-3 position-fixed">
        <a href="/" class="d-flex align-items-center gap-2 text-decoration-none mb-4 px-1">
            <img src="${LOGO}" alt="CarsaiBot" class="cb-logo-img">
            <span class="fs-5 fw-semibold text-white">CarsaiBot</span>
            <span class="badge text-bg-dark border border-secondary-subtle ver ms-auto">0.1.0</span>
        </a>
        <ul class="nav nav-pills flex-column gap-1 mb-auto">
            ${navItems('text-body-tertiary')}
        </ul>
        <div class="cb-sidebar-footer small">
            <div class="d-flex align-items-center gap-2 mb-2">
                <i class="bi bi-heart-pulse cb-status-dot" id="sideDot"></i>
                <span class="text-secondary" id="sideStatus">…</span>
            </div>
            <a href="#" id="sideLogout" class="btn btn-sm btn-outline-light w-100"><i class="bi bi-box-arrow-right me-1"></i>Sair</a>
            <div class="mt-3 text-secondary">
                <div>CarsaiDev © ${new Date().getFullYear()}</div>
                <a href="https://carsaidev.vercel.app" target="_blank" rel="noopener" class="text-secondary link-underline-light link-opacity-75-hover">carsaidev.vercel.app</a>
            </div>
        </div>
    </aside>

    <!-- ===== Offcanvas (mobile) ===== -->
    <div class="offcanvas offcanvas-start cb-offcanvas" tabindex="-1" id="cbSidebar" aria-label="Menu">
        <div class="offcanvas-header border-bottom border-secondary-subtle">
            <a href="/" class="d-flex align-items-center gap-2 text-decoration-none">
                <img src="${LOGO}" alt="CarsaiBot" class="cb-logo-img">
                <span class="fs-5 fw-semibold text-white">CarsaiBot</span>
            </a>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Fechar"></button>
        </div>
        <div class="offcanvas-body d-flex flex-column">
            <ul class="nav nav-pills flex-column gap-1 mb-auto">
                ${navItems('text-body')}
            </ul>
            <div class="d-flex align-items-center gap-2 mt-3 small text-secondary">
                <i class="bi bi-heart-pulse cb-status-dot" id="ocDot"></i>
                <span id="ocStatus">…</span>
            </div>
            <a href="#" id="ocLogout" class="btn btn-sm btn-outline-light mt-2"><i class="bi bi-box-arrow-right me-1"></i>Sair</a>
        </div>
    </div>

    <!-- ===== Conteúdo ===== -->
    <main class="cb-main">
        <nav class="navbar cb-topbar sticky-top mb-3">
            <div class="container-fluid px-0 d-flex align-items-center gap-2">
                <button class="btn btn-outline-secondary d-lg-none flex-shrink-0" type="button"
                        data-bs-toggle="offcanvas" data-bs-target="#cbSidebar" aria-controls="cbSidebar" aria-label="Abrir menu">
                    <i class="bi bi-list"></i>
                </button>
                <div class="d-flex align-items-center gap-2 flex-wrap flex-grow-1 min-w-0">
                    <h1 class="navbar-brand mb-0 h1 fw-semibold text-truncate">${TITULOS[PAGINA] || 'Painel'}</h1>
                    <span class="badge text-bg-dark border border-secondary-subtle ver">0.1.0</span>
                </div>
                <div class="ms-auto d-flex align-items-center gap-2 flex-shrink-0">
                    <span class="badge rounded-pill d-none d-sm-inline-flex align-items-center gap-1" id="statusBadge">…</span>
                    <span class="badge rounded-pill d-sm-none align-items-center gap-1" id="statusBadgeSm">…</span>
                    <button class="btn btn-sm btn-outline-secondary" id="btnAtualizar" title="Atualizar" aria-label="Atualizar"><i class="bi bi-arrow-clockwise"></i></button>
                    <a class="btn btn-sm btn-outline-secondary d-none d-sm-inline-flex" href="https://carsaimz.vercel.app" target="_blank" rel="noopener" title="Site oficial"><i class="bi bi-globe2"></i></a>
                </div>
            </div>
        </nav>

        <div id="cbConteudo" class="cb-page"></div>

        <footer class="cb-footer text-center py-4 mt-4 small">
            <div class="text-secondary">
                <img src="${LOGO}" alt="" class="cb-footer-logo" aria-hidden="true">
                CarsaiBot v0.1.0 • Desenvolvido por <strong>CarsaiDev</strong>
                • <a href="https://carsaidev.vercel.app" target="_blank" rel="noopener" class="link-secondary">carsaidev.vercel.app</a>
                • <a href="https://carsaimz.vercel.app" target="_blank" rel="noopener" class="link-secondary">carsaimz.vercel.app</a>
            </div>
        </footer>
    </main>

    <!-- ===== Login overlay ===== -->
    <div class="cb-login hidden" id="loginOverlay">
        <div class="card shadow cb-login-card border-0">
            <div class="card-body p-4">
                <div class="text-center mb-3">
                    <img src="${LOGO}" alt="CarsaiBot" class="cb-login-logo">
                    <h4 class="mt-3 mb-1 fw-semibold">Painel CarsaiBot</h4>
                    <p class="text-secondary small mb-0">Introduza a senha do painel para continuar</p>
                </div>
                <form id="loginForm">
                    <div class="input-group">
                        <span class="input-group-text bg-transparent"><i class="bi bi-key"></i></span>
                        <input type="password" class="form-control" id="senha" placeholder="Senha do painel" autocomplete="current-password" required>
                        <button class="btn btn-primary px-3" type="submit" aria-label="Entrar"><i class="bi bi-box-arrow-in-right"></i></button>
                    </div>
                    <div class="text-danger small mt-2" id="loginErro"></div>
                </form>
                <p class="text-center text-secondary small mt-3 mb-0">A senha padrão pode ser alterada com <code>!config set dashboard.password ...</code></p>
            </div>
        </div>
    </div>
    `;

    // Move (não copia) o conteúdo original para dentro do shell
    const original = document.getElementById('conteudo');
    const destino = shell.querySelector('#cbConteudo');
    while (original && original.firstChild) destino.appendChild(original.firstChild);
    document.body.innerHTML = '';
    document.body.appendChild(shell);

    // Logout partilhado
    function logout(e) {
        e.preventDefault();
        localStorage.removeItem('carsai_token');
        fetch('/api/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + (localStorage.getItem('carsai_token') || '') } }).catch(() => {});
        location.reload();
    }
    const sl = document.getElementById('sideLogout'); if (sl) sl.addEventListener('click', logout);
    const ol = document.getElementById('ocLogout'); if (ol) ol.addEventListener('click', logout);

    // Botão atualizar global (as páginas podem registar window.cbRefresh)
    const btnUpd = document.getElementById('btnAtualizar');
    if (btnUpd) btnUpd.addEventListener('click', () => {
        if (typeof window.cbRefresh === 'function') window.cbRefresh();
        else location.reload();
    });
})();

/* CarsaiBot — cbot — CarsaiDev */
