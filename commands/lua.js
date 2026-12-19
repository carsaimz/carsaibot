/**
 * commands/lua.js - Fase da Lua de hoje (cálculo local, sem API)
 *
 * Uso: !lua
 *
 * Algoritmo: ciclo sinódico (~29,53 dias) contado da Lua Nova de referência.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const FASES = [
    { nome: 'Lua nova 🌑', desc: 'ideal para planear e descansar' },
    { nome: 'Crescente ilumina 🌒', desc: 'a lua cresce — bom para começar coisas' },
    { nome: 'Quarto crescente 🌓', desc: 'metade iluminada a crescer' },
    { nome: 'Gibosa crescente 🌔', desc: 'quase cheia' },
    { nome: 'Lua cheia 🌕', desc: 'máxima luz — boa para longas caminhadas à noite' },
    { nome: 'Gibosa minguante 🌖', desc: 'começa a diminuir' },
    { nome: 'Quarto minguante 🌗', desc: 'metade iluminada a diminuir' },
    { nome: 'Minguante estreita 🌘', desc: 'pouca luz' },
];

module.exports = {
    nome: 'lua',
    descricao: 'Fase da Lua de hoje (cálculo astronómico local)',
    categoria: 'ciencia',
    aliases: ['fasedalua', 'moon'],
    exemplo: '!lua',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        // Referência: Lua nova em 2000-01-06 18:14 UTC = 947185280 s
        const agora = Date.now() / 1000;
        const ciclo = 29.530588 * 86400;
        const dias = ((agora - 947185280) % ciclo) / 86400;
        const idx = Math.floor((dias / ciclo) * 8 + 0.5) % 8;
        const idade = dias.toFixed(1);
        const iluminacao = Math.round((1 - Math.cos(2 * Math.PI * dias / 29.530588)) / 2 * 100);

        await sock.sendMessage(from, {
            text: `🌙 *Fase da Lua de hoje*\n\n${FASES[idx].nome}\n• Idade do ciclo: ${idade} dias\n• Iluminação: ~${iluminacao}%\n• Nota: ${FASES[idx].desc}\n\n📅 Próxima lua cheia: ${Math.max(0, Math.ceil((29.530588 / 2) - dias))} dias${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
