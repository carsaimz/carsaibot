/**
 * lib/runtimeconfig.js - Configurações alteráveis no chat (só donos)
 *
 * Permite que o dono altere configurações do bot (API keys, prefixo,
 * atrasos, modos...) diretamente no WhatsApp com !config, sem editar
 * configuration.js nem reiniciar o servidor.
 *
 *  - As alterações aplicam-se imediatamente (o objeto config é partilhado
 *    por todos os módulos) e ficam guardadas em database/config.json.
 *  - No arranque, as alterações guardadas são reaplicadas por cima dos
 *    valores padrão do configuration.js.
 *  - Chaves secretas (API keys) são mostradas mascaradas nas listagens.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const fs = require('fs');
const path = require('path');
const config = require('../configuration');

const OVERRIDES_PATH = path.join(__dirname, '..', 'database', 'config.json');

// Esquema das chaves editáveis: propriedade do configuration.js -> tipo
//   texto  = string livre
//   numero = inteiro >= 0
//   sim/nao = booleano
//   segredo = string sensível (API keys) — mascarada nas listagens
const ESQUEMA = {
    // Identidade
    botName:            { tipo: 'texto',   desc: 'Nome do bot exibido nas mensagens' },
    ownerName:          { tipo: 'texto',   desc: 'Nome do dono/autor exibido nos créditos' },
    prefix:             { tipo: 'texto',   desc: 'Prefixo dos comandos (ex: !)' },
    timezone:           { tipo: 'texto',   desc: 'Fuso horário (ex: Africa/Maputo)' },
    // Comportamento / anti-ban
    messageDelay:       { tipo: 'numero',  desc: 'Atraso base entre mensagens em ms (anti-ban)' },
    messageJitter:      { tipo: 'numero',  desc: 'Jitter extra em ms (delay final = delay + aleatório até jitter)' },
    commandCooldown:    { tipo: 'numero',  desc: 'Cooldown por usuário em ms (anti-spam)' },
    maxCommandsPerMinute:{ tipo: 'numero', desc: 'Máximo de comandos por minuto por chat' },
    simulateTyping:     { tipo: 'sim/nao', desc: 'Mostrar "Digitando..." durante o atraso' },
    autoSticker:        { tipo: 'sim/nao', desc: 'Responder "s" em imagens/vídeos com sticker' },
    antilink:           { tipo: 'sim/nao', desc: 'Proteção anti-link global em grupos' },
    requireGroupApproval: { tipo: 'sim/nao', desc: 'Só responder em grupos APROVADOS pelo dono (comandos !aprovargrupo/!grupos ou página Grupos)' },
    requireBotAdminInGroups: { tipo: 'sim/nao', desc: 'Nos grupos aprovados, exigir ainda que o bot seja admin (padrão nao)' },
    onlyAdminMode:      { tipo: 'sim/nao', desc: 'Só admins do grupo podem usar comandos' },
    allowNewsletters:   { tipo: 'sim/nao', desc: 'Atuar nos canais registados (newsletter)' },
    boasVindas:         { tipo: 'sim/nao', desc: 'Enviar boas-vindas/despedida em grupos' },
    adminCacheTTL:      { tipo: 'numero',  desc: 'Cache (s) do status de admin do bot por grupo' },
    // Multi-contas e aluguel
    maxContas:          { tipo: 'numero',  desc: 'Máximo de contas extra no bot (0 = sem limite)' },
    // Sites / links oficiais
    siteOficial:        { tipo: 'texto',   desc: 'Site oficial (aparece nos menus)' },
    siteSecundario:     { tipo: 'texto',   desc: 'Site secundário/hub' },
    // Número do bot (usado para o código de pareamento por telefone)
    botNumber:          { tipo: 'texto',   desc: 'Número do WhatsApp do bot (só dígitos, ex: 258840000000)' },
    // Painel web
    'dashboard.password': { tipo: 'segredo', desc: 'Senha de acesso ao painel web' },
    'dashboard.port':   { tipo: 'numero',  desc: 'Porta do painel web (ex: 8080, 8030, 3380) — exige reinício' },
    'dashboard.enabled': { tipo: 'sim/nao', desc: 'Iniciar o painel web junto com o bot — exige reinício' },
    'dashboard.publicUrl': { tipo: 'texto', desc: 'URL público do painel web' },
    // API keys
    openWeatherKey:     { tipo: 'segredo', desc: 'API OpenWeatherMap (comando clima)' },
    newsApiKey:         { tipo: 'segredo', desc: 'API NewsAPI (comando noticias)' },
    tmdbApiKey:         { tipo: 'segredo', desc: 'API TMDB (comandos filme/serie)' },
    omdbApiKey:         { tipo: 'segredo', desc: 'API OMDB (comando filme)' },
    speechApiKey:       { tipo: 'segredo', desc: 'API de reconhecimento de voz (transcrever)' },
};

function lerOverrides() {
    try {
        if (!fs.existsSync(OVERRIDES_PATH)) return {};
        const data = JSON.parse(fs.readFileSync(OVERRIDES_PATH, 'utf-8'));
        return data && typeof data === 'object' ? data : {};
    } catch (_) {
        return {};
    }
}

function guardarOverrides(data) {
    const dir = path.dirname(OVERRIDES_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${OVERRIDES_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, OVERRIDES_PATH);
}

function getValor(chave) {
    const partes = chave.split('.');
    let obj = config;
    for (const p of partes) {
        if (obj === undefined || obj === null) return undefined;
        obj = obj[p];
    }
    return obj;
}

function setValor(chave, valor) {
    const partes = chave.split('.');
    let obj = config;
    for (let i = 0; i < partes.length - 1; i++) {
        if (typeof obj[partes[i]] !== 'object' || obj[partes[i]] === null) {
            obj[partes[i]] = {};
        }
        obj = obj[partes[i]];
    }
    obj[partes[partes.length - 1]] = valor;
}

function coercer(tipo, valorBruto) {
    const v = String(valorBruto).trim();
    if (tipo === 'numero') {
        const n = parseInt(v.replace(/[^0-9]/g, ''), 10);
        if (!Number.isFinite(n) || n < 0) return null;
        return n;
    }
    if (tipo === 'sim/nao') {
        const k = v.toLowerCase();
        if (['sim', 'true', '1', 'on', 'ativar', 'ativo'].includes(k)) return true;
        if (['nao', 'não', 'false', '0', 'off', 'desativar'].includes(k)) return false;
        return null;
    }
    if (tipo === 'segredo' || tipo === 'texto') return v;
    return null;
}

/**
 * Fotografia dos valores ORIGINAIS (configuration.js + env) capturada no
 * carregamento deste módulo — ANTES de qualquer override ser aplicado.
 * Serve para o !config reset restaurar o valor padrão real.
 */
const PADROES_ORIGINAIS = {};
for (const chave of Object.keys(ESQUEMA)) {
    try {
        const v = getValor(chave);
        if (v !== undefined) PADROES_ORIGINAIS[chave] = v;
    } catch (_) { /* ignora */ }
}

/** Aplica as alterações guardadas no arranque. Retorna nº aplicado. */
function aplicarSalvos() {
    const salvos = lerOverrides();
    let aplicados = 0;
    for (const [chave, valor] of Object.entries(salvos)) {
        if (!ESQUEMA[chave]) continue;
        try {
            setValor(chave, valor);
            aplicados += 1;
        } catch (_) { /* chave inválida: ignora */ }
    }
    return aplicados;
}

/** Define um valor no chat. Retorna { ok, motivo?, reinicioPainel? }. */
function definir(chave, valorBruto) {
    const esquema = ESQUEMA[chave];
    if (!esquema) return { ok: false, motivo: `chave desconhecida. Use !config para ver as chaves disponíveis.` };

    const valor = coercer(esquema.tipo, valorBruto);
    if (valor === null || valor === '') {
        return { ok: false, motivo: `valor inválido para tipo "${esquema.tipo}". Exemplos: numero=5000, sim/nao=sim` };
    }

    // Guarda + aplica
    const salvos = lerOverrides();
    salvos[chave] = valor;
    guardarOverrides(salvos);
    setValor(chave, valor);

    const precisaReinicioPainel = chave.startsWith('dashboard.');
    return { ok: true, valor, precisaReinicioPainel };
}

/** Volta ao valor padrão do configuration.js (remove override). */
function redefinir(chave) {
    if (!ESQUEMA[chave]) return { ok: false, motivo: 'chave desconhecida' };
    const salvos = lerOverrides();
    if (!(chave in salvos)) return { ok: false, motivo: 'esta chave não foi alterada no chat' };
    delete salvos[chave];
    guardarOverrides(salvos);
    // Restaura o valor original (configuration.js/env) capturado no arranque
    if (chave in PADROES_ORIGINAIS) {
        try { setValor(chave, PADROES_ORIGINAIS[chave]); } catch (_) { /* ignora */ }
    }
    return { ok: true };
}

/** Máscara para valores secretos nas listagens. */
function mascarar(chave, valor) {
    if (!ESQUEMA[chave] || ESQUEMA[chave].tipo !== 'segredo') return valor;
    const s = String(valor ?? '');
    if (s.length <= 3) return '****';
    return `${s.slice(0, 2)}****${s.slice(-1)}`;
}

/** Lista de chaves para exibição: { chave, tipo, desc, valor, alteradaNoChat } */
function listar() {
    const salvos = lerOverrides();
    return Object.entries(ESQUEMA).map(([chave, e]) => {
        const atual = getValor(chave);
        return {
            chave,
            tipo: e.tipo,
            desc: e.desc,
            valor: mascarar(chave, atual),
            alteradaNoChat: chave in salvos,
        };
    });
}

/** Valores atualmente sobrescritos no chat (para o painel/relatório). */
function overridesAtivos() {
    return Object.keys(lerOverrides());
}

module.exports = {
    ESQUEMA,
    aplicarSalvos,
    definir,
    redefinir,
    listar,
    overridesAtivos,
    getValor,
    mascarar,
};
/* CarsaiBot - carsai - CarsaiDev */
