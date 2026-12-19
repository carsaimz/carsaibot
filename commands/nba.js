/**
 * commands/nba.js - Resultados da NBA (API pública: ESPN)
 *
 * Uso: !nba
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

const UA_ESPN = { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120', Accept: 'application/json' } };

module.exports = {
    nome: 'nba',
    descricao: 'Jogos e resultados da NBA (basquete)',
    categoria: 'esportes',
    aliases: ['basquete', 'basketball'],
    exemplo: '!nba',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard', UA_ESPN);
            const jogos = (d?.events || []).slice(0, 8);
            if (!jogos.length) {
                return sock.sendMessage(from, {
                    text: `🏀 *NBA*\n\nSem jogos hoje (época de descanso).\n💡 A temporada normal corre de outubro a abril.${footer()}`
                }, { quoted: msg });
            }
            const lista = jogos.map(j => {
                const comp = j.competitions?.[0];
                const casa = comp?.competitors?.[0];
                const fora = comp?.competitors?.[1];
                const estado = j.status?.type?.shortDetail || '';
                const placar = casa?.score != null ? `${casa.score} x ${fora.score}` : 'vs';
                return `• ${casa?.team?.displayName || '?'} *${placar}* ${fora?.team?.displayName || '?'}\n  _${estado}_`;
            }).join('\n\n');
            await sock.sendMessage(from, {
                text: `🏀 *NBA — jogos de hoje*\n\n${lista}\n\nFonte: ESPN${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
