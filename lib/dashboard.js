/**
 * lib/dashboard.js - Painel web (dashboard + analytics) do CarsaiBot
 *
 * Inicia automaticamente junto com o bot, no MESMO processo/plataforma:
 *  - Porta: PORT -> SERVER_PORT -> DASH_PORT -> 8080 (ver configuration.js).
 *    Na plataforma freesrv/wispbyte o subdomínio https://carsaibot.freesrv.com
 *    aponta diretamente para esta porta; no Termux/PC é http://localhost:<porta>.
 *  - Autenticação por senha (env DASH_PASSWORD, padrão "carsaidev").
 *  - Páginas renderizadas NO SERVIDOR por lib/dashboard-site.js (sem duplicação).
 *  - Analytics: mensagens por hora, comandos mais usados, tipos de conversa.
 *  - Pareamento: QR e código de 8 dígitos direto no navegador.
 *  - Registo de eventos ao vivo e botão de reiniciar.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const config = require('../configuration');
const stats = require('./stats');
const botstate = require('./botstate');
const botctl = require('./botctl');
const owners = require('./owners');
const channels = require('./channels');
const runtimeConfig = require('./runtimeconfig');
const accounts = require('./accounts');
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
    const requireCustomDashboardPassword = (req, res, next) => {
        if (config.dashboard.password === 'carsaidev') {
            return res.status(403).json({ erro: 'Altere a senha padrão do painel antes de gerir donos.' });
        }
        next();
    };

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
            painel: { url: config.dashboard.publicUrl || `http://localhost:${config.dashboard.port}` },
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
        let commands = stats.listCommandsSafe();
        // Fallback: antes do bot registar os comandos (ou em modo só-painel),
        // lê a pasta commands/ diretamente para o site nunca ficar vazio.
        if (!Array.isArray(commands) || commands.length === 0) {
            try {
                const dir = path.join(__dirname, '..', 'commands');
                const vistos = new Set();
                commands = fs.readdirSync(dir)
                    .filter(f => f.endsWith('.js') && !f.startsWith('_'))
                    .map(f => {
                        try {
                            delete require.cache[require.resolve(path.join(dir, f))];
                            const c = require(path.join(dir, f));
                            if (!c?.nome || vistos.has(c.nome)) return null;
                            vistos.add(c.nome);
                            return {
                                nome: c.nome,
                                descricao: c.descricao || '',
                                categoria: c.categoria || 'geral',
                                aliases: Array.isArray(c.aliases) ? c.aliases : [],
                            };
                        } catch (_) { return null; }
                    })
                    .filter(Boolean);
            } catch (_) { commands = []; }
        }
        res.json({ commands });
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
            botNumber: config.botNumber ? `${String(config.botNumber).slice(0, 4)}***${String(config.botNumber).slice(-2)}` : '',
            support: config.pagamentos,
            links: {
                site: config.siteOficial,
                hub: config.siteSecundario,
                painel: config.dashboard.publicUrl || `http://localhost:${config.dashboard.port}`,
                repo: config.repoOficial,
            },
        });
    });

    app.get('/api/channels', auth, (req, res) => {
        res.json({ channels: channels.lerCanais() });
    });

    app.post('/api/channels', auth, (req, res) => {
        const result = channels.addCanal(req.body?.jid);
        if (!result.ok) return res.status(400).json({ erro: result.motivo });
        stats.pushLog('success', 'Painel: canal registado');
        res.status(201).json({ channels: result.canais });
    });

    app.delete('/api/channels', auth, (req, res) => {
        const jid = String(req.body?.jid || '').trim();
        if (!jid) return res.status(400).json({ erro: 'JID do canal obrigatório' });
        const result = channels.removeCanal(jid);
        if (!result.ok) return res.status(404).json({ erro: result.motivo });
        stats.pushLog('info', 'Painel: canal removido');
        res.json({ channels: channels.lerCanais() });
    });

    // ---------- Grupos (aprovação — v0.3.0) ----------
    // O bot só responde em grupos APROVADOS. Esta API lista os grupos em que
    // o bot é membro (groupFetchAllParticipating) cruzados com o registo de
    // aprovação, e permite aprovar/desaprovar/remover registos daqui.
    const groups = require('./groups');

    app.get('/api/groups', auth, async (req, res) => {
        try {
            const socks = ['main', ...accounts.listarAtivas().map((c) => c.id)]
                .map((id) => botstate.getSocket(id))
                .filter(Boolean);
            const sockPrincipal = socks[0] || null;

            let participantes = [];
            if (sockPrincipal) {
                try {
                    const todos = await sockPrincipal.groupFetchAllParticipating();
                    participantes = Object.values(todos || {});
                } catch (_) { /* socket ainda a ligar */ }
            }

            const registos = groups.listar();
            const porJid = new Map();
            for (const g of participantes) {
                porJid.set(g.id, {
                    jid: g.id,
                    nome: g.subject || '',
                    membros: g.participants?.length || g.size || null,
                    aprovado: registos.some((r) => r.jid === g.id && r.aprovado),
                    botEhMembro: true,
                });
            }
            for (const r of registos) {
                if (!porJid.has(r.jid)) {
                    porJid.set(r.jid, {
                        jid: r.jid,
                        nome: r.nome || '',
                        membros: r.membros || null,
                        aprovado: !!r.aprovado,
                        botEhMembro: false,
                        aprovadoPor: r.aprovadoPor || '',
                        aprovadoEm: r.aprovadoEm || null,
                    });
                } else {
                    const item = porJid.get(r.jid);
                    item.aprovadoPor = r.aprovadoPor || '';
                    item.aprovadoEm = r.aprovadoEm || null;
                }
            }

            const grupos = [...porJid.values()];
            res.json({
                grupos,
                total: grupos.length,
                aprovados: grupos.filter((g) => g.aprovado).length,
                requireGroupApproval: config.requireGroupApproval !== false,
                socketDisponivel: !!sockPrincipal,
            });
        } catch (e) {
            res.status(500).json({ erro: e.message });
        }
    });

    app.post('/api/groups', auth, (req, res) => {
        const acao = String(req.body?.acao || '').toLowerCase();
        const jid = String(req.body?.jid || '').trim();
        if (!jid) return res.status(400).json({ erro: 'JID do grupo obrigatório' });

        if (acao === 'aprovar') {
            const result = groups.aprovar(jid, { nome: String(req.body?.nome || ''), por: 'painel' });
            if (!result.ok) return res.status(400).json({ erro: result.motivo });
            stats.pushLog('success', `Painel: grupo aprovado (${result.grupo.nome || jid})`);
            return res.status(201).json({ ok: true, grupo: result.grupo });
        }
        if (acao === 'desaprovar') {
            const result = groups.desaprovar(jid);
            if (!result.ok) return res.status(400).json({ erro: result.motivo });
            stats.pushLog('warning', `Painel: aprovação retirada do grupo (${jid})`);
            return res.json({ ok: true, grupo: result.grupo });
        }
        if (acao === 'remover') {
            const result = groups.remover(jid);
            if (!result.ok) return res.status(400).json({ erro: result.motivo });
            stats.pushLog('info', `Painel: registo do grupo removido (${jid})`);
            return res.json({ ok: true });
        }
        return res.status(400).json({ erro: 'Ação inválida (use aprovar, desaprovar ou remover)' });
    });

    app.get('/api/owners', auth, requireCustomDashboardPassword, (req, res) => {
        const defaults = new Set(owners.donosPadrao());
        res.json({
            owners: owners.getOwners().map(number => ({ number, isDefault: defaults.has(number) })),
        });
    });

    app.post('/api/owners', auth, requireCustomDashboardPassword, (req, res) => {
        const result = owners.addOwner(req.body?.number);
        if (!result.ok) return res.status(400).json({ erro: result.motivo });
        stats.pushLog('warning', 'Painel: dono adicionado');
        res.status(201).json({
            owners: result.donos.map(number => ({ number, isDefault: owners.donosPadrao().includes(number) })),
        });
    });

    app.delete('/api/owners', auth, requireCustomDashboardPassword, (req, res) => {
        const number = String(req.body?.number || '').replace(/\D/g, '');
        if (!number) return res.status(400).json({ erro: 'Número do dono obrigatório' });
        const result = owners.removeOwner(number);
        if (!result.ok) return res.status(400).json({ erro: result.motivo });
        stats.pushLog('warning', 'Painel: dono removido');
        res.json({
            owners: result.donos.map(owner => ({ number: owner, isDefault: owners.donosPadrao().includes(owner) })),
        });
    });

    app.get('/api/settings', auth, (req, res) => {
        res.json({ settings: runtimeConfig.listar() });
    });

    app.post('/api/settings', auth, (req, res) => {
        const key = String(req.body?.key || '');
        const value = req.body?.value;
        if (typeof value !== 'string' || !value.trim()) {
            return res.status(400).json({ erro: 'Informe um valor válido' });
        }
        const result = runtimeConfig.definir(key, value);
        if (!result.ok) return res.status(400).json({ erro: result.motivo });
        stats.pushLog('info', `Painel: configuração "${key}" atualizada`);
        res.json({ settings: runtimeConfig.listar(), restartRequired: result.precisaReinicioPainel });
    });

    app.delete('/api/settings', auth, (req, res) => {
        const key = String(req.body?.key || '');
        if (!key) return res.status(400).json({ erro: 'Chave de configuração obrigatória' });
        const result = runtimeConfig.redefinir(key);
        if (!result.ok) return res.status(400).json({ erro: result.motivo });
        stats.pushLog('info', `Painel: configuração "${key}" reposta ao padrão`);
        res.json({ settings: runtimeConfig.listar() });
    });

    // ---------- IA (multi-provedor) ----------
    app.get('/api/ai', auth, (req, res) => {
        try {
            const st = require('./ai').statusTexto();
            res.json({
                provedor: st.provedor,
                nome: st.nome,
                modelo: st.modelo,
                chave: st.chave,
                baseUrl: st.baseUrl,
                precisaChave: st.precisaChave,
                provedores: Object.entries(require('./ai').PROVEDORES).map(([id, p]) => ({
                    id,
                    nome: p.nome,
                    precisaChave: !!p.chaveNecessaria,
                    modeloPadrao: p.modeloPadrao || '',
                    modelosSugeridos: p.modelosSugeridos || [],
                })),
            });
        } catch (e) {
            res.status(500).json({ erro: e.message });
        }
    });

    app.post('/api/ai', auth, (req, res) => {
        const { campo, valor } = req.body || {};
        const camposValidos = ['provedor', 'modelo', 'chave', 'baseUrl'];
        if (!camposValidos.includes(campo)) {
            return res.status(400).json({ erro: `Campo inválido (use: ${camposValidos.join(', ')})` });
        }
        if (campo === 'provedor' && !require('./ai').PROVEDORES[String(valor)]) {
            return res.status(400).json({ erro: 'Provedor desconhecido' });
        }
        if (campo === 'baseUrl' && valor && !/^https?:\/\//.test(String(valor))) {
            return res.status(400).json({ erro: 'BaseUrl deve começar com http(s)://' });
        }
        const r = require('./ai').definir(campo, String(valor || ''));
        if (!r.ok) return res.status(400).json({ erro: r.motivo });
        stats.pushLog('info', `Painel: IA "${campo}" atualizada`);
        res.json({ ok: true, ai: require('./ai').statusTexto() });
    });

    app.post('/api/ai/test', auth, async (req, res) => {
        const pergunta = String(req.body?.pergunta || 'Diz "olá" em uma frase.');
        try {
            const r = await require('./ai').ask(pergunta);
            stats.pushLog('info', `Painel: teste de IA OK (${r.provedor})`);
            res.json({ ok: true, provedor: r.provedor, modelo: r.modelo, resposta: r.texto.slice(0, 800), usadoFallback: r.usadoFallback });
        } catch (e) {
            stats.pushLog('warning', `Painel: teste de IA falhou: ${e.message.slice(0, 120)}`);
            res.status(502).json({ ok: false, erro: e.message.slice(0, 800) });
        }
    });

    app.post('/api/restart', auth, (req, res) => {
        stats.pushLog('info', 'Painel: reinício do bot solicitado');
        botctl.restart();
        res.json({ ok: true });
    });

    // ---------- Conectar número (pareamento via painel) ----------
    // QR SÓ QUANDO PEDIDO: nada de QR girando sozinho — o dono clica
    // "Gerar QR" e o QR aparece (instantâneo se o servidor já mandou um;
    // senão chega em segundos). O caminho recomendado é o CÓDIGO.
    app.post('/api/connect/qr', auth, (req, res) => {
        const estado = botstate.getAccountState('main');
        botstate.pedirQr(estado, true);
        stats.pushLog('info', 'Painel: QR solicitado para a conta principal');
        res.json({ ok: true, info: 'O QR aparece em alguns segundos nesta página (em "Estado da conexão").' });
    });

    app.delete('/api/connect/qr', auth, (req, res) => {
        botstate.pedirQr(botstate.getAccountState('main'), false);
        res.json({ ok: true });
    });

    // Pedir código de pareamento de 8 dígitos para um número informado no site.
    app.post('/api/connect/pairing', auth, (req, res) => {
        const numero = String(req.body?.number || '').replace(/[^0-9]/g, '');
        if (numero.length < 10 || numero.length > 15) {
            return res.status(400).json({ erro: 'Número inválido — use formato internacional só com dígitos (ex: 258840000000).' });
        }
        const sock = botstate.getSocket();
        if (!sock || typeof sock.requestPairingCode !== 'function') {
            return res.status(503).json({ erro: 'O socket do WhatsApp ainda não está pronto. Aguarde alguns segundos e tente de novo.' });
        }
        (async () => {
            const code = await sock.requestPairingCode(numero);
            const formatted = code && code.length >= 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
            botstate.setPairingCode(formatted || '');
            stats.pushLog('success', `Painel: código de pareamento emitido para ****${numero.slice(-4)}`);
        })().catch((e) => {
            botstate.setPairingCode(null, e.message);
            stats.pushLog('warning', `Painel: falha ao pedir código de pareamento: ${e.message}`);
        });
        res.json({ ok: true, info: 'O código aparece em alguns segundos nesta página (em "Estado da conexão").' });
    });

    // Desconectar o número atual, limpar a sessão e reiniciar (novo pareamento)
    app.post('/api/connect/logout', auth, (req, res) => {
        stats.pushLog('warning', 'Painel: limpeza de sessão solicitada — bot vai reiniciar para novo pareamento');
        const r = botctl.wipeSession();
        res.json({ ok: true, ...(r && typeof r === 'object' ? r : {}) });
    });

    // ---------- MULTI-CONTA (adicionar/gerir números pelo painel) ----------
    /** Espera o código de pareamento aparecer no estado da conta (polling). */
    async function esperarCodigo(estado, timeoutMs = 12000) {
        const inicio = Date.now();
        while (Date.now() - inicio < timeoutMs) {
            if (estado?.pairingCode) return estado.pairingCode;
            if (estado?.pairingError) return null;
            await new Promise(r => setTimeout(r, 500));
        }
        return estado?.pairingCode || null;
    }

    /** Junta o registo em disco com o estado runtime de cada conta. */
    function contasComEstado() {
        const registadas = accounts.listar();
        const estados = new Map(botstate.listarEstados().map(e => [e.id, e]));
        const principal = estados.get('main');
        const lista = [{
            id: 'main',
            numero: principal?.numero || principal?.user?.id?.split(':')[0] || '',
            label: 'Principal',
            status: principal?.status || 'iniciando',
            conectado: principal?.status === 'conectado',
            user: principal?.user || null,
            qrDataUrl: principal?.qrDataUrl || null,
            pedirQr: !!principal?.pedirQr,
            pairingCode: principal?.pairingCode || null,
            pairingError: principal?.pairingError || null,
            connectedAt: principal?.connectedAt || null,
            lastError: principal?.lastError || null,
        }];
        for (const c of registadas) {
            const est = estados.get(c.id);
            lista.push({
                id: c.id,
                numero: est?.numero || c.numero,
                label: c.label || '',
                status: est?.status || (c.expirada ? 'expirada' : 'parada'),
                conectado: est?.status === 'conectado',
                user: est?.user || null,
                qrDataUrl: est?.qrDataUrl || null,
                pedirQr: !!est?.pedirQr,
                pairingCode: est?.pairingCode || null,
                pairingError: est?.pairingError || null,
                connectedAt: est?.connectedAt || null,
                lastError: est?.lastError || null,
                createdAt: c.createdAt,
                // Aluguel / duração
                plano: c.plano || 'indeterminado',
                expiraEm: c.expiraEm || null,
                restante: accounts.formatarRestante(c.expiraEm),
                expirada: !!c.expirada,
                alugadoPor: c.alugadoPor || null,
            });
        }
        return lista;
    }

    app.get('/api/accounts', auth, (req, res) => {
        res.json({ contas: contasComEstado(), limiteSugestao: 6 });
    });

    // Adicionar conta nova: grava + inicia socket + pede código de pareamento
    // (aceita DURAÇÃO/aluguel: periodo "7d", "1h", "teste"...)
    app.post('/api/accounts', auth, async (req, res) => {
        const numero = String(req.body?.number || '').replace(/[^0-9]/g, '');
        if (numero.length < 10 || numero.length > 15) {
            return res.status(400).json({ erro: 'Número inválido — use formato internacional só com dígitos (ex: 258840000000).' });
        }
        const periodo = String(req.body?.periodo || '').trim();
        const r = accounts.adicionar(numero, String(req.body?.label || ''), 'painel', periodo);
        if (!r.ok) return res.status(400).json({ erro: r.motivo });
        stats.pushLog('success', `Painel: conta extra adicionada (****${numero.slice(-4)}${periodo ? `, período ${periodo}` : ''}) — a pedir código de pareamento`);
        // O driver runtime (index.js) inicia a conta e pede o código;
        // esperamos alguns segundos para já devolver o código na resposta.
        accounts.iniciarConta(r.conta.id);
        const estado = botstate.getAccountState(r.conta.id);
        const codigo = await esperarCodigo(estado, 12000);
        res.status(201).json({
            ok: true,
            conta: r.conta,
            codigo: codigo || null,
            erro: estado?.pairingError || (codigo ? null : 'código não chegou a tempo — use "Pedir código" no cartão'),
            contas: contasComEstado(),
        });
    });

    // Pedir código de pareamento para uma conta específica: reinicia o
    // socket dela (mesmo que esteja "aguardando"/caído) e devolve o código.
    app.post('/api/accounts/:id/pairing', auth, async (req, res) => {
        const id = req.params.id === 'main' ? 'main' : accounts.obter(req.params.id)?.id;
        if (!id) return res.status(404).json({ erro: 'Conta não encontrada' });
        if (id !== 'main' && accounts.obter(id)?.expirada) {
            const num = accounts.obter(id).numero;
            return res.status(400).json({ erro: `O aluguel/duração desta conta expirou — use Renovar (ou !contas renovar ${num} <período>) para reativar.` });
        }
        const numero = String(req.body?.number || '').replace(/[^0-9]/g, '');
        if (numero.length < 10 || numero.length > 15) {
            return res.status(400).json({ erro: 'Número inválido — use formato internacional só com dígitos.' });
        }
        const r = await accounts.parearConta(id, numero);
        if (!r.ok) {
            stats.pushLog('warning', `Painel: falha ao pedir código para a conta ${id}: ${r.motivo || r.erro || '?'}`);
            return res.status(400).json({ erro: r.motivo || r.erro || 'Falha ao pedir o código de pareamento.' });
        }
        stats.pushLog('success', `Painel: código de pareamento emitido para a conta ${id}`);
        res.json({ ok: true, codigo: r.codigo, contas: contasComEstado() });
    });

    // Gerar QR de UMA conta (só quando o dono clica — nunca automático)
    app.post('/api/accounts/:id/qr', auth, (req, res) => {
        const id = req.params.id === 'main' ? 'main' : accounts.obter(req.params.id)?.id;
        if (!id) return res.status(404).json({ erro: 'Conta não encontrada' });
        const estadoConta = botstate.getAccountState(id);
        botstate.pedirQr(estadoConta, true);
        stats.pushLog('info', `Painel: QR solicitado para a conta ${id}`);
        res.json({ ok: true, info: 'O QR aparece no cartão desta conta em segundos.' });
    });

    // Fechar o QR de uma conta (só esconde; o pareamento continua disponível)
    app.delete('/api/accounts/:id/qr', auth, (req, res) => {
        const id = req.params.id === 'main' ? 'main' : accounts.obter(req.params.id)?.id;
        if (!id) return res.status(404).json({ erro: 'Conta não encontrada' });
        botstate.pedirQr(botstate.getAccountState(id), false);
        res.json({ ok: true });
    });

    // Limpar a sessão de uma conta (novo pareamento)
    app.post('/api/accounts/:id/wipe', auth, (req, res) => {
        const id = req.params.id === 'main' ? 'main' : accounts.obter(req.params.id)?.id;
        if (!id) return res.status(404).json({ erro: 'Conta não encontrada' });
        stats.pushLog('warning', `Painel: limpeza de sessão da conta ${id} solicitada`);
        const r = accounts.limparSessaoConta(id);
        res.json({ ok: !!(r && r.ok), ...(r && typeof r === 'object' ? r : {}) });
    });

    // Reconectar uma conta sem limpar a sessão (contas expiradas: use renovar)
    app.post('/api/accounts/:id/restart', auth, (req, res) => {
        const id = req.params.id === 'main' ? 'main' : accounts.obter(req.params.id)?.id;
        if (!id) return res.status(404).json({ erro: 'Conta não encontrada' });
        const conta = accounts.obter(id);
        if (conta?.expirada) {
            return res.status(400).json({ erro: 'O aluguel/duração desta conta expirou — use Renovar para reativar.' });
        }
        stats.pushLog('info', `Painel: reconexão da conta ${id} solicitada`);
        accounts.iniciarConta(id);
        res.json({ ok: true });
    });

    // Renovar/alterar a duração de uma conta (aluguel) e religar
    app.post('/api/accounts/:id/renovar', auth, async (req, res) => {
        const id = req.params.id === 'main'
            ? null
            : (accounts.obter(req.params.id)?.id || null);
        if (!id) return res.status(400).json({ erro: 'O aluguel aplica-se a contas extra (a principal é permanente).' });
        const periodo = String(req.body?.periodo || '').trim();
        const r = await accounts.renovarConta(id, periodo);
        if (!r.ok) return res.status(400).json({ erro: r.motivo });
        stats.pushLog('success', `Painel: duração da conta ${id} renovada (${r.conta.plano})`);
        res.json({ ok: true, conta: r.conta, restante: r.restante, contas: contasComEstado() });
    });

    // Remover uma conta extra (principal não pode ser removida)
    app.delete('/api/accounts/:id', auth, (req, res) => {
        if (req.params.id === 'main') {
            return res.status(400).json({ erro: 'A conta principal não pode ser removida — apenas limpar a sessão.' });
        }
        const r = accounts.remover(req.params.id);
        if (!r.ok) return res.status(400).json({ erro: r.motivo });
        accounts.pararConta(r.conta.id);
        stats.pushLog('warning', `Painel: conta ${r.conta.id} removida`);
        res.json({ ok: true, contas: contasComEstado() });
    });

    // ---------- Frontend (páginas renderizadas no SERVIDOR — sem duplicação) ----------
    // Cada rota devolve HTML completo gerado por lib/dashboard-site.js.
    // Assets estáticos servidos explicitamente (nada de listagem de diretório).
    // Páginas SEMPRE sem cache: o navegador nunca mostra HTML/JS antigo depois
    // de uma atualização do bot (evita erros de versões misturadas no cliente).
    const site = require('./dashboard-site');
    const html = (req, res, conteudo) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, must-revalidate');
        res.send(conteudo);
    };
    const sendCss = (req, res) => {
        res.setHeader('Content-Type', 'text/css; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
        res.sendFile(path.join(PUBLIC_DIR, 'style.css'));
    };
    const sendApp = (req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
        res.sendFile(path.join(PUBLIC_DIR, 'app.js'));
    };

    app.get('/', (req, res) => html(req, res, site.pages.home()));
    app.get('/contas', (req, res) => html(req, res, site.pages.contas()));
    app.get('/comandos', (req, res) => html(req, res, site.pages.comandos()));
    app.get('/canais', (req, res) => html(req, res, site.pages.canais()));
    app.get('/grupos', (req, res) => html(req, res, site.pages.grupos()));
    app.get('/donos', (req, res) => html(req, res, site.pages.donos(config.dashboard.password === 'carsaidev')));
    app.get('/config', (req, res) => html(req, res, site.pages.config()));
    app.get('/logs', (req, res) => html(req, res, site.pages.logs()));
    app.get('/sobre', (req, res) => html(req, res, site.pages.sobre()));

    app.get('/style.css', sendCss);
    app.get('/app.js', sendApp);
    app.get('/assets/carsaibot.svg', (req, res) => {
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.sendFile(path.join(__dirname, '..', 'assets', 'carsaibot.svg'));
    });
    // Banner e logo oficiais (imagens enviadas pelo dono)
    app.get('/assets/logo.jpg', (req, res) => {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.sendFile(path.join(__dirname, '..', 'assets', 'logo.jpg'));
    });
    app.get('/assets/banner.jpg', (req, res) => {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.sendFile(path.join(__dirname, '..', 'assets', 'banner.jpg'));
    });

    // Compatibilidade: antigos endereços .html e a antiga rota /conectar
    // passam a apontar para as rotas novas
    const REDIRECTS = {
        '/index.html': '/', '/conectar': '/contas', '/conectar.html': '/contas', '/commands.html': '/comandos',
        '/channels.html': '/canais', '/owners.html': '/donos', '/settings.html': '/config',
        '/logs.html': '/logs',
    };
    for (const [de, para] of Object.entries(REDIRECTS)) {
        app.get(de, (req, res) => res.redirect(301, para));
    }

    const port = config.dashboard.port;
    const host = config.dashboard.host || '0.0.0.0';
    const server = app.listen(port, host, () => {
        stats.pushLog('info', `Painel web ativo em ${host}:${port} -> ${config.dashboard.publicUrl || `http://localhost:${port}`}`);
        console.log(colors.success(`[PAINEL] Dashboard ativo em ${host}:${port} (bind em todas as interfaces) -> ${config.dashboard.publicUrl || `http://localhost:${port}`}`));
    });
    server.on('error', (err) => {
        console.log(colors.error(`[PAINEL] Falha ao iniciar (${err.message}). O bot continua a funcionar.`));
    });
    return server;
}

module.exports = { startDashboard };

/* CarsaiBot - carsai - CarsaiDev */
