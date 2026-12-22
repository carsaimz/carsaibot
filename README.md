# 🚀 CarsaiBot — WhatsApp Bot Profissional & Modular

Bot para WhatsApp robusto e completo, criado pela **CarsaiDev** (Carsai Mozambique) com Baileys + Node.js.
**200+ comandos** em 15 categorias, multi-contas (multi-device) com **aluguel por horas/dias**, painel web integrado, IA multi-provedor e sessão que sobrevive a reinícios e deploys — sem WhatsApp Business API e sem servidores pagos.

![Version](https://img.shields.io/badge/version-0.2.0-blue)
![Commands](https://img.shields.io/badge/comandos-200%2B-brightgreen)
![Node](https://img.shields.io/badge/node-%3E%3D18-green)
![License](https://img.shields.io/badge/license-ISC-orange)
![CarsaiDev](https://img.shields.io/badge/Made%20by-CarsaiDev-red)

> **🔗 Créditos:** implementação 100% de autoria de CarsaiDev. Ao utilizá-la ou derivá-la, mantenha os créditos ao autor original.

---

## ⚡ Início rápido

```bash
# 1. Instalar dependências
npm install

# 2. Arrancar o bot
npm start
```

- **Terminal (Termux/PC):** na primeira execução da conta principal o bot pede o **número de telefone** e mostra um **código de pareamento de 8 dígitos** (WhatsApp → Aparelhos ligados → Ligar com número de telefone). O QR só é gerado se você pedir — nada de QR infinito.
- **Hospedagem/deploys:** defina o número com `BOT_NUMBER=2588xxxxxxxx npm start` ou pareie pelo **painel web** (sobe automaticamente junto com o bot, em `0.0.0.0:8080` — na plataforma use a porta que ela injeta via `PORT`/`SERVER_PORT`, ex: 13221).
- **Painel:** abra `http://localhost:8080` (ou o subdomínio da plataforma). Senha padrão: `carsaidev` — **troque** com `!config set dashboard.password <nova>` ou na página Configurações.

## ✨ O que o bot faz

| Área | Destaques |
|---|---|
| 📱 Multi-contas | Vários números no mesmo processo (`!contas`), sessão própria por número, código de pareamento pelo painel |
| 🧾 Aluguel/duração | `!alugar <número> 7d` (ou `1h`, `teste` = 30 min; sem prazo = indeterminado). No fim, a sessão encerra e só o dono reativa (`!contas renovar`) |
| 🧠 IA | Multi-provedor (Gemini, GPT, OpenRouter, FreeLLMAPI, Z.ai) com fallback gratuito e troca automática (`!ia`, `!imgia`) |
| 📖 Fé | Bíblia completa, Alcorão, hadiths, horários de oração, Hijri, qibla |
| 👥 Grupos | **Só responde em grupos aprovados pelo dono** (`!aprovargrupo` / página Grupos), abrir/fechar, membros, admins, anti-link, boas-vindas (ligáveis no site) |
| 🎌 Animes | Catálogo de Animes Grátis (`!animes`): busca, detalhes, **links dos episódios** para assistir no navegador, listas em alta/novos/dublados, gêneros, sessão de episódios |
| 🎬 Comando Play | `!filme` `!serie` `!assistir`: infos do TMDB + **links diretos para assistir** (e baixar) extraídos do comandoplay.tv — séries com botões por temporada e episódio a episódio; filmes legais de domínio público em `!dominiopublico` |
| 📥 Downloads | YouTube, TikTok, Instagram, Facebook, Spotify, MediaFire, Mega, Drive |
| 🤖 Botões interativos | Menus e listas com botões reais do WhatsApp (quick reply/listas — formato atual, não o tipo descontinuado) |
| 📢 Canais | Lê apenas os canais registados pelo dono (`!canais`, `!canalid`, `!postcanal`) |
| 🛠️ Utilidades | Clima, câmbio, cripto, ciência/espaço, esportes, saúde, livros, tradução, figurinhas, TTS, jogos, APIs públicas |
| 🖥️ Painel web | Estatísticas, gráficos, contas/aluguéis, **quase todas as configurações pelo navegador**, logs ao vivo |

## 🔐 Segurança da sessão (importante)

- A sessão **sobrevive a reinícios, quedas de rede e deploys**.
- Só é limpa quando o número é **desvinculado no WhatsApp** (loggedOut/401) ou quando o **dono pede** (site/`!contas limpar`) — nesse caso vai para uma lixeira recuperável.
- Nunca há QR girando sozinho: contas sem sessão ficam no estado **"Aguardando pareamento"** até o dono pedir o código (site ou `!contas parear`).

## 📚 Documentação

| Arquivo | Conteúdo |
|---|---|
| [DOCUMENTATION.md](DOCUMENTATION.md) | Manual completo: instalação, configuração, multi-contas, aluguel, painel, solução de problemas |
| [ABOUT.md](ABOUT.md) | Apresentação detalhada do bot |
| [CHANGELOG.md](CHANGELOG.md) | Histórico de versões — a versão incrementa a cada atualização |
| `!menu` / `!ajuda` | Todos os comandos no próprio WhatsApp |

## 🔗 Links oficiais

- Site: **carsaimz.vercel.app** · Hub: **carsaidev.vercel.app**
- Repositório: **github.com/carsaimz/carsaibot**
- Apoio: e-Mola 874 512 581 · M-Pesa 847 545 020 · m-Kesh 835 020 143 (Carimo)

---

CarsaiBot v0.4.0 — desenvolvido por **CarsaiDev** 🇲🇿
