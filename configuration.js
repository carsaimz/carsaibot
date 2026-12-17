/**
 * Configuration.js - Central do CarsaiBot (cbot)
 *
 * Todos os valores podem ser sobrescritos por variáveis de ambiente,
 * sem precisar editar este arquivo. Exemplo (Linux/Pterodactyl):
 *   BOT_NUMBER=258840000000 OWNER_NUMBER=258860000000 npm start
 *
 * Recomendação de segurança: prefira variáveis de ambiente para
 * chaves de API em produção e troque periodicamente.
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

module.exports = {
    // ===================== IDENTIDADE =====================
    botName: env('BOT_NAME', 'CarsaiBot'),
    ownerName: env('OWNER_NAME', 'CarsaiDev'),
    logo: 'logo.png',
    versao: version,

    // ===================== NÚMEROS =====================
    // Número do bot (usado para gerar o código de pareamento).
    // Formato internacional, apenas dígitos: 258 + DDI/DDD + número
    botNumber: env('BOT_NUMBER', ''),

    // Número do dono/administrador (recebe comandos exclusivos como !reload)
    ownerNumber: env('OWNER_NUMBER', '258861424345'),

    // ===================== COMPORTAMENTO =====================
    prefix: env('BOT_PREFIX', '!'),
    autoSticker: envBool('AUTO_STICKER', true),
    antilink: envBool('ANTILINK', true),

    // Se true, o bot só responde a admins de grupo (quando aplicável)
    onlyAdminMode: envBool('ONLY_ADMIN_MODE', false),

    // Se true, só responde comandos em grupos onde o bot é administrador.
    // Padrão false: responde em qualquer grupo (comandos que exigem admin
    // validam isso por si mesmos).
    requireBotAdminInGroups: envBool('REQUIRE_BOT_ADMIN', false),

    // Fuso horário usado nos logs e mensagens de horário
    timezone: env('BOT_TIMEZONE', 'Africa/Maputo'),

    // ===================== ATIVAÇÃO =====================
    // Chave validada em lib/system.js. Pode ser sobrescrita por env.
    activationKey: env('ACTIVATION_KEY', 'cbot-12345'),

    // ===================== APIS EXTERNAS =====================

    // OpenWeatherMap (https://openweathermap.org/api) - comando !clima
    openWeatherKey: env('OPENWEATHER_KEY', 'sua_chave_aqui'),

    // NewsAPI (https://newsapi.org) - comando !noticias
    newsApiKey: env('NEWSAPI_KEY', '30beb8e52698484ea3b45c76572729b2'),

    // TMDB API (https://themoviedb.org) - comando !filme / !serie
    tmdbApiKey: env('TMDB_KEY', '62f6c45a150db7ec1363ea4418f206e9'),

    // OMDB API (http://www.omdbapi.com) - comando !filme
    omdbApiKey: env('OMDB_KEY', '7d2ac176'),
};

/* Este arquivo contém as informações do bot e do dono e alguns estados de modo do bot. É obrigatório trocar o número do bot para o seu número de bot atual. CarsaiBot - cbot */
