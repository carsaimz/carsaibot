/**
 * commands/about.js - Sobre o CarsaiBot (versão compacta para o WhatsApp)
 *
 * A apresentação DETALHADA vive em dois lugares: a página "Sobre o bot" do
 * painel web (/sobre) e o arquivo ABOUT.md no repositório. Aqui no chat o
 * texto fica mais curto de propósito (não é um wall of text), mas continua
 * cobrindo tudo: identidade, capacidades, aluguel, anti-ban, painel,
 * configuração, apoio e dados ao vivo.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const config = require('../configuration');
const { footer, caixaMulti, centro } = require('../lib/utils');

/** Conta os comandos reais carregados (ficheiros válidos na pasta commands/). */
function contarComandos() {
    try {
        return fs.readdirSync(__dirname)
            .filter(f => f.endsWith('.js') && !f.startsWith('_'))
            .length;
    } catch (_) {
        return 0;
    }
}

module.exports = {
    nome: "about",
    descricao: "Apresenta o bot em detalhe: funcionalidades, capacidades e contactos",
    categoria: "informacao",
    aliases: ["sobre", "sobreobot", "capacidades", "funcionalidades", "oquefaz"],
    exemplo: "!about",
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const totalCmds = contarComandos();
        const uptimeMin = Math.floor(process.uptime() / 60);
        const ramMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
        const delay = `${(config.messageDelay / 1000).toFixed(0)}-${((config.messageDelay + config.messageJitter) / 1000).toFixed(0)}s`;

        const texto = `${caixaMulti([
            `🤖 *SOBRE O ${config.botName.toUpperCase()}*`,
            `(v${config.versao})`,
        ])}

*1. QUEM SOU EU?*
Sou o *${config.botName}* — um bot completo para WhatsApp criado em Moçambique, parte do ecossistema *Carsai Mozambique (CarsaiMz)*.
Desenvolvido pela *CarsaiDev* com Baileys (WhatsApp Web) e Node.js ${process.version.split('.')[0]} — sem WhatsApp Business API nem servidores pagos.

🧑‍💻 *Desenvolvedor:* CarsaiDev
🏢 *Organização:* Carsai Mozambique
🇲🇿 *País:* Moçambique
📦 *Versão:* ${config.versao}
📚 *Repositório:* github.com/carsaimz/carsaibot
🌐 *Site oficial:* ${config.siteOficial}
🔗 *Hub de projetos:* ${config.siteSecundario}
🚀 *Painel web:* ${config.dashboard.publicUrl}

*2. O QUE SEI FAZER?* (${totalCmds} comandos — use !menu)

📱 *Multi-contas (multi-device)* — vários números no mesmo bot, cada um com sessão própria: !contas
🧾 *Aluguel e duração* — alugo o bot por horas/dias: !alugar <número> 7d | 1h | teste; no fim do tempo a sessão encerra e só o dono reativa (!contas renovar)
🧠 *IA multi-provedor* — !ia, !imgia, !pergunta (fallback grátis, troca automática de provedor)
📖 *Fé* — Bíblia completa (!biblia, !versiculo, !salmo) e islâmica (!alcorao, !hadith, !salat, !hijri, !qibla)
👥 *Grupos* — abrir/fechar, membros, admins, anti-link, boas-vindas
📥 *Downloads* — YouTube, TikTok, Instagram, Facebook, Spotify, MediaFire, Mega, Drive
📢 *Canais* — leio só os canais registados pelo dono (!canais, !canalid, !postcanal)
🛠️ *Utilidades* — clima, câmbio, cripto, ciência, esportes, livros, tradução, figurinhas, TTS, jogos e mais

*3. POR QUE SOU SEGURO? (anti-ban)*
• Fila de envio com atraso de *${delay}* entre mensagens
• Simulo *"Digitando..."* antes de responder
• Limites anti-spam por usuário e por grupo
• Nos grupos, só respondo onde sou *administrador*
• A sessão sobrevive a reinícios e deploys — só é limpa se o número for desvinculado do WhatsApp ou se o dono pedir

*4. PAINEL WEB (dashboard)*
Painel profissional que corre junto comigo:
📊 estatísticas e gráficos ao vivo • 📱 pareamento por código/QR
👥 multi-contas e aluguel (adicionar, renovar, remover)
⚙️ quase todas as configurações direto no navegador (sem terminal)
💡 Acesse: ${config.dashboard.publicUrl}

*5. ME APOIE* 🤝
• e-Mola: 874512581 (Carimo) • M-Pesa: 847545020 (CARIMO) • m-Kesh: 835020143 (Carimo)
Use *${config.prefix}apoiar* para os detalhes.

*6. COMEÇAR AGORA*
Digite *${config.prefix}menu* para ver todos os comandos por categoria.

📊 *Agora:* online há ${uptimeMin} min • RAM ${ramMB} MB • ${os.platform()}-${os.arch()} • Node ${process.version}

${centro('💡 *Parte do ecossistema CarsaiMz — feito em Moçambique*')}${footer()}`;

        // Envia a LOGO (assets/logo.jpg) com o texto por cima (caption);
        // se falhar (arquivo ausente), cai para texto simples.
        try {
            const logoPath = path.resolve(__dirname, '..', config.logo || 'assets/logo.jpg');
            if (fs.existsSync(logoPath)) {
                const logo = fs.readFileSync(logoPath);
                return await sock.sendMessage(from, { image: logo, caption: texto }, { quoted: msg });
            }
            throw new Error('logo ausente');
        } catch (_) {
            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        }
    }
};
/* CarsaiBot - carsai - CarsaiDev */
