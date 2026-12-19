/**
 * commands/cep.js - Busca endereço por CEP brasileiro (API pública: ViaCEP)
 *
 * Uso: !cep 01001000
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'cep',
    descricao: 'Endereço por CEP do Brasil (ViaCEP)',
    categoria: 'utilidades',
    aliases: ['viacep', 'codigo postal'],
    exemplo: '!cep 01001000',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const cep = (args[0] || '').replace(/\D/g, '');
        if (cep.length !== 8) {
            return sock.sendMessage(from, {
                text: `📮 *Busca por CEP (Brasil)*\n\nUso: *!cep 01001000* (8 dígitos)${footer()}`
            }, { quoted: msg });
        }
        try {
            const d = await getJSON(`https://viacep.com.br/ws/${cep}/json/`);
            if (d.erro) throw new Error('CEP não encontrado');
            await sock.sendMessage(from, {
                text: `📮 *CEP ${d.cep}*\n\n• Rua: ${d.logradouro || '—'}\n• Bairro: ${d.bairro || '—'}\n• Cidade: ${d.localidade || '—'}\n• Estado: ${d.uf || '—'}\n• DDD: ${d.ddd || '—'}${footer()}`
            }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ CEP não encontrado ou erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
