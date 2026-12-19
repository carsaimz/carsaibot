/**
 * commands/pessoa.js - Identidade fictícia aleatória (API pública: randomuser.me)
 *
 * Uso: !pessoa
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON, baixarImagem } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'pessoa',
    descricao: 'Identidade fictícia (para testes e exemplos)',
    categoria: 'diversao',
    aliases: ['identidade', 'fakeuser'],
    exemplo: '!pessoa',
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        try {
            const d = await getJSON('https://randomuser.me/api/?inc=name,location,picture,dob,gender,nat,phone,email');
            const p = d?.results?.[0];
            if (!p) throw new Error('sem dados');
            const nome = `${p.name?.first || ''} ${p.name?.last || ''}`.trim();
            const nasc = new Date(p.dob?.date).toLocaleDateString('pt-PT');
            let caption = `🧑 *Identidade fictícia*\n\n` +
                `• Nome: *${nome}*\n• Género: ${p.gender === 'male' ? 'Masculino' : 'Feminino'}\n` +
                `• Idade: ${p.dob?.age} anos (nasc. ${nasc})\n` +
                `• País: ${p.location?.country || p.nat || '—'}\n` +
                `• Cidade: ${p.location?.city || '—'}\n` +
                `• Email: ${p.email || '—'}\n` +
                `• Telefone: ${p.phone || '—'}\n\n⚠️ Pessoa inventada — use só para testes.${footer()}`;

            const foto = p.picture?.large || p.picture?.medium;
            if (foto) {
                try {
                    const img = await baixarImagem(foto);
                    return await sock.sendMessage(from, { image: img, caption }, { quoted: msg });
                } catch (_) { /* texto */ }
            }
            await sock.sendMessage(from, { text: caption }, { quoted: msg });
        } catch (e) {
            await sock.sendMessage(from, { text: `❌ Erro: ${e.message}${footer()}` }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
