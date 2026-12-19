/**
 * commands/github.js - Informação de utilizador/repositório GitHub
 * (API pública: api.github.com)
 *
 * Uso:
 *   !github torvalds            — perfil de utilizador
 *   !github repo whatsapp/baileys — ficha de repositório
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { getJSON } = require('../lib/api');
const { footer } = require('../lib/utils');

module.exports = {
    nome: 'github',
    descricao: 'Ficha de utilizador ou repositório do GitHub',
    categoria: 'pesquisa',
    aliases: ['gh', 'git hub'],
    exemplo: '!github repo whatsapp/baileys',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        if (!args.length) {
            return sock.sendMessage(from, {
                text: `🐙 *GitHub*\n\nUso:\n• *!github <usuário>* — perfil\n• *!github repo <usuário/repo>* — repositório\n\nEx: !github torvalds\n    !github repo whatsapp/baileys${footer()}`
            }, { quoted: msg });
        }
        try {
            if (args[0].toLowerCase() === 'repo' && args[1]) {
                const d = await getJSON(`https://api.github.com/repos/${args[1]}`, {
                    headers: { Accept: 'application/vnd.github+json' },
                });
                const fmt = (n) => Number(n || 0).toLocaleString('pt-PT');
                return sock.sendMessage(from, {
                    text: `🐙 *${d.full_name}*\n\n📝 ${d.description || 'Sem descrição.'}\n\n⭐ Stars: ${fmt(d.stargazers_count)}\n🍴 Forks: ${fmt(d.forks_count)}\n🐛 Issues abertas: ${fmt(d.open_issues_count)}\n🧠 Linguagem: ${d.language || '—'}\n📅 Criado: ${new Date(d.created_at).toLocaleDateString('pt-PT')}\n\n🔗 ${d.html_url}${footer()}`
                }, { quoted: msg });
            }

            const d = await getJSON(`https://api.github.com/users/${args[0]}`, {
                headers: { Accept: 'application/vnd.github+json' },
            });
            const fmt = (n) => Number(n || 0).toLocaleString('pt-PT');
            await sock.sendMessage(from, {
                text: `🐙 *${d.name || d.login}* (@${d.login})\n\n${d.bio || 'Sem bio.'}\n\n📦 Repos públicos: ${fmt(d.public_repos)}\n👥 Seguidores: ${fmt(d.followers)}\n➡️ Seguindo: ${fmt(d.following)}\n📍 Local: ${d.location || '—'}\n📅 No GitHub desde: ${new Date(d.created_at).toLocaleDateString('pt-PT')}\n\n🔗 ${d.html_url}${footer()}`
            }, { quoted: msg });
        } catch (e) {
            const nf = e.response?.status === 404;
            await sock.sendMessage(from, {
                text: nf ? '❌ Não encontrado. Verifique o nome do usuário/repositório.' : `❌ Erro (limite da API pode ter batido): ${e.message.slice(0, 60)}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
