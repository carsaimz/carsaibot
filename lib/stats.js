/**
 * lib/stats.js - Métricas, analytics e registo de eventos do CarsaiBot (cbot)
 *
 * Alimenta o painel web (lib/dashboard.js):
 *  - Mensagens recebidas por tipo (privado / grupo / canal)
 *  - Mensagens enviadas
 *  - Comandos usados (contagem por nome)
 *  - Série horária (últimas 12h) para o gráfico do painel
 *  - Ring buffer de logs (250 entradas)
 *  - Snapshot persistido em database/stats.json a cada 60s
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '..', 'database');
const STATS_PATH = path.join(DB_DIR, 'stats.json');

const bootTime = Date.now();

const state = {
    messagesIn: { privado: 0, grupo: 0, canal: 0 },
    messagesOut: 0,
    commands: {},   // nome -> contagem
    errors: 0,
    perHour: {},    // 'YYYY-MM-DD HH' -> n
};

// Ring buffer de logs (fica só em memória, é recriado a cada arranque)
const logs = [];
const LOG_MAX = 250;

// Provedores registados pelo index.js (evitam require circular)
let groupsProvider = async () => [];
let commandsProvider = () => [];

function hourKey(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}`;
}

function loadPersisted() {
    try {
        if (fs.existsSync(STATS_PATH)) {
            const saved = JSON.parse(fs.readFileSync(STATS_PATH, 'utf-8'));
            if (saved.messagesIn) state.messagesIn = { ...state.messagesIn, ...saved.messagesIn };
            if (Number.isFinite(saved.messagesOut)) state.messagesOut = saved.messagesOut;
            if (saved.commands && typeof saved.commands === 'object') state.commands = saved.commands;
            if (Number.isFinite(saved.errors)) state.errors = saved.errors;
            if (saved.perHour && typeof saved.perHour === 'object') state.perHour = saved.perHour;
        }
    } catch (_) {
        /* primeiro arranque ou ficheiro corrompido: começa limpo */
    }
}
loadPersisted();

function persist() {
    try {
        if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
        const tmp = `${STATS_PATH}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(state));
        fs.renameSync(tmp, STATS_PATH);
    } catch (_) {
        /* persistência é best-effort */
    }
}
setInterval(persist, 60000).unref();

// ===================== CONTADORES =====================
function incMsgIn(type) {
    const key = type === 'grupo' ? 'grupo' : type === 'canal' ? 'canal' : 'privado';
    state.messagesIn[key] += 1;
    const k = hourKey();
    state.perHour[k] = (state.perHour[k] || 0) + 1;
}

function incMsgOut(n = 1) {
    state.messagesOut += n;
}

function incCmd(name) {
    state.commands[name] = (state.commands[name] || 0) + 1;
}

function incError() {
    state.errors += 1;
}

// ===================== LOGS =====================
function pushLog(level, text) {
    logs.push({ t: Date.now(), level: String(level), text: String(text).slice(0, 300) });
    if (logs.length > LOG_MAX) logs.shift();
}

function getLogs(limit = 100) {
    return logs.slice(-limit);
}

// ===================== PROVEDORES =====================
function setGroupsProvider(fn) {
    if (typeof fn === 'function') groupsProvider = fn;
}

function setCommandsProvider(fn) {
    if (typeof fn === 'function') commandsProvider = fn;
}

// ===================== SNAPSHOT =====================
function hourSeries(hours = 12) {
    const out = [];
    const now = new Date();
    for (let i = hours - 1; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 3600000);
        const k = hourKey(d);
        out.push({ hora: `${String(d.getHours()).padStart(2, '0')}:00`, count: state.perHour[k] || 0 });
    }
    return out;
}

function topCommands(limit = 8) {
    return Object.entries(state.commands)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([nome, count]) => ({ nome, count }));
}

async function getSnapshot() {
    const mem = process.memoryUsage();
    const bot = botstate_safe();
    let groups = [];
    try {
        groups = await groupsProvider();
    } catch (_) {
        groups = [];
    }
    return {
        uptimeSec: Math.floor((Date.now() - bootTime) / 1000),
        messagesIn: { ...state.messagesIn },
        totalIn: state.messagesIn.privado + state.messagesIn.grupo + state.messagesIn.canal,
        messagesOut: state.messagesOut,
        commands: { ...state.commands },
        errors: state.errors,
        hourSeries: hourSeries(12),
        topCommands: topCommands(8),
        memory: {
            heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
            rssMB: Math.round(mem.rss / 1024 / 1024),
        },
        nodeVersion: process.version,
        platform: `${process.platform}-${process.arch}`,
        botStatus: bot,
        groups,
        bootTime,
    };
}

// Evita dependência circular direta com lib/botstate.js em tempo de carga
function botstate_safe() {
    try {
        const botstate = require('./botstate');
        const b = botstate.getBotState();
        return { status: b.status, user: b.user };
    } catch (_) {
        return { status: 'desconhecido', user: null };
    }
}

function listCommandsSafe() {
    try {
        return commandsProvider() || [];
    } catch (_) {
        return [];
    }
}

module.exports = {
    incMsgIn,
    incMsgOut,
    incCmd,
    incError,
    pushLog,
    getLogs,
    setGroupsProvider,
    setCommandsProvider,
    getSnapshot,
    listCommandsSafe,
    persist,
};

/* CarsaiBot - cbot - carsai - CarsaiDev */
