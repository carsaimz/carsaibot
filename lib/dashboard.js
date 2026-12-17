/**
 * lib/dashboard.js - Painel web (dashboard + analytics) do CarsaiBot (cbot)
 *
 * Inicia automaticamente junto com o bot, no MESMO processo/plataforma:
 *  - Porta: variável de ambiente PORT (padrão 3000) — na plataforma
 *    freesrv/wispbyte o subdomínio https://carsaibot.freesrv.com aponta
 *    diretamente para esta porta.
 *  - Autenticação por senha (env DASH_PASSWORD, padrão "carsaidev").
 *  - Analytics: mensagens por hora, comandos mais usados, tipos de conversa.
 *  - Pareamento: mostra o QR do WhatsApp no navegador.
 *  - Registo de eventos ao vivo e botão de reiniciar.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const config = require('../configuration');
const stats = require('./stats');
const botstate = require('./botstate');
const owners = require('./owners');
const channels = require('./channels');
const { colors } = require('./utils');

const PUBLIC_DIR = path.join(__dirname, 'dashboard-public');

// Token de sessão derivado da senha (estável durante a vida do processo)
function sessionToken() {
    return crypto
        .createHash('sha256')
        .update(`carsai|${config.dashboard.password}|${config.versao}`)
        .digest('hex')
        .slice(0, 40);
}

function isAuthorized(req) {
    const token = sessionToken();
    const header = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (header === token) return true;
    const cookies = String(req.headers.cookie || '').split(';');
    for (const c of cookies) {
        const [k, v] = c.trim().split('=');
        if (k === 'carsai_token' && v === token) return true;
    }
    return false;
}

function startDashboard() {
    const app = express();
    app.disable('x-powered-by');
    app.use(express.json({ limit: '256kb' }));

    const auth = (req, res, next) =>
        isAuthorized(req) ? next() : res.status(401).json({ erro: 'não autorizado' });

    // ---------- Health check (sem autenticação; usado pela plataforma) ----------
    app.get('/health', (req, res) => {
        res.json({ ok: true, bot: config.botName, versao: config.versao, uptime: Math.floor(process.uptime()) });
    });

    // ---------- Autenticação ----------
    app.post('/api/login', (req, res) => {
        const { senha } = req.body || {};
        if (senha !== config.dashboard.password) {
            stats.pushLog('warning', 'Painel: tentativa de login com senha incorreta');
            return res.status(401).json({ erro: 'Senha incorreta' });
        }
        const token = sessionToken();
        res.setHeader('Set-Cookie', `carsai_token=${token}; HttpOnly; SameSite=Lax; Max-Age=604800; Path=/`);
        res.json({ ok: true, token });
    });

    app.post('/api/logout', auth, (req, res) => {
        res.setHeader('Set-Cookie', 'carsai_token=; HttpOnly; SameSite=Lax; Max-Age=0; Path=/');
        res.json({ ok: true });
    });

    // ---------- API ----------
    app.get('/api/status', auth, (req, res) => {
        res.json({
            bot: botstate.getBotState(),
            versao: config.versao,
            painel: { url: config.dashboard.publicUrl },
            links: { site: config.siteOficial, hub: config.siteSecundario },
        });
    });

    app.get('/api/stats', auth, async (req, res) => {
        try {
            res.json(await stats.getSnapshot());
        } catch (e) {
            res.status(500).json({ erro: e.message });
        }
    });

    app.get('/api/logs', auth, (req, res) => {
        res.json({ logs: stats.getLogs(150) });
    });

    app.get('/api/commands', auth, (req, res) => {
        res.json({ commands: stats.listCommandsSafe() });
    });

    app.get('/api/config', auth, (req, res) => {
        res.json({
            botName: config.botName,
            versao: config.versao,
            prefix: config.prefix,
            timezone: config.timezone,
            delaySegundos: `${(config.messageDelay / 1000).toFixed(1)}–${((config.messageDelay + config.messageJitter) / 1000).toFixed(1)}`,
            simulateTyping: config.simulateTyping,
            requireBotAdminInGroups: config.requireBotAdminInGroups,
            allowNewsletters: config.allowNewsletters,
            dono: owners.getOwners().map(n => `${n.slice(0, 5)}***${n.slice(-2)}`),
            donosTotal: owners.getOwners().length,
            canaisRegistados: channels.lerCanais().length,
            support: config.pagamentos,
            links: {
                site: config.siteOficial,
                hub: config.siteSecundario,
                painel: config.dashboard.publicUrl,
                repo: config.repoOficial,
            },
        });
    });

    app.post('/api/restart', auth, (req, res) => {
        stats.pushLog('info', 'Painel: reinício do bot solicitado');
        setTimeout(() => process.exit(0), 400); // a plataforma reinicia o processo
        res.json({ ok: true });
    });

    // ---------- Frontend ----------
    app.use(express.static(PUBLIC_DIR));
    app.get('/', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));

    const port = config.dashboard.port;
    const server = app.listen(port, '0.0.0.0', () => {
        stats.pushLog('info', `Painel web ativo em 0.0.0.0:${port} -> ${config.dashboard.publicUrl}`);
        console.log(colors.success(`[PAINEL] Dashboard ativo em 0.0.0.0:${port} (bind em todas as interfaces) -> ${config.dashboard.publicUrl}`));
    });
    server.on('error', (err) => {
        console.log(colors.error(`[PAINEL] Falha ao iniciar (${err.message}). O bot continua a funcionar.`));
    });
    return server;
}

module.exports = { startDashboard };

/* CarsaiBot - cbot - carsai - CarsaiDev */
