/**
 * commands/about.js - Sobre o CarsaiBot: identidade, funcionalidades e capacidades
 *
 * Comando detalhado que apresenta o bot por completo: o que é, quem desenvolve,
 * tudo o que sabe fazer (IA, grupos, downloads, canais, painel web, segurança),
 * números de apoio e links oficiais do ecossistema CarsaiMz.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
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
    aliases: ["sobre", "sobrecbot", "sobreobot", "capacidades", "funcionalidades", "oquefaz"],
    exemplo: "!about",
    executar: async (sock, msg) => {
        const from = msg.key.remoteJid;
        const totalCmds = contarComandos();
        const uptimeMin = Math.floor(process.uptime() / 60);
        const ramMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
        const delay = `${(config.messageDelay / 1000).toFixed(0)}-${((config.messageDelay + config.messageJitter) / 1000).toFixed(0)}s`;

        const texto = `${caixaMulti([
            `🤖 *SOBRE O ${config.botName.toUpperCase()}*`,
            `(${config.versao}) • apelido cbot`,
        ])}

*1. QUEM SOU EU?*
Sou o *${config.botName}* (apelido *cbot*), um bot completo para WhatsApp criado em Moçambique, parte do ecossistema *CarsaiMz*.
Fui desenvolvido pela *CarsaiDev* com a biblioteca Baileys (WhatsApp Web) e Node.js ${process.version.split('.')[0]} — sem precisar de WhatsApp Business API nem de servidores pagos.

🧑‍💻 *Desenvolvedor:* CarsaiDev
🏢 *Organização:* Carsai Mozambique
🇲🇿 *País:* Moçambique
📦 *Versão:* ${config.versao}
📚 *Repositório:* github.com/carsaimz/carsaibot
🌐 *Site oficial:* ${config.siteOficial}
🔗 *Hub de projetos:* ${config.siteSecundario}
🚀 *Painel web:* ${config.dashboard.publicUrl}

*2. O QUE SEI FAZER?* (${totalCmds} comandos — use !menu)

🧠 *Inteligência Artificial*
• Conversa com IA integrada (fallback grátis, sem chave)
• Multi-provedor: Gemini, GPT, OpenRouter, FreeLLMAPI, Z.ai
• Sem erro 400: se um provedor cai, troca automaticamente
• Configurável no chat (!config ia) ou no painel web
• !ia, !imgia (gera imagens), !pergunta, !semoji

👥 *Gestão de grupos (admin)*
• Abrir/fechar grupo, adicionar/remover membros
• Promover/rebaixar admins, listar administradores
• *Anti-link* automático, descrição, boas-vindas
• Marcar todos, remover quem sai, proteção anti-ban

📥 *Downloads*
• YouTube (MP3/MP4), TikTok, Instagram, Facebook
• Spotify, MediaFire, Mega, Google Drive
• Pinterest, imagens, vídeos e áudios

📢 *Canais e comunidades*
• Responde comandos em *canais* (newsletters) onde sou admin
• Dono publica em todos os canais registados (!postcanal)
• !canais add — regista canal por link, resposta ou encaminhada
• !canalid — converte link de convite em ID @newsletter

🛠️ *Utilidades*
• Calculadora, câmbio, cripto, clima, notícias
• Tradução, Wikipedia, horário, lembretes, senha
• QR code, PDF, base64, encurtador de links, IP

🎨 *Multimídia e diversão*
• Figurinhas (stickers) a partir de foto/vídeo
• Texto em fala (TTS) e transcrição de áudio
• Jogos: dado, cara ou coroa, apostas, sorteio
• Interações: abraço, beijo, piadas, animes, filmes

🔐 *Segurança e poder do dono*
• Sistema de *donos*: só 258 8xx xxx gerem o bot (!dono)
• Comandos exclusivos: broadcast, eval, backup, logs
• Configuração ao vivo do bot pelo chat (!config set)
• Recarregar comandos sem reiniciar (!atualizarcmd)

*3. POR QUE SOU SEGURO? (anti-ban)*
• Fila de envio com atraso de *${delay}* entre mensagens
• Simulo *"Digitando..."* antes de responder (parece humano)
• Limites anti-spam por usuário e por grupo
• Nos grupos, só respondo onde sou *administrador*
• Reconexão automática com backoff exponencial

*4. PAINEL WEB (dashboard)*
Tenho um painel profissional que corre junto comigo:
📊 estatísticas e gráficos em tempo real
📱 pareamento por QR *ou* código de 8 dígitos pelo navegador
⚙️ configurações, donos, canais, IA e logs ao vivo
💡 Acesse: ${config.dashboard.publicUrl}

*5. ME APOIE* 🤝
Sou gratuito e mantido com esforço próprio:
• e-Mola: 874512581 (Carimo)
• M-Pesa: 847545020 (CARIMO)
• m-Kesh: 835020143 (Carimo)
Use *${config.prefix}apoiar* para os detalhes.

*6. COMEÇAR AGORA*
Digite *${config.prefix}menu* para ver todos os comandos
por categoria, ou *${config.prefix}ajuda* com uma dúvida.

📊 *Neste momento:* online há ${uptimeMin} min • RAM ${ramMB} MB
🖥️ *Servidor:* ${os.platform()}-${os.arch()} • Node ${process.version}

${centro('💡 *Parte do ecossistema CarsaiMz — feito com dedicação em Moçambique*')}${footer()}`;

        // Envia a LOGO nova (carsaibot.png) com o texto por cima (caption);
        // se falhar (ex: arquivo ausente), cai para texto simples.
        try {
            const logoPath = path.resolve(__dirname, '..', config.logo || 'assets/carsaibot.png');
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
/* CarsaiBot - cbot - carsai - CarsaiDev */
