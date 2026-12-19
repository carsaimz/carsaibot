# 🤖 ABOUT — CarsaiBot

Apresentação detalhada do **CarsaiBot** (v0.2.0) — a mesma informação da página *Sobre o bot* do painel web e do comando `!about` no WhatsApp, em versão completa para leitura no repositório.

---

## 1. O que é

O CarsaiBot é um **bot completo para WhatsApp** criado em Moçambique, parte do ecossistema **Carsai Mozambique (CarsaiMz)**. Foi desenvolvido pela **CarsaiDev** usando a biblioteca **Baileys** (WhatsApp Web multi-device) e **Node.js** — não precisa de WhatsApp Business API, de números empresariais pagos nem de serviços externos.

- **Desenvolvedor:** CarsaiDev
- **Organização:** Carsai Mozambique (CarsaiMz)
- **País:** Moçambique
- **Versão atual:** 0.2.0 (a versão incrementa a cada atualização — ver [CHANGELOG.md](CHANGELOG.md))
- **Repositório:** github.com/carsaimz/carsaibot
- **Site oficial:** carsaimz.vercel.app · **Hub de projetos:** carsaidev.vercel.app

## 2. Capacidades

### 📱 Multi-contas (multi-device)
- Vários números de WhatsApp no **mesmo processo**, cada um com sessão, socket e fila anti-ban próprios.
- Adicionar/gerir pelo chat (`!contas`) ou pelo painel web (código de pareamento pelo número; QR só sob pedido).
- Limite de contas configurável (`maxContas`); sessões individuais em `lib/sessions/<id>/`.

### 🧾 Aluguel e duração de sessão
- Alugue o bot por **horas ou dias**: `!alugar <número> 7d|1h|teste` (teste = 30 min; sem período = indeterminado), ou `!contas add <número> [período]`.
- No fim do tempo a **sessão é encerrada** automaticamente e a conta não reconecta — **apenas o dono reativa** (`!contas renovar` ou botão *Renovar* no painel).
- Os donos recebem aviso automático quando um aluguel expira.

### 🧠 Inteligência Artificial
- IA integrada com **fallback gratuito** (funciona sem chave).
- **Multi-provedor**: Gemini, GPT, OpenRouter, FreeLLMAPI, Z.ai — troca automática quando um provedor falha (sem erro 400 travando).
- Comandos: `!ia`, `!imgia` (gera imagens), `!pergunta`, `!semoji`. Configuração pelo chat (`!config ia`) ou painel.

### 📖 Fé e religião
- **Bíblia completa em português** (`!biblia`, `!versiculo`, `!salmo`, `!proverbio`, `!evangelho`, `!devocional`, `!oracao`).
- **Islamismo**: Alcorão árabe + português (`!alcorao`), hadiths autênticos (`!hadith`), horários de oração (`!salat`), calendário Hijri (`!hijri`), direção de Meca (`!qibla`), súplicas (`!dua`), índice de fé (`!fe`).

### 👥 Gestão de grupos
Abrir/fechar, adicionar/remover membros, promover/rebaixar admins, anti-link automático, descrição, boas-vindas/despedida (ligáveis no site), marcar todos. **Responde em todos os grupos por padrão**; se quiser o modo restrito (só onde é administrador), ligue `requireBotAdminInGroups` no site (Configurações) ou com `!config` no chat.

### 📥 Downloads
YouTube (MP3/MP4), TikTok, Instagram, Facebook, Spotify, MediaFire, Mega, Google Drive, Pinterest, imagens/vídeos/áudios, conversões (sticker → imagem, áudio → MP3, texto → PDF).

### 📢 Canais e comunidades
- Lê e responde **apenas nos canais registados pelo dono** (`!canais add`), não em qualquer newsletter.
- `!canalid` converte link de convite em ID; `!postcanal` publica em todos os canais registados.

### 🛠️ Utilidades, ciência e diversão
Calculadora, câmbio, cripto, clima, notícias, tradução, Wikipedia, dicionário, horários, lembretes, senhas, QR code, IP, DDD, feriados; ciência/espaço (`!iss`, `!astronautas`, `!lancamento`, `!lua`, `!sol`, `!ar`); esportes (`!futebol`, `!nba`); saúde (`!imc`, `!agua`); jogos e interações (`!quiz`, `!jokenpo`, `!sorteio`, `!sticker`, `!tts`, figurinhas, memes…).

**Total: 200+ comandos em 15 categorias** (`informacao`, `diversao`, `grupos`, `admin`, `saude`, `religiao`, `utilidades`, `dono`, `pesquisa`, `ciencia`, `jogos`, `multimidia`, `dev`, `download`, `esportes`) — com **aliases** em português e inglês.

## 3. Segurança e anti-ban

- **Fila de envio** com atraso entre mensagens (padrão 5–10 s) + simulação de *"Digitando..."* — comportamento humano, proteção contra banimento.
- Limites anti-spam por usuário (cooldown) e por chat (comandos/minuto).
- **Sessão durável:** sobrevive a reinícios, quedas de rede e deploys. Só é limpa na desvinculação no WhatsApp (loggedOut/401) ou por pedido do dono — e vai para uma lixeira recuperável (`lib/sessions/.lixeira`).
- **Sem QR infinito:** contas sem sessão ficam em *"Aguardando pareamento"*; QR só quando o dono pede.
- Reconexão automática com backoff exponencial; higiene de sockets por "geração" (nunca dois sockets para a mesma conta).
- Sistema de **donos** (dois números padrão + extras pelo chat/site); comandos sensíveis são exclusivos de dono.

## 4. Painel web (dashboard)

Corre **junto com o bot**, no mesmo processo e porta (0.0.0.0) — funciona em hospedagem, PC e Termux:

- Estatísticas ao vivo: uptime, mensagens recebidas/enviadas, erros, memória, gráficos (por hora, por tipo de conversa, comandos mais usados).
- **Números & contas:** adicionar número com duração/aluguel, código de pareamento, QR sob pedido, limpar sessão, reconectar, **renovar**, remover, reiniciar tudo.
- **Configurações:** quase todas as configurações do bot pelo navegador (sem terminal), incluindo IA com teste ao vivo.
- Comandos com busca, canais, donos e logs com filtro por nível.
- Login por senha (troque a padrão); páginas renderizadas no servidor (sem conteúdo duplicado).

## 5. Configuração

Tudo detalhado em [DOCUMENTATION.md §6](DOCUMENTATION.md). Resumo:

- **No site** (página *Configurações*) ou no chat (`!config set <chave> <valor>`) — aplica na hora e persiste em `database/config.json`.
- **Por ambiente:** variáveis como `BOT_NUMBER`, `OWNER_NUMBERS`, `DASH_PASSWORD`, `PORT` (ver `configuration.js`).
- **IA:** provedor/modelo/chave em `database/ai.json` (fora do git).

## 6. Arquitetura (resumo)

```
WhatsApp ⇄ Baileys (socket por conta) ⇄ fila anti-ban ⇄ comandos (commands/*.js)
                │
                ├─ lib/accounts.js  — multi-contas + períodos/aluguel
                ├─ lib/botstate.js  — estado por conta (QR sob pedido, pareamento)
                ├─ lib/queue.js     — delay + "Digitando..."
                ├─ lib/dashboard.js — API do painel (Express, mesma porta)
                └─ database/        — sessões, contas, overrides, estatísticas
```

Node.js ≥ 18 · Express · Baileys 7 · Chart.js (painel) · QRenCode (QR sob pedido).

## 7. Apoie o projeto 🤝

O bot é gratuito e mantido com esforço próprio:

- **e-Mola:** 874 512 581 (Carimo)
- **M-Pesa:** 847 545 020 (CARIMO)
- **m-Kesh:** 835 020 143 (Carimo)

## 8. Créditos e licença

- Implementação **100% de autoria de CarsaiDev** — ao utilizar ou derivar, mantenha os créditos ao autor original.
- Licença: ISC (ver `package.json`).
- Comunidade e suporte: suporte.carsaimz@gmail.com · carsaimz.vercel.app · carsaidev.vercel.app

---

CarsaiBot v0.2.0 — feito com dedicação em Moçambique 🇲🇿
