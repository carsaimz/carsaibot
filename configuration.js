/**
 * Configuration.js - Central do CarsaiBot
 *
 * Todos os valores podem ser sobrescritos por variáveis de ambiente,
 * sem precisar editar este arquivo. Exemplo (Linux/Pterodactyl):
 *   BOT_NUMBER=258840000000 OWNER_NUMBER=258860000000 npm start
 *
 * Recomendação de segurança: prefira variáveis de ambiente para
 * chaves de API em produção e troque periodicamente.
 *
 * 🔧 Desenvolvido por CarsaiDev - CarsaiBot
 */
const { version } = require('./package.json');

// Lê variável de ambiente com fallback para o valor padrão
const env = (key, fallback) => {
    const value = process.env[key];
    return value === undefined || value === '' ? fallback : value;
};

const envBool = (key, fallback) => {
    const value = process.env[key];
    if (value === undefined || value === '') return fallback;
    return value === 'true' || value === '1' || value === 'sim';
};

const envInt = (key, fallback) => {
    const value = parseInt(process.env[key], 10);
    return Number.isFinite(value) && value >= 0 ? value : fallback;
};

module.exports = {
    // ===================== IDENTIDADE =====================
    botName: env('BOT_NAME', 'CarsaiBot'),
    ownerName: env('OWNER_NAME', 'CarsaiDev'),
    // LOGO do bot: JPG enviado como imagem nos menus do WhatsApp (o
    // WhatsApp não renderiza SVG) — é o logo oficial do CarsaiBot
    // (robô CarsaiBot, assets/logo.jpg). O desenho-fonte do ícone do
    // painel continua sendo o assets/carsaibot.svg.
    logo: 'assets/logo.jpg',
    botLogo: 'assets/carsaibot.svg',
    versao: version,

    // Créditos de desenvolvimento (aparecem nos menus e respostas)
    creditos: env('CREDITS', 'CarsaiDev'),

    // Links oficiais do ecossistema CarsaiMz
    siteOficial: 'https://carsaimz.vercel.app',
    siteSecundario: 'https://carsaidev.vercel.app',
    repoOficial: 'https://github.com/carsaimz/carsaibot',

    // ===================== NÚMEROS =====================
    // Número do bot (usado para gerar o código de pareamento).
    // Formato internacional, apenas dígitos: 258 + DDI/DDD + número
    botNumber: env('BOT_NUMBER', ''),

    // Número do dono principal (compatibilidade; o dono real pode mudar
    // no chat com !dono — ver lib/owners.js)
    get ownerNumber() {
        // require tardio evita dependência circular configuration <-> owners
        try { return require('./lib/owners').primaryOwner(); }
        catch (_) { return (Array.isArray(this.ownerNumbers) && this.ownerNumbers[0]) || '258847545020'; }
    },

    // Lista de donos do bot (podem ser alterados no chat com !dono).
    // Os extras ficam em database/owners.json. Formato: apenas dígitos, DDI incluso.
    ownerNumbers: env('OWNER_NUMBERS', '258847545020,258874512581')
        .split(',')
        .map(n => n.replace(/[^0-9]/g, ''))
        .filter(Boolean),

    // ===================== APOIO / PAGAMENTOS =====================
    // Formas de apoiar e manter o projeto (e-Mola / M-Pesa / m-Kesh)
    pagamentos: {
        emola: { numero: '874512581', nome: 'Carimo', metodo: 'e-Mola' },
        mpesa: { numero: '847545020', nome: 'CARIMO', metodo: 'M-Pesa' },
        mkesh: { numero: '835020143', nome: 'Carimo', metodo: 'm-Kesh' },
    },

    // ===================== COMPORTAMENTO =====================
    prefix: env('BOT_PREFIX', '!'),
    autoSticker: envBool('AUTO_STICKER', true),
    antilink: envBool('ANTILINK', true),

    // ===================== PROTEÇÃO CONTRA BANIMENTO =====================
    // Atraso (ms) entre cada mensagem enviada pelo bot. Enviar muitas
    // mensagens em sequência rápida é o principal motivo de ban.
    // Durante TODO o atraso o bot mostra "Digitando..." (parece humano).
    // Padrão: 5000ms + jitter aleatório de até 5000ms => 5 a 10 segundos.
    messageDelay: envInt('MESSAGE_DELAY', 5000),

    // Jitter máximo (ms) somado ao atraso, para tornar o envio menos robótico
    messageJitter: envInt('MESSAGE_JITTER', 5000),

    // Intervalo mínimo (ms) entre comandos do MESMO usuário (anti-spam).
    // O dono do bot é sempre ignorado nesta regra.
    commandCooldown: envInt('COMMAND_COOLDOWN', 3000),

    // Máximo de comandos por minuto aceitos em um mesmo chat (proteção global)
    maxCommandsPerMinute: envInt('MAX_CMDS_PER_MIN', 15),

    // Simular "digitação..." antes de responder (torna o bot mais humano)
    simulateTyping: envBool('SIMULATE_TYPING', true),

    // ===================== RESTRIÇÕES DE GRUPO =====================
    // APROVAÇÃO DE GRUPOS (v0.3.0 — regra do dono): o bot SÓ responde em
    // grupos APROVADOS pelo dono, admin ou não. Grupo não aprovado: comandos
    // ignorados (dono recebe aviso com o passo-a-passo). Aprovação no chat
    // (!aprovargrupo) ou no painel (página Grupos). Privado sempre responde.
    requireGroupApproval: envBool('REQUIRE_GROUP_APPROVAL', true),

    // Se true, os grupos aprovados exigem ainda que o bot seja administrador
    // (regra antiga, agora secundária à aprovação — padrão FALSE).
    requireBotAdminInGroups: envBool('REQUIRE_BOT_ADMIN', false),

    // Se true, o bot só responde a admins de grupo (quando aplicável)
    onlyAdminMode: envBool('ONLY_ADMIN_MODE', false),

    // Cache (segundos) do status de admin do bot por grupo, evita
    // consultar groupMetadata a cada mensagem recebida.
    adminCacheTTL: envInt('ADMIN_CACHE_TTL', 600),

    // Boas-vindas/despedida em grupos (pode desligar no site ou !config)
    boasVindas: envBool('BOAS_VINDAS', true),

    // ===================== MULTI-CONTAS E ALUGUEL =====================
    // Máximo de contas extra (números) ligadas ao bot, além da principal.
    // Cada conta pode ter DURAÇÃO (aluguel): !contas add <num> 7d ou
    // !alugar <num> 1h — quando o tempo acaba a sessão é encerrada e só o
    // dono reativa (!contas renovar). maxContas=0 significa sem limite.
    maxContas: envInt('MAX_CONTAS', 6),

    // ===================== CANAIS E COMUNIDADES =====================
    // Se true, o bot também responde comandos em Canais (newsletter) em que
    // é admin, e o dono pode publicar nos canais registados via !postcanal.
    // Comunidades funcionam por defeito (grupos ligados onde é admin).
    allowNewsletters: envBool('ALLOW_CHANNELS', true),

    // Fuso horário usado nos logs e mensagens de horário
    timezone: env('BOT_TIMEZONE', 'Africa/Maputo'),

    // ===================== ATIVAÇÃO =====================
    // Chave validada em lib/system.js. Pode ser sobrescrita por env.
    activationKey: env('ACTIVATION_KEY', 'carsaibot-12345'),

    // ===================== PAINEL WEB (DASHBOARD) =====================
    // Inicia automaticamente junto com o bot, no MESMO processo — em qualquer
    // máquina (hospedagem, PC, Termux) sem depender de um servidor específico.
    //
    // Porta (nesta ordem): PORT (padrão de PaaS/Termux) -> SERVER_PORT
    // (Pterodactyl/Wispbyte) -> DASH_PORT -> 8080.
    //   • Termux/PC:      npm start            -> http://localhost:8080
    //   • Outra porta:    PORT=8030 npm start  -> http://localhost:8030
    //   • Wispbyte/freesrv: a plataforma injeta SERVER_PORT (ex: 13221) e o
    //     subdomínio carsaibot.freesrv.com aponta para essa porta.
    // IMPORTANTE: o servidor escuta em 0.0.0.0 (nunca apenas localhost),
    // para funcionar atrás de proxies e na rede local.
    dashboard: {
        enabled: envBool('DASHBOARD', true),
        port: envInt('PORT', envInt('SERVER_PORT', envInt('DASH_PORT', 8080))),
        host: env('DASH_HOST', '0.0.0.0'),
        password: env('DASH_PASSWORD', 'carsaidev'),
        // URL público só para exibição (log/painel). Sem env, mostra localhost.
        get publicUrl() {
            const expl = process.env.DASHBOARD_URL;
            return expl && expl !== '' ? expl : `http://localhost:${this.port}`;
        },
    },

    // ===================== APIS EXTERNAS =====================

    // OpenWeatherMap (https://openweathermap.org/api) - comando !clima
    openWeatherKey: env('OPENWEATHER_KEY', 'sua_chave_aqui'),

    // NewsAPI (https://newsapi.org) - comando !noticias
    newsApiKey: env('NEWSAPI_KEY', '30beb8e52698484ea3b45c76572729b2'),

    // TMDB API (https://themoviedb.org) - comando !filme / !serie
    tmdbApiKey: env('TMDB_KEY', '62f6c45a150db7ec1363ea4418f206e9'),

    // OMDB API (http://www.omdbapi.com) - comando !filme
    omdbApiKey: env('OMDB_KEY', '7d2ac176'),

    // API de reconhecimento de voz do Chromium (STT) - comando !transcrever
    // Mantém a chave pública padrão; pode sobrescrever se necessário.
    speechApiKey: env('SPEECH_KEY', 'AIzaSyBOti4mM-6x9WDnZIjIeyEU21OpBXqWBgw'),
};

/* Este arquivo contém as informações do bot e do dono e alguns estados de modo do bot. É obrigatório trocar o número do bot para o seu número de bot atual. CarsaiBot - CarsaiDev */
