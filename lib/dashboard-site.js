/**
 * lib/dashboard-site.js — Renderizador SERVER-SIDE de todas as páginas do painel
 *
 * Refeito do zero (v0.1.0): cada página é gerada no servidor como HTML completo
 * (head + sidebar + topbar + conteúdo + footer + login). Nada de injetar layout
 * no navegador com JS — a causa antiga de conteúdo duplicado/quebrado.
 *
 * Regra anti-duplicação: cada informação aparece em EXATAMENTE um lugar:
 *   • Versão        → apenas no rodapé
 *   • Estado do bot → apenas no badge do topbar
 *   • Menu          → um só <aside> (desktop fixo; no celular desliza via CSS)
 *   • Links/rodapé  → apenas no rodapé
 *
 * 🔧 CarsaiDev - CarsaiBot
 */

/** Escape HTML para qualquer valor interpolado. */
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
}

const { version: VERSAO } = require('../package.json');
// Época dos assets: aumente a cada mudança de app.js/style.css na MESMA
// versão, para invalidar caches do navegador imediatamente.
const ASSET_EPOCH = '5';

/** Navegação única — usada em todas as páginas (renderizada UMA vez). */
const NAV = [
    { id: 'home',     href: '/',        icone: 'M13 2 3 14h7l-1 8 10-12h-7l1-8z', titulo: 'Visão geral' },
    { id: 'contas',   href: '/contas',   icone: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm3 18h4', titulo: 'Números & contas' },
    { id: 'comandos', href: '/comandos', icone: 'm4 17 6-6-6-6M12 19h8', titulo: 'Comandos' },
    { id: 'canais',   href: '/canais',   icone: 'M4.9 19.1C1 15.2 1 8.8 4.9 4.9m14.2 0c3.9 3.9 3.9 10.3 0 14.2M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.4m8.4 0c2.3 2.3 2.3 6.1 0 8.4M12 12h.01', titulo: 'Canais' },
    { id: 'grupos',   href: '/grupos',   icone: 'M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35zM12 8v4m-4-2h8', titulo: 'Grupos (aprovação)' },
    { id: 'donos',    href: '/donos',    icone: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm14 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75', titulo: 'Donos' },
    { id: 'config',   href: '/config',   icone: 'M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 14h6m2-6h6m2 10h6', titulo: 'Configurações' },
    { id: 'logs',     href: '/logs',     icone: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6M9 13h6M9 17h6', titulo: 'Logs' },
    { id: 'sobre',    href: '/sobre',    icone: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-14h.01M11 12h1v4h1', titulo: 'Sobre o bot' },
];

function navLinks(ativo) {
    return NAV.map(n => `
            <a class="cb-nav-link${n.id === ativo ? ' active' : ''}" href="${n.href}" ${n.id === ativo ? 'aria-current="page"' : ''}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${n.icone}"/></svg>
                <span>${n.titulo}</span>
            </a>`).join('');
}

/**
 * Molde comum de todas as páginas (gerado no servidor, nunca duplicado no cliente).
 * bodyHtml: conteúdo exclusivo da página. charts: carrega Chart.js (só na home).
 */
function shell({ page, title, body, charts = false }) {
    const navHtml = navLinks(page);
    // Cache-busting: o ?v= muda com a versão — o navegador nunca volta a
    // executar um app.js/style.css antigo depois de uma atualização (era a
    // causa do erro "Cannot read properties of undefined (reading 'filter')"
    // visto em versões antigas em cache nas Configurações).
    const vAssets = `v=${VERSAO}-${ASSET_EPOCH}`;
    return `<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light">
<title>CarsaiBot — ${esc(title)}</title>
<link rel="icon" type="image/jpeg" href="/assets/logo.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
<link href="/style.css?${vAssets}" rel="stylesheet">
</head>
<body data-page="${esc(page)}">

<!-- ======== Sidebar única (desktop: fixa · mobile: desliza) ======== -->
<div class="cb-overlay" id="cbOverlay" hidden></div>
<aside class="cb-sidebar" id="cbSidebar" aria-label="Menu principal">
    <div class="cb-brand">
        <img src="/assets/logo.jpg" alt="CarsaiBot" class="cb-brand-logo">
        <div class="cb-brand-txt">
            <strong>CarsaiBot</strong>
            <span>por CarsaiDev</span>
        </div>
        <button class="cb-burger-close" id="cbClose" aria-label="Fechar menu" type="button">&times;</button>
    </div>
    <nav class="cb-nav">
${navHtml}
    </nav>
    <div class="cb-side-foot">
        <span class="cb-dot" id="cbDot"></span>
        <span id="cbSideStatus">…</span>
        <button class="cb-btn cb-btn-ghost cb-btn-sm" id="cbLogout" type="button"><i class="bi bi-box-arrow-right"></i> Sair</button>
    </div>
</aside>

<!-- ======== Conteúdo ======== -->
<div class="cb-wrap">
    <header class="cb-topbar">
        <button class="cb-burger" id="cbBurger" aria-label="Abrir menu" type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
        <h1 class="cb-title">${esc(title)}</h1>
        <span class="cb-badge" id="cbStatusBadge" data-state="iniciando">…</span>
        <button class="cb-iconbtn" id="cbRefresh" title="Atualizar" type="button" aria-label="Atualizar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"/></svg>
        </button>
    </header>

    <main class="cb-page" id="cbConteudo">
${body}
    </main>

    <footer class="cb-footer">
        <img src="/assets/logo.jpg" alt="" aria-hidden="true">
        <span>CarsaiBot <strong>v${VERSAO}</strong> — desenvolvido por <strong>CarsaiDev</strong></span>
        <span class="cb-footer-links">
            <a href="https://carsaidev.vercel.app" target="_blank" rel="noopener">carsaidev.vercel.app</a>
            <a href="https://carsaimz.vercel.app" target="_blank" rel="noopener">carsaimz.vercel.app</a>
        </span>
    </footer>
</div>

<!-- ======== Login (uma única vez, partilhado) ======== -->
<div class="cb-login" id="cbLogin" hidden>
    <div class="cb-login-card">
        <img src="/assets/logo.jpg" alt="CarsaiBot" class="cb-login-logo">
        <h2>Painel CarsaiBot</h2>
        <p>Digite a senha do painel para continuar</p>
        <form id="cbLoginForm" autocomplete="current-password">
            <div class="cb-input-group">
                <i class="bi bi-key"></i>
                <input type="password" id="cbSenha" placeholder="Senha do painel" required>
                <button class="cb-btn cb-btn-primary" type="submit">Entrar</button>
            </div>
            <div class="cb-login-erro" id="cbLoginErro"></div>
        </form>
        <p class="cb-login-hint">A senha muda com <code>!config set dashboard.password &lt;nova&gt;</code></p>
    </div>
</div>

${charts ? '<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js"></script>' : ''}
<script src="/app.js?${vAssets}"></script>
</body>
</html>`;
}

/* ═══════════════════════ PÁGINAS (conteúdo exclusivo) ═══════════════════════ */

function pageHome() {
    return `
    <!-- Banner oficial (imagem enviada pelo dono) + logo -->
    <div class="cb-hero" role="img" aria-label="CarsaiBot">
        <img src="/assets/banner.jpg" alt="" class="cb-hero-bg" aria-hidden="true">
        <div class="cb-hero-sombra" aria-hidden="true"></div>
        <div class="cb-hero-conteudo">
            <img src="/assets/logo.jpg" alt="CarsaiBot" class="cb-hero-logo">
            <div>
                <h1 class="cb-hero-titulo">CarsaiBot</h1>
                <p class="cb-hero-sub">Bot de WhatsApp multi-device da CarsaiMz — pareie pelo código de pareamento, sem QR infinito.</p>
            </div>
        </div>
    </div>

    <div class="cb-alert cb-alert-warning" id="homeAviso" hidden>
        <i class="bi bi-phone"></i>
        <div>O bot ainda não está ligado a nenhum número. Conecte um número pelo <strong>código de pareamento</strong> (o QR é opcional, só quando você pedir).</div>
        <a class="cb-btn cb-btn-warning cb-btn-sm" href="/contas">Conectar</a>
    </div>

    <div class="cb-stats-grid">
        <div class="cb-card cb-stat">
            <span class="cb-ico cb-ico-blue"><i class="bi bi-clock-history"></i></span>
            <div><span class="cb-stat-label">Tempo ligado</span><span class="cb-stat-num" id="stUptime">—</span></div>
        </div>
        <div class="cb-card cb-stat">
            <span class="cb-ico cb-ico-green"><i class="bi bi-chat-left-text"></i></span>
            <div><span class="cb-stat-label">Recebidas</span><span class="cb-stat-num" id="stIn">—</span></div>
        </div>
        <div class="cb-card cb-stat">
            <span class="cb-ico cb-ico-purple"><i class="bi bi-send"></i></span>
            <div><span class="cb-stat-label">Enviadas</span><span class="cb-stat-num" id="stOut">—</span></div>
        </div>
        <div class="cb-card cb-stat">
            <span class="cb-ico cb-ico-red"><i class="bi bi-bug"></i></span>
            <div><span class="cb-stat-label">Erros</span><span class="cb-stat-num" id="stErr">—</span></div>
        </div>
    </div>

    <div class="cb-grid-2-1">
        <div class="cb-card">
            <div class="cb-card-head"><i class="bi bi-graph-up"></i>Mensagens por hora (12h)</div>
            <div class="cb-card-body cb-chart" id="chartMsgsBox"><canvas id="chartMsgs" aria-label="Mensagens por hora"></canvas></div>
        </div>
        <div class="cb-card">
            <div class="cb-card-head"><i class="bi bi-pie-chart"></i>Tipos de conversa</div>
            <div class="cb-card-body cb-chart cb-chart-sm" id="chartTiposBox"><canvas id="chartTipos" aria-label="Tipos de conversa"></canvas></div>
        </div>
    </div>

    <div class="cb-grid-1-2">
        <div class="cb-card">
            <div class="cb-card-head"><i class="bi bi-cpu"></i>Sistema</div>
            <div class="cb-card-body cb-p-0">
                <table class="cb-table cb-table-clean">
                    <tbody>
                        <tr><td>Memória (heap)</td><td class="cb-num" id="sysHeap">—</td></tr>
                        <tr><td>Memória (RSS)</td><td class="cb-num" id="sysRss">—</td></tr>
                        <tr><td>Node.js</td><td class="cb-num" id="sysNode">—</td></tr>
                        <tr><td>Plataforma</td><td class="cb-num" id="sysPlat">—</td></tr>
                        <tr><td>Grupos com o bot</td><td class="cb-num" id="sysGrupos">—</td></tr>
                        <tr><td>Canais registados</td><td class="cb-num" id="sysCanais">—</td></tr>
                        <tr><td>Endereço do painel</td><td class="cb-num" id="sysPainel">—</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
        <div class="cb-card">
            <div class="cb-card-head"><i class="bi bi-bar-chart"></i>Comandos mais usados</div>
            <div class="cb-card-body cb-chart" id="chartCmdsBox"><canvas id="chartCmds" aria-label="Comandos mais usados"></canvas></div>
        </div>
    </div>`;
}

function pageContas() {
    return `
    <div class="cb-card">
        <div class="cb-card-head"><i class="bi bi-plus-circle"></i>Adicionar número (multi-device e aluguel)</div>
        <div class="cb-card-body">
            <form id="cbFormConta">
                <label class="cb-label" for="contaNumero">Número do WhatsApp a ligar (formato internacional, só dígitos)</label>
                <div class="cb-input-group">
                    <input type="tel" id="contaNumero" placeholder="258XXXXXXXXX" inputmode="numeric" required>
                    <select id="contaPeriodo" class="cb-select" aria-label="Duração do aluguel" title="Duração do aluguel">
                        <option value="">Sem prazo (indeterminado)</option>
                        <option value="teste">Teste — 30 min</option>
                        <option value="1h">1 hora</option>
                        <option value="6h">6 horas</option>
                        <option value="1d">1 dia</option>
                        <option value="7d">7 dias</option>
                        <option value="30d">30 dias</option>
                    </select>
                    <button class="cb-btn cb-btn-primary" type="submit"><i class="bi bi-plus-lg"></i> Adicionar e parear</button>
                </div>
            </form>
            <div id="contaAdicaoSaida" class="cb-mt"></div>
            <p class="cb-muted cb-mt"><i class="bi bi-layers"></i> O bot funciona em <strong>multi-device</strong>: cada número é uma conta com sessão própria, correndo no mesmo processo. O <strong>código de pareamento</strong> aparece no cartão da conta em segundos — o QR só é gerado se você clicar em <strong>Gerar QR</strong>. Com <strong>duração/aluguel</strong> definido (ex: 7 dias), a sessão é encerrada quando o tempo acaba e só o dono reativa com <strong>Renovar</strong>.</p>
        </div>
    </div>

    <div id="listaContas" class="cb-cards-grid"></div>

    <div class="cb-card">
        <div class="cb-card-head"><i class="bi bi-shield-check"></i>Manutenção geral</div>
        <div class="cb-card-body">
            <table class="cb-table">
                <tbody>
                    <tr><td>Contas ligadas ao bot</td><td class="cb-num" id="contasTotal">—</td></tr>
                    <tr><td>Conta conectada desde</td><td class="cb-num" id="contasDesde">—</td></tr>
                </tbody>
            </table>
            <div class="cb-danger-zone">
                <div>
                    <strong>Reiniciar o bot (todas as contas)</strong>
                    <p class="cb-muted">Reinicia o processo e reconecta todas as contas ativas mantendo as sessões (expiradas ficam desligadas até renovar).</p>
                </div>
                <button class="cb-btn cb-btn-outline" id="btnReiniciar" type="button"><i class="bi bi-arrow-clockwise"></i> Reiniciar</button>
            </div>
        </div>
    </div>`;
}

function pageComandos() {
    return `
    <div class="cb-card">
        <div class="cb-card-head cb-head-tools">
            <div class="cb-search">
                <i class="bi bi-search"></i>
                <input type="search" id="buscaComandos" placeholder="Buscar comando ou alias…">
            </div>
            <select id="filtroCategoria" class="cb-select" aria-label="Filtrar por categoria">
                <option value="">Todas as categorias</option>
            </select>
            <span class="cb-muted cb-ml-auto"><strong id="cmdContagem">—</strong> comandos</span>
        </div>
        <div class="cb-scroll-x">
            <table class="cb-table cb-table-hover" id="tabelaComandos">
                <thead><tr><th>Comando</th><th>Categoria</th><th>Aliases</th><th>Descrição</th></tr></thead>
                <tbody></tbody>
            </table>
        </div>
    </div>
    <p class="cb-note"><i class="bi bi-info-circle"></i> Carregados da pasta <code>commands/</code>. O dono recarrega com <code>!atualizarcmd</code>.</p>`;
}

function pageCanais() {
    return `
    <div class="cb-card">
        <div class="cb-card-head"><i class="bi bi-broadcast-pin"></i>Registar canal</div>
        <div class="cb-card-body">
            <form id="cbFormCanal">
                <label class="cb-label" for="canalJid">ID do canal ou link de convite</label>
                <div class="cb-input-group">
                    <input type="text" id="canalJid" placeholder="1234@newsletter ou https://whatsapp.com/channel/XXXX" required>
                    <button class="cb-btn cb-btn-primary" type="submit"><i class="bi bi-plus-lg"></i> Registar</button>
                </div>
            </form>
            <p class="cb-muted cb-mt"><i class="bi bi-lightbulb"></i> No WhatsApp: envie <code>!canais add</code> dentro do canal, ou responda uma postagem encaminhada com <code>!canais add</code>. Use <code>!canalid &lt;link&gt;</code> para converter um link em ID.</p>
        </div>
    </div>

    <div class="cb-card">
        <div class="cb-card-head">Canais registados <span class="cb-pill" id="canaisContagem">0</span></div>
        <div class="cb-scroll-x">
            <table class="cb-table" id="tabelaCanais">
                <thead><tr><th>JID do canal</th><th class="cb-th-end">Ações</th></tr></thead>
                <tbody></tbody>
            </table>
        </div>
    </div>`;
}

function pageGrupos() {
    return `
    <div class="cb-card">
        <div class="cb-card-head"><i class="bi bi-shield-lock"></i>Aprovação de grupos <span class="cb-pill" id="gruposResumo">—</span></div>
        <div class="cb-card-body">
            <p class="cb-muted"><i class="bi bi-info-circle"></i> Regra desde a v0.3.0: o bot <strong>só responde em grupos aprovados pelo dono</strong> — admin ou não, a aprovação é obrigatória. Grupo sem aprovação: comandos ignorados (o dono recebe um aviso com o passo-a-passo). Boas-vindas também só saem em grupos aprovados.</p>
            <p class="cb-muted"><i class="bi bi-lightbulb"></i> Aprovar no chat: envie <code>!aprovargrupo</code> de dentro do grupo, ou <code>!grupos aprovar 2</code> (dono). Desaprovar: <code>!desaprovargrupo</code>. O portão liga/desliga em Configurações (<code>requireGroupApproval</code>).</p>
        </div>
    </div>

    <div class="cb-card">
        <div class="cb-card-head cb-head-tools">
            <span><i class="bi bi-people"></i> Grupos do bot</span>
            <select id="filtroGrupos" class="cb-select" aria-label="Filtrar por estado">
                <option value="">Todos os grupos</option>
                <option value="aprovados">Só aprovados</option>
                <option value="pendentes">Só pendentes</option>
                <option value="fora">Bot já não é membro</option>
            </select>
            <span class="cb-muted cb-ml-auto" id="gruposContagem">—</span>
        </div>
        <div class="cb-scroll-x">
            <table class="cb-table" id="tabelaGrupos">
                <thead><tr><th>Grupo</th><th>JID</th><th>Membros</th><th>Estado</th><th class="cb-th-end">Ações</th></tr></thead>
                <tbody></tbody>
            </table>
        </div>
    </div>`;
}

function pageDonos(padrao = false) {
    const aviso = padrao ? `
    <div class="cb-alert cb-alert-warning">
        <i class="bi bi-shield-exclamation"></i>
        <div>A gestão de donos está bloqueada enquanto a senha do painel for a padrão. Mude-a no chat com <code>!config set dashboard.password &lt;nova&gt;</code>.</div>
    </div>` : '';
    const form = padrao ? '' : `
            <form id="cbFormDono" class="cb-mt">
                <label class="cb-label" for="donoNumero">Adicionar dono (número internacional, só dígitos)</label>
                <div class="cb-input-group">
                    <input type="tel" id="donoNumero" placeholder="258XXXXXXXXX" inputmode="numeric" required>
                    <button class="cb-btn cb-btn-primary" type="submit"><i class="bi bi-person-plus"></i> Adicionar</button>
                </div>
            </form>`;
    return `
    ${aviso}
    <div class="cb-card">
        <div class="cb-card-head"><i class="bi bi-person-lock"></i>Donos do bot <span class="cb-pill" id="donosContagem">0</span></div>
        <div class="cb-scroll-x">
            <table class="cb-table" id="tabelaDonos">
                <thead><tr><th>Número</th><th>Origem</th><th class="cb-th-end">Ações</th></tr></thead>
                <tbody></tbody>
            </table>
        </div>
        <div class="cb-card-body cb-pt-0">
            ${form}
            <p class="cb-muted cb-mt"><i class="bi bi-info-circle"></i> Donos padrão (258 847&nbsp;545&nbsp;020 e 258 874&nbsp;512&nbsp;581) são protegidos e não podem ser removidos.</p>
        </div>
    </div>`;
}

function pageConfig() {
    return `
    <div class="cb-card" id="iaBox">
        <div class="cb-card-head"><i class="bi bi-stars"></i>IA do bot (multi-provedor)</div>
        <div class="cb-card-body">
            <div id="iaEstado" class="cb-muted">A carregar…</div>
            <form id="cbFormIA" class="cb-form-grid">
                <div>
                    <label class="cb-label" for="iaProvedor">Provedor</label>
                    <select id="iaProvedor" class="cb-select cb-w100"></select>
                </div>
                <div>
                    <label class="cb-label" for="iaModelo">Modelo</label>
                    <input type="text" id="iaModelo" class="cb-w100" placeholder="nome-do-modelo" autocomplete="off">
                </div>
                <div>
                    <label class="cb-label" for="iaBaseUrl">Base URL (provedor custom)</label>
                    <input type="url" id="iaBaseUrl" class="cb-w100" placeholder="https://api.exemplo.com/v1" autocomplete="off">
                </div>
                <div>
                    <label class="cb-label" for="iaChave">Nova chave de API (vazio = manter)</label>
                    <input type="password" id="iaChave" class="cb-w100" placeholder="API key" autocomplete="new-password">
                </div>
                <div class="cb-form-actions">
                    <button class="cb-btn cb-btn-primary" type="submit"><i class="bi bi-save"></i> Guardar</button>
                    <button class="cb-btn cb-btn-outline" type="button" id="btnTestarIA"><i class="bi bi-play-circle"></i> Testar</button>
                </div>
            </form>
            <div id="iaSugestoes" class="cb-sugestoes"></div>
            <input type="text" id="iaTestePergunta" class="cb-mt cb-w100" placeholder="Pergunta de teste (opcional)">
            <div id="iaTesteSaida" class="cb-mt"></div>
            <p class="cb-muted cb-mt"><i class="bi bi-lock"></i> A chave fica em <code>database/ai.json</code> no servidor (nunca vai para o repositório). Também pelo chat: <code>!config ia</code>.</p>
        </div>
    </div>

    <div class="cb-card">
        <div class="cb-card-head"><i class="bi bi-sliders"></i>Configurações do bot</div>
        <div class="cb-scroll-x">
            <table class="cb-table" id="tabelaSettings">
                <thead><tr><th>Chave</th><th>Tipo</th><th>Descrição</th><th>Valor</th><th class="cb-th-end">Ações</th></tr></thead>
                <tbody></tbody>
            </table>
        </div>
    </div>

    <!-- Painel de edição (abre por baixo, único na página) -->
    <div class="cb-panel" id="cbPanelEditar" hidden>
        <div class="cb-panel-card">
            <div class="cb-panel-head">
                <strong><i class="bi bi-pencil-square"></i> Editar configuração</strong>
                <button class="cb-iconbtn" id="cbPanelFechar" type="button" aria-label="Fechar">&times;</button>
            </div>
            <form id="cbFormEdit">
                <label class="cb-label">Chave</label>
                <input type="text" id="editChave" readonly>
                <label class="cb-label cb-mt">Novo valor</label>
                <input type="text" id="editValor" autocomplete="off" required>
                <button class="cb-btn cb-btn-primary cb-w100 cb-mt" type="submit"><i class="bi bi-save"></i> Guardar</button>
            </form>
            <p class="cb-muted">Segredos ficam em <code>database/config.json</code> no servidor.</p>
        </div>
    </div>`;
}

function pageLogs() {
    return `
    <div class="cb-card">
        <div class="cb-card-head cb-head-tools">
            <span><i class="bi bi-journal-text"></i> Eventos recentes</span>
            <select id="filtroNivel" class="cb-select" aria-label="Filtrar por nível">
                <option value="">Todos os níveis</option>
                <option value="info">info</option>
                <option value="success">success</option>
                <option value="warning">warning</option>
                <option value="error">error</option>
            </select>
            <span class="cb-muted cb-ml-auto" id="logsContagem">—</span>
        </div>
        <div class="cb-scroll-x">
            <table class="cb-table" id="tabelaLogs">
                <thead><tr><th>Hora</th><th>Nível</th><th>Mensagem</th></tr></thead>
                <tbody></tbody>
            </table>
        </div>
    </div>
    <p class="cb-note"><i class="bi bi-arrow-repeat"></i> Atualiza automaticamente a cada 10 segundos. Últimos 250 eventos.</p>`;
}

function pageSobre() {
    const ano = new Date().getFullYear();
    return `
    <div class="cb-card cb-sobre-hero">
        <img src="/assets/logo.jpg" alt="CarsaiBot" class="cb-sobre-logo">
        <div>
            <h2>CarsaiBot</h2>
            <p class="cb-muted">Bot profissional para WhatsApp desenvolvido pela <strong>CarsaiDev</strong> em Moçambique,
            parte do ecossistema <strong>Carsai Mozambique (CarsaiMz)</strong>. Construído com Baileys + Node.js — modular,
            rápido e seguro, sem WhatsApp Business API nem servidores pagos.</p>
            <p class="cb-muted">Versão <strong>v${VERSAO}</strong> — consulte o <code>CHANGELOG.md</code> no repositório para o histórico completo de atualizações.</p>
        </div>
    </div>

    <div class="cb-cards-grid">
        <div class="cb-card"><div class="cb-card-body">
            <h3><i class="bi bi-stars"></i> Inteligência Artificial</h3>
            <p>IA integrada com fallback gratuito, multi-provedor (Gemini, GPT, OpenRouter, FreeLLMAPI, Z.ai), troca automática em falhas e configuração pelo chat (<code>!config ia</code>) ou nesta página (Configurações).</p>
        </div></div>
        <div class="cb-card"><div class="cb-card-body">
            <h3><i class="bi bi-people"></i> Gestão de grupos</h3>
            <p>Abrir/fechar, adicionar/remover, promover/rebaixar, anti-link, boas-vindas (ligáveis no site) e proteções. Desde a v0.3.0 o bot <strong>só responde em grupos aprovados pelo dono</strong> — aprovação pelo chat (<code>!aprovargrupo</code>) ou pela página <strong>Grupos</strong> aqui do painel.</p>
        </div></div>
        <div class="cb-card"><div class="cb-card-body">
            <h3><i class="bi bi-phone"></i> Multi-contas (multi-device)</h3>
            <p>Ligue vários números ao bot: cada conta tem sessão própria no mesmo processo. Gerencie por <code>!contas</code> no chat ou pela página <strong>Números &amp; contas</strong> — código de pareamento pelo número, QR opcional.</p>
        </div></div>
        <div class="cb-card"><div class="cb-card-body">
            <h3><i class="bi bi-hourglass-split"></i> Aluguel e duração de sessão</h3>
            <p>Alugue o bot por horas ou dias: <code>!alugar 2588xxxxxxx 7d</code> (ou <code>1h</code>, <code>teste</code> = 30 min; sem período fica indeterminado). No fim do tempo a sessão é encerrada e só o dono reativa — <code>!contas renovar</code> ou botão <strong>Renovar</strong> aqui no painel.</p>
        </div></div>
        <div class="cb-card"><div class="cb-card-body">
            <h3><i class="bi bi-moon-stars"></i> Fé e religião</h3>
            <p>Alcorão em árabe e português (!alcorao), hadiths autênticos (!hadith), horários de oração (!salat), calendário Hijri (!hijri) e direção da Meca (!qibla) — além da Bíblia completa (!biblia, !versiculo, !salmo, !devocional).</p>
        </div></div>
        <div class="cb-card"><div class="cb-card-body">
            <h3><i class="bi bi-download"></i> Downloads</h3>
            <p>YouTube (MP3/MP4), TikTok, Instagram, Facebook, Spotify, MediaFire, Mega, Google Drive e mais.</p>
        </div></div>
        <div class="cb-card"><div class="cb-card-body">
            <h3><i class="bi bi-broadcast-pin"></i> Canais e comunidades</h3>
            <p>Lê e responde apenas nos canais (newsletters) registados pelo dono, regista canais por link/encaminhada e publica pelo dono (!postcanal, !canalid).</p>
        </div></div>
        <div class="cb-card"><div class="cb-card-body">
            <h3><i class="bi bi-shield-check"></i> Anti-ban e sessão segura</h3>
            <p>Fila de envio com atraso de 5–10s e "Digitando...", limites anti-spam, reconexão com backoff. A sessão sobrevive a reinícios e deploys — só é limpa quando o número é desvinculado no WhatsApp (loggedOut) ou quando o dono pede.</p>
        </div></div>
        <div class="cb-card"><div class="cb-card-body">
            <h3><i class="bi bi-tools"></i> Utilidades e diversão</h3>
            <p>Calculadora, câmbio, cripto, clima, ciência/espaço, esportes, saúde, livros (!livro), universidades, tradução, figurinhas, TTS, jogos, lembretes, QR code, APIs públicas e muito mais — 200+ comandos em 15 categorias (página <strong>Comandos</strong>).</p>
        </div></div>
    </div>

    <div class="cb-grid-2">
        <div class="cb-card">
            <div class="cb-card-head"><i class="bi bi-link-45deg"></i>Links oficiais</div>
            <div class="cb-card-body">
                <table class="cb-table">
                    <tbody>
                        <tr><td>Site oficial</td><td class="cb-num"><a href="https://carsaimz.vercel.app" target="_blank" rel="noopener">carsaimz.vercel.app</a></td></tr>
                        <tr><td>Hub CarsaiDev</td><td class="cb-num"><a href="https://carsaidev.vercel.app" target="_blank" rel="noopener">carsaidev.vercel.app</a></td></tr>
                        <tr><td>Repositório</td><td class="cb-num"><a href="https://github.com/carsaimz/carsaibot" target="_blank" rel="noopener">github.com/carsaimz/carsaibot</a></td></tr>
                    </tbody>
                </table>
            </div>
        </div>
        <div class="cb-card">
            <div class="cb-card-head"><i class="bi bi-heart"></i>Apoie o projeto</div>
            <div class="cb-card-body">
                <table class="cb-table">
                    <tbody>
                        <tr><td>e-Mola</td><td class="cb-num">874 512 581 — Carimo</td></tr>
                        <tr><td>M-Pesa</td><td class="cb-num">847 545 020 — CARIMO</td></tr>
                        <tr><td>m-Kesh</td><td class="cb-num">835 020 143 — Carimo</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <div class="cb-card">
        <div class="cb-card-head"><i class="bi bi-book"></i>Documentação completa</div>
        <div class="cb-card-body">
            <p>A documentação detalhada vive nos arquivos do repositório:</p>
            <table class="cb-table">
                <tbody>
                    <tr><td><code>README.md</code></td><td>visão geral e instalação rápida</td></tr>
                    <tr><td><code>DOCUMENTATION.md</code></td><td>manual completo (instalação, configuração, aluguel, painel, solução de problemas)</td></tr>
                    <tr><td><code>ABOUT.md</code></td><td>apresentação detalhada do bot</td></tr>
                    <tr><td><code>CHANGELOG.md</code></td><td>histórico de versões (a versão incrementa a cada atualização)</td></tr>
                </tbody>
            </table>
        </div>
    </div>

    <p class="cb-note"><i class="bi bi-whatsapp"></i> No WhatsApp, o comando <code>!about</code> (ou <code>!sobre</code>) mostra uma apresentação compacta com dados ao vivo.</p>
    <p class="cb-muted cb-center">CarsaiDev © ${ano} — feito com dedicação em Moçambique</p>`;
}

module.exports = {
    esc,
    shell,
    pages: {
        home: () => shell({ page: 'home', title: 'Visão geral', body: pageHome(), charts: true }),
        contas: () => shell({ page: 'contas', title: 'Números & contas', body: pageContas() }),
        comandos: () => shell({ page: 'comandos', title: 'Comandos', body: pageComandos() }),
        canais: () => shell({ page: 'canais', title: 'Canais', body: pageCanais() }),
        grupos: () => shell({ page: 'grupos', title: 'Grupos (aprovação)', body: pageGrupos() }),
        donos: (padrao) => shell({ page: 'donos', title: 'Donos', body: pageDonos(padrao) }),
        config: () => shell({ page: 'config', title: 'Configurações', body: pageConfig() }),
        logs: () => shell({ page: 'logs', title: 'Logs', body: pageLogs() }),
        sobre: () => shell({ page: 'sobre', title: 'Sobre o bot', body: pageSobre() }),
    },
};

/* CarsaiBot — CarsaiDev */
