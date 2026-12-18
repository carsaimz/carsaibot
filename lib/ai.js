/**
 * lib/ai.js - Sistema de IA multi-provedor do CarsaiBot (cbot)
 *
 * Corrige o antigo "erro 400" do comando !ia: agora existe um sistema
 * com VÁRIOS provedores, com fallback automático para um provedor
 * gratuito (sem chave) quando o configurado falha.
 *
 * Provedores suportados:
 *   - pollinations : GRÁTIS, sem chave (padrão) — text.pollinations.ai
 *   - gemini       : Google Gemini (chave) — generativelanguage.googleapis.com
 *   - openai       : GPT (chave) — api.openai.com
 *   - openrouter   : OpenRouter (chave; tem modelos gratuitos) — openrouter.ai
 *   - freellmapi   : FreeLLMAPI (chave opcional, endpoint OpenAI-compatível)
 *   - zai          : Z.ai / GLM (chave) — api.z.ai
 *   - custom       : qualquer endpoint OpenAI-compatível (baseUrl própria)
 *
 * As chaves/modelos ficam guardados em database/ai.json (NÃO versionado —
 * ver .gitignore) e podem vir de variáveis de ambiente:
 *   AI_PROVIDER, AI_API_KEY, AI_MODEL, AI_BASE_URL
 *
 * Tudo é configurável no chat com !config ia (só donos).
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const AI_PATH = path.join(__dirname, '..', 'database', 'ai.json');

// ===================== CATÁLOGO DE PROVEDORES =====================
// kind: 'pollinations' (grátis, sem chave) | 'openai-compatible' (POST chat/completions)
//       | 'gemini' (API nativa do Google)
const PROVEDORES = {
    pollinations: {
        nome: 'Pollinations (grátis, sem chave)',
        kind: 'pollinations',
        chaveNecessaria: false,
        modeloPadrao: 'openai-fast',
        modelosSugeridos: ['openai-fast', 'openai', 'mistral', 'llama', 'qwen-coder'],
        baseUrl: 'https://text.pollinations.ai',
    },
    gemini: {
        nome: 'Google Gemini (API própria)',
        kind: 'gemini',
        chaveNecessaria: true,
        modeloPadrao: 'gemini-2.0-flash',
        modelosSugeridos: ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-flash', 'gemini-1.5-pro'],
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    },
    openai: {
        nome: 'OpenAI / GPT (API própria)',
        kind: 'openai-compatible',
        chaveNecessaria: true,
        modeloPadrao: 'gpt-4o-mini',
        modelosSugeridos: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'o4-mini'],
        baseUrl: 'https://api.openai.com/v1',
    },
    openrouter: {
        nome: 'OpenRouter (tem modelos gratuitos)',
        kind: 'openai-compatible',
        chaveNecessaria: true,
        modeloPadrao: 'openrouter/auto',
        modelosSugeridos: [
            'openrouter/auto',
            'google/gemini-2.0-flash-exp:free',
            'meta-llama/llama-3.3-70b-instruct:free',
            'deepseek/deepseek-chat:free',
            'qwen/qwen-2.5-72b-instruct:free',
        ],
        baseUrl: 'https://openrouter.ai/api/v1',
    },
    freellmapi: {
        nome: 'FreeLLMAPI (endpoint OpenAI-compatível)',
        kind: 'openai-compatible',
        chaveNecessaria: false,
        modeloPadrao: 'gpt-4o-mini',
        modelosSugeridos: ['gpt-4o-mini', 'gpt-4o', 'llama-3.1-8b'],
        baseUrl: 'https://api.freellmapi.com/v1',
    },
    zai: {
        nome: 'Z.ai / GLM (API própria)',
        kind: 'openai-compatible',
        chaveNecessaria: true,
        modeloPadrao: 'glm-4.5-flash',
        modelosSugeridos: ['glm-4.5-flash', 'glm-4.5-air', 'glm-4.6'],
        baseUrl: 'https://api.z.ai/api/paas/v4',
    },
    custom: {
        nome: 'Personalizado (OpenAI-compatível, defina a baseUrl)',
        kind: 'openai-compatible',
        chaveNecessaria: false,
        modeloPadrao: '',
        modelosSugeridos: [],
        baseUrl: '',
    },
};

// ===================== ARMAZENAMENTO (database/ai.json) =====================
function lerConfig() {
    const base = {
        provedor: 'pollinations',
        modelo: '',
        chave: '',
        baseUrl: '',
    };
    // .env / ambiente tem prioridade (o ficheiro serve o resto)
    if (process.env.AI_PROVIDER && PROVEDORES[process.env.AI_PROVIDER]) {
        base.provedor = process.env.AI_PROVIDER;
    }
    if (process.env.AI_MODEL) base.modelo = process.env.AI_MODEL;
    if (process.env.AI_API_KEY) base.chave = process.env.AI_API_KEY;
    if (process.env.AI_BASE_URL) base.baseUrl = process.env.AI_BASE_URL;

    try {
        if (fs.existsSync(AI_PATH)) {
            const data = JSON.parse(fs.readFileSync(AI_PATH, 'utf-8'));
            // env sobrepõe ficheiro; ficheiro sobrepõe defaults
            if (data && typeof data === 'object') {
                if (!process.env.AI_PROVIDER && data.provedor && PROVEDORES[data.provedor]) base.provedor = data.provedor;
                if (!process.env.AI_MODEL && data.modelo) base.modelo = String(data.modelo);
                if (!process.env.AI_API_KEY && data.chave) base.chave = String(data.chave);
                if (!process.env.AI_BASE_URL && data.baseUrl) base.baseUrl = String(data.baseUrl);
            }
        }
    } catch (_) { /* ficheiro corrompido: usa defaults */ }
    return base;
}

function guardarConfig(data) {
    const dir = path.dirname(AI_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${AI_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, AI_PATH);
}

function definir(chave, valor) {
    const cfg = lerConfig();
    if (!(chave in cfg)) return { ok: false, motivo: `chave desconhecida: ${chave}` };
    cfg[chave] = valor;
    guardarConfig(cfg);
    return { ok: true, config: cfg };
}

// ===================== UTILS =====================
function mascararChave(chave) {
    const s = String(chave || '');
    if (!s) return '(não definida)';
    if (s.length <= 6) return '****';
    return `${s.slice(0, 3)}****${s.slice(-3)}`;
}

function modeloAtual(cfg) {
    const p = PROVEDORES[cfg.provedor];
    if (!p) return '';
    return cfg.modelo || p.modeloPadrao || '';
}

function baseUrlAtual(cfg) {
    const p = PROVEDORES[cfg.provedor] || {};
    return (cfg.baseUrl || p.baseUrl || '').replace(/\/+$/, '');
}

/** Texto de status para o chat/painel. */
function statusTexto() {
    const cfg = lerConfig();
    const p = PROVEDORES[cfg.provedor] || { nome: cfg.provedor };
    const semChave = p.chaveNecessaria && !cfg.chave;
    return {
        provedor: cfg.provedor,
        nome: p.nome,
        modelo: modeloAtual(cfg),
        chave: mascararChave(cfg.chave),
        baseUrl: baseUrlAtual(cfg) || '(padrão)',
        precisaChave: !!semChave,
        config: cfg,
    };
}

// ===================== CHAMADAS AOS PROVEDORES =====================
const UA = { 'User-Agent': 'Mozilla/5.0 (CarsaiBot/0.1.0)' };

/**
 * Pollinations — grátis, sem chave.
 * 1) POST /openai (OpenAI-compatível) — o mais estável
 * 2) GET /{prompt} — fallback clássico (o antigo erro 400 vinha daqui
 *    com prompts com caracteres especiais; agora é só último recurso,
 *    com encoding correto e retries)
 * Nota: a API exige um `referrer` tipo domínio — usamos os sites oficiais
 * do ecossistema CarsaiMz (sem isso responde 402/400).
 */
const REFERRER_POLLINATIONS = 'carsaimz.vercel.app';

/** Mensagem amigável para erros do Pollinations (limite grátis, modelo inválido...). */
function erroPollinationsAmigavel(payload, status, eMsg) {
    const erro = payload?.error || {};
    const msg = erro.message || (typeof erro === 'string' ? erro : '') || eMsg || '';
    const code = erro.code || payload?.code || '';
    // Limite grátis: "1 reply every 45 seconds per network. Retry after Xs"
    const espera = msg.match(/retry after (\d+)/i);
    if (code === 'FREE_LIMIT' || /free limit/i.test(msg)) {
        const segs = espera ? espera[1] : '45';
        return `Limite gratuito do Pollinations atingido (1 resposta a cada ~45s por rede). Aguarde ~${segs}s e tente de novo — ou use uma API própria: !config ia provedor gemini + !config ia chave SUA_CHAVE`;
    }
    if (/invalid model/i.test(msg)) {
        return `Modelo inválido no Pollinations (${msg.slice(0, 120)}). Use !config ia modelo openai-fast`;
    }
    if (status === 402) return `Pollinations recusou (402). ${msg.slice(0, 140)}`;
    return msg || eMsg || `HTTP ${status}`;
}

async function pedirPollinations(prompt, cfg) {
    const base = baseUrlAtual(cfg);
    const modelo = modeloAtual(cfg) || 'openai-fast';

    try {
        const { data } = await axios.post(
            `${base}/openai`,
            {
                model: modelo,
                messages: [
                    { role: 'system', content: 'Responde sempre em português de Moçambique, de forma clara e directa.' },
                    { role: 'user', content: prompt },
                ],
                referrer: REFERRER_POLLINATIONS,
            },
            { timeout: 90000, headers: { ...UA, 'Content-Type': 'application/json' }, validateStatus: () => true }
        );
        const texto = data?.choices?.[0]?.message?.content;
        if (data?.error || !texto) throw new Error(erroPollinationsAmigavel(data, 200, 'resposta vazia do Pollinations POST'));
        return String(texto);
    } catch (ePost) {
        // Limite grátis: não vale a pena martelar — devolve logo a dica ao utilizador
        if (/Limite gratuito|FREE_LIMIT|free limit/i.test(ePost.message)) throw ePost;

        // Fallback GET com encoding (evita o erro 400 antigo com caracteres especiais)
        try {
            const url = `${base}/${encodeURIComponent(prompt.slice(0, 800))}`;
            const { data, status } = await axios.get(url, {
                params: { model: modelo, referrer: REFERRER_POLLINATIONS },
                timeout: 90000,
                transformResponse: [(d) => d],
                headers: UA,
                validateStatus: () => true,
            });
            const texto = String(data || '').trim();
            if (!texto) throw new Error('resposta vazia do Pollinations GET');
            if (texto.startsWith('{') && /error/i.test(texto)) throw new Error(erroPollinationsAmigavel(JSON.parse(texto), status, ''));
            return texto;
        } catch (e) {
            throw new Error(erroPollinationsAmigavel({}, 0, e.message));
        }
    }
}

/** Gemini — API nativa do Google. */
async function pedirGemini(prompt, cfg) {
    if (!cfg.chave) throw new Error('Gemini precisa de uma chave de API — use !config ia chave SUA_CHAVE (grátis em aistudio.google.com)');
    const base = baseUrlAtual(cfg);
    const modelo = modeloAtual(cfg) || 'gemini-2.0-flash';
    const url = `${base}/models/${encodeURIComponent(modelo)}:generateContent?key=${encodeURIComponent(cfg.chave)}`;
    const { data, status } = await axios.post(url, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        systemInstruction: { parts: [{ text: 'Responde sempre em português de Moçambique, de forma clara e directa.' }] },
    }, { timeout: 90000, headers: UA, validateStatus: () => true });

    if (status !== 200) {
        const msg = data?.error?.message || `HTTP ${status}`;
        throw new Error(`Gemini (${status}): ${msg}`);
    }
    const texto = data?.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join('\n');
    if (!texto) throw new Error('Gemini devolveu resposta vazia (posso ter sido bloqueado por política de conteúdo)');
    return texto;
}

/** Provedores OpenAI-compatíveis: openai, openrouter, freellmapi, zai, custom. */
async function pedirOpenAICompativel(prompt, cfg) {
    const base = baseUrlAtual(cfg);
    const modelo = modeloAtual(cfg);
    if (!base) throw new Error('Este provedor precisa de uma baseUrl — use !config ia baseurl https://...');
    if (!modelo) throw new Error('Este provedor precisa de um modelo — use !config ia modelo NOME_DO_MODELO');
    if (!cfg.chave) {
        const p = PROVEDORES[cfg.provedor];
        if (p?.chaveNecessaria) throw new Error(`Falta a chave de API — use !config ia chave SUA_CHAVE`);
    }

    const headers = { 'Content-Type': 'application/json', ...UA };
    if (cfg.chave) headers.Authorization = `Bearer ${cfg.chave}`;
    if (cfg.provedor === 'openrouter') {
        headers['HTTP-Referer'] = 'https://carsaimz.vercel.app';
        headers['X-Title'] = 'CarsaiBot';
    }

    const { data, status } = await axios.post(
        `${base}/chat/completions`,
        {
            model: modelo,
            messages: [
                { role: 'system', content: 'Responde sempre em português de Moçambique, de forma clara e directa.' },
                { role: 'user', content: prompt },
            ],
            max_tokens: 2048,
        },
        { timeout: 90000, headers, validateStatus: () => true }
    );

    if (status !== 200) {
        const msg = data?.error?.message || data?.message || JSON.stringify(data).slice(0, 200);
        throw new Error(`HTTP ${status}: ${msg}`);
    }
    const texto = data?.choices?.[0]?.message?.content;
    if (!texto) throw new Error('Resposta vazia da API de IA');
    return String(texto);
}

/**
 * Faz uma pergunta à IA configurada.
 * Retorna { texto, provedor, modelo }.
 * Com fallback automático para o Pollinations (grátis) quando o
 * provedor configurado falha — é isto que resolve o "IA não responde".
 */
async function ask(prompt, opcoes = {}) {
    const cfg = lerConfig();
    const erros = [];

    const tentar = async (provedor) => {
        const c = { ...cfg, provedor };
        switch (PROVEDORES[provedor]?.kind) {
            case 'pollinations': return pedirPollinations(prompt, c);
            case 'gemini': return pedirGemini(prompt, c);
            default: return pedirOpenAICompativel(prompt, c);
        }
    };

    // 1) Provedor configurado
    try {
        const texto = await tentar(cfg.provedor);
        return { texto: String(texto).trim().slice(0, 4000), provedor: cfg.provedor, modelo: modeloAtual(cfg), usadoFallback: false };
    } catch (e) {
        erros.push(`${cfg.provedor}: ${e.message}`);
    }

    // 2) Fallback grátis (Pollinations) — só se o configurado não é o próprio grátis
    if (cfg.provedor !== 'pollinations') {
        try {
            const texto = await tentar('pollinations');
            return { texto: String(texto).trim().slice(0, 4000), provedor: 'pollinations', modelo: modeloAtual({ ...cfg, provedor: 'pollinations' }), usadoFallback: true, erroOriginal: erros.join(' | ') };
        } catch (e) {
            erros.push(`pollinations: ${e.message}`);
        }
    }

    throw new Error(`Nenhum provedor de IA respondeu. Tentativas:\n${erros.map(e => `• ${e}`).join('\n')}`);
}

module.exports = {
    PROVEDORES,
    ask,
    statusTexto,
    definir,
    mascararChave,
    AI_PATH,
};

/* CarsaiBot - cbot - carsai - CarsaiDev */
