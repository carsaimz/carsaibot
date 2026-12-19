/**
 * commands/futebol.js - Resultados de futebol (API pública: ESPN)
 *
 * Uso:
 *   !futebol                — Premier League de hoje
 *   !futebol champions      — Liga dos Campeões
 *   !futebol premier|liga|seriea|bundesliga|ligue1|mocambique?
 *
 * Ligas ESPN suportadas: eng.1 (Inglaterra), esp.1 (Espanha), ita.1 (Itália),
 * ger.1 (Alemanha), fra.1 (França), uefa.champions, uefa.europa, por.1 (Portugal),
 * rsa.1 (África do Sul), fifa.world.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

const LIGAS = {
    premier: 'eng.1', inglaterra: 'eng.1', inglesa: 'eng.1',
    laliga: 'esp.1', espanha: 'esp.1', espanhola: 'esp.1',
    seriea: 'ita.1', italia: 'ita.1',
    bundesliga: 'ger.1', alemanha: 'ger.1',
    ligue1: 'fra.1', franca: 'fra.1',
    champions: 'uefa.champions', campeoes: 'uefa.champions',
    europa: 'uefa.europa',
    portugal: 'por.1',
    africa: 'rsa.1',
    mundial: 'fifa.world', copa: 'fifa.world',
};

const UA_ESPN = { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120', Accept: 'application/json' } };

module.exports = {
    nome: 'futebol',
    descricao: 'Resultados e jogos de futebol (ESPN)',
    categoria: 'esportes',
    aliases: ['soccer', 'jogos hoje'],
    exemplo: '!futebol champions',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const chave = (args[0] || 'premier').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const liga = LIGAS[chave];
        if (!liga) {
            return sock.sendMessage(from, {
                text: `⚽ *Futebol por liga*\n\nLigas: ${Object.keys(LIGAS).join(', ')}\nEx: *!futebol champions*${footer()}`
            }, { quoted: msg });
        }
        try {
            const d = await getJSON(`https://site.api.espn.com/apis/site/v2/sports/soccer/${liga}/scoreboard`, UA_ESPN);
            const nomeLiga = d?.leagues?.[0]?.name || chave;
            const jogos = (d?.events || []).slice(0, 8);
            if (!jogos.length) {
                return sock.sendMessage(from, {
                    text: `⚽ *${nomeLiga}*\n\nSem jogos agendados hoje.\n💡 Tente outra liga: !futebol premier|champions|portugal…${footer()}`
                }, { quoted: msg });
            }
            const lista = jogos.map(j => {
                const comp = j.competitions?.[0];
                const casa = comp?.competitors?.[0];
                const fora = comp?.competitors?.[1];
                const estado = j.status?.type?.description || '';
                const placar = casa?.score != null ? `${casa.score} x ${fora.score}` : 'vs';
                const data = new Date(j.date).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Maputo' });
                return `• ${casa?.team?.displayName || '?'} *${placar}* ${fora?.team?.displayName || '?'}\n  _${estado} • ${data}_`;
            }).join('\n\n');
            await sock.sendMessage(from, {
                text: `⚽ *${nomeLiga}*\n\n${lista}\n\nFonte: ESPN${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
