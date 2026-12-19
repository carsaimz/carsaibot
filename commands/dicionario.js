/**
 * commands/dicionario.js - Dicionário de português (API pública: dicionario-aberto.net)
 *
 * Uso: !dicionario casa
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

function limparXml(xml) {
    return String(xml || '')
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

module.exports = {
    nome: 'dicionario',
    descricao: 'Definição de palavra em português (Dicionário Aberto)',
    categoria: 'pesquisa',
    aliases: ['definicao', 'dicionario pt'],
    exemplo: '!dicionario casa',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const palavra = (args[0] || '').toLowerCase();
        if (!palavra) {
            return sock.sendMessage(from, {
                text: `📖 *Dicionário de português*\n\nUso: *!dicionario <palavra>*\nEx: !dicionario casa${footer()}`
            }, { quoted: msg });
        }
        try {
            const d = await getJSON(`https://api.dicionario-aberto.net/word/${encodeURIComponent(palavra)}`);
            if (!Array.isArray(d) || !d.length) throw new Error('palavra não encontrada');
            const definicoes = d
                .slice(0, 4)
                .map(entrada => limparXml(entrada.xml))
                .filter(t => t.length > 2)
                .slice(0, 4);
            if (!definicoes.length) throw new Error('sem definições');
            await sock.sendMessage(from, {
                text: `📖 *${palavra}*\n\n${definicoes.map((def, i) => `${i + 1}. ${def}`).join('\n\n')}\n\nFonte: Dicionário Aberto${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, {
                text: `❌ ${e.message === 'palavra não encontrada' ? `Palavra "${palavra}" não encontrada no dicionário.` : `Erro: ${e.message}`}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
