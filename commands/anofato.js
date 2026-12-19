/**
 * commands/anofato.js - O que aconteceu num ano (banca local de anos históricos)
 *
 * Uso: !anofato 1975 | !anofato 2000
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const ANOS = {
    1444: 'Primeiro mercado de escravos europeu em Lagos, Portugal — início do tráfico atlântico.',
    1498: 'Vasco da Gama chega a Moçambique (Ilha de Moçambique) a caminho da Índia.',
    1505: 'Os portugueses constroem a fortaleza da Ilha de Moçambique.',
    1755: 'Terramoto de Lisboa destrói a cidade no dia 1 de novembro.',
    1789: 'Revolução Francesa — queda da Bastilha (14 de julho).',
    1885: 'Conferência de Berlim divide a África entre potências europeias.',
    1898: 'Descoberta do radão por Pierre e Marie Curie (família Curie).',
    1914: 'Começa a Primeira Guerra Mundial.',
    1918: 'Fim da Primeira Guerra Mundial; pandemia de gripe espanhola.',
    1939: 'Começa a Segunda Guerra Mundial.',
    1945: 'Fim da Segunda Guerra; fundação da ONU.',
    1957: 'Gana torna-se o primeiro país africano independente da era moderna.',
    1962: 'FRELIMO é fundada, unindo movimentos de libertação de Moçambique.',
    1964: 'Início da luta armada de libertação de Moçambique (25 de setembro).',
    1969: 'Chegada do homem à Lua (Apollo 11).',
    1974: 'Revolução dos Cravos em Portugal (25 de abril).',
    1975: 'Independência de Moçambique (25 de junho) e dos PALOP; Samora Machel presidente.',
    1977: 'Primeiro iPhone? Não — este ano nasce a Apple II e começa a era pessoal do computador.',
    1989: 'Queda do Muro de Berlim.',
    1990: 'Nelson Mandela é libertado; começa o fim do apartheid.',
    1992: 'Fim da guerra civil em Moçambique (Acordo de Roma, 4 de outubro).',
    1994: 'Primeiras eleições multipartidárias em Moçambique e na África do Sul.',
    1997: 'Deep Blue (IBM) derrota Kasparov no xadrez.',
    2000: 'Bug do milénio passou sem catástrofe; nasce o século XXI.',
    2001: 'Ataques de 11 de setembro mudam o mundo; a Wikipedia arranca.',
    2004: 'Facebook é lançado; tsunami no Índico.',
    2007: 'Lançamento do primeiro iPhone.',
    2008: 'WhatsApp é criado; crise financeira global.',
    2010: 'Facebook passa 500 milhões de utilizadores.',
    2012: 'Cura do primeiro paciente com HIV via transplante de medula (caso Berlim).',
    2015: 'Acordo de Paris sobre clima; Objetivos de Desenvolvimento Sustentável da ONU.',
    2019: 'Primeira foto de buraco negro publicada.',
    2020: 'Pandemia de COVID-19 muda o mundo inteiro.',
    2021: 'James Webb é lançado ao espaço.',
    2022: 'James Webb envia as primeiras imagens; fusão nuclear com ganho líquido (NIF).',
    2023: 'IA generativa explode no mundo (ChatGPT passa 100M de utilizadores em 2 meses).',
};

module.exports = {
    nome: 'anofato',
    descricao: 'O que marcou um ano da história (banca local)',
    categoria: 'ciencia',
    aliases: ['história', 'yearfact'],
    exemplo: '!anofato 1975',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const ano = Number(args[0]);
        if (!Number.isInteger(ano) || ano < 1444 || ano > new Date().getFullYear()) {
            const chaves = Object.keys(ANOS).sort((a, b) => a - b);
            return sock.sendMessage(from, {
                text: `📅 *Ano histórico*\n\nUso: *!anofato <ano>*\n\nAnos disponíveis (${chaves.length}):\n${chaves.join(', ')}${footer()}`
            }, { quoted: msg });
        }
        const fato = ANOS[ano] || 'Ainda não tenho um facto registado para esse ano — use um ano da lista.';
        await sock.sendMessage(from, {
            text: `📅 *Ano ${ano}*\n\n${fato}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
