/**
 * commands/universidade.js - Busca universidades por país (API pública: universities.hipolabs.com)
 *
 * Uso:
 *   !universidade Mozambique
 *   !universidade Portugal informatica (filtro por nome)
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer, caixaMulti } = require('../lib/utils');

module.exports = {
    nome: "universidade",
    descricao: "Busca universidades por país e nome (base mundial)",
    categoria: "informacao",
    aliases: ["universidades", "faculdades", "faculdade", "uni"],
    exemplo: "!universidade Mozambique",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        if (!args.length) {
            return sock.sendMessage(from, {
                text: `🎓 *Busca de universidades*\n\n*Uso:* !universidade <país> [nome]\n*Exemplos:*\n• !universidade Mozambique\n• !universidade Portugal Lisboa\n\n🌐 Fonte: universities.hipolabs.com${footer()}`
            }, { quoted: msg });
        }

        const pais = args[0];
        const filtroNome = args.slice(1).join(' ').toLowerCase();

        try {
            const resp = await axios.get('https://universities.hipolabs.com/search', {
                params: { country: pais },
                timeout: 20000,
            });
            let lista = resp.data || [];
            if (filtroNome) {
                lista = lista.filter(u =>
                    String(u.name || '').toLowerCase().includes(filtroNome) ||
                    String(u['state-province'] || '').toLowerCase().includes(filtroNome)
                );
            }
            if (!lista.length) {
                return sock.sendMessage(from, { text: `❌ Nenhuma universidade encontrada${filtroNome ? ` com "${filtroNome}"` : ''} em "${pais}".${footer()}` }, { quoted: msg });
            }

            const top = lista.slice(0, 8).map((u, i) => {
                const site = (u.web_pages || [])[0];
                return `*${i + 1}.* 🎓 *${u.name}*\n   🏛️ ${u['state-province'] || u.country || '-'}${site ? `\n   🌐 ${site}` : ''}`;
            }).join('\n\n');

            const texto = `${caixaMulti(['🎓 *UNIVERSIDADES*', (pais.charAt(0).toUpperCase() + pais.slice(1)).substring(0, 28)])}\n\n${top}\n\n🔍 ${lista.length} resultado(s) — mostrando até 8${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: `❌ Erro ao buscar universidades: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - CarsaiDev */
