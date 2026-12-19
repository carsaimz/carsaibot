# 🚀 CarsaiBot - WhatsApp Bot Profissional & Modular

![Logo do CarsaiBot](assets/carsaibot.svg)

**🔗 Base de Código Original:** Esta implementação é 100% de autoria de CarsaiDev. Ao utilizá-la ou derivá-la, é fundamental manter os créditos ao autor original. O compartilhamento de conhecimento fortalece a comunidade de desenvolvimento.

Um bot para WhatsApp robusto, construído com foco em performance, facilidade de manutenção e escalabilidade. Agora com **200+ comandos** organizados em 15 categorias, sistema de economia, downloads avançados, Bíblia/Alcorão completos e muito mais. Desenvolvido seguindo as melhores práticas para 2026, é a solução ideal para quem precisa de um sistema automatizado poderoso e estruturado.

![Version](https://img.shields.io/badge/version-0.1.0-blue)
![Commands](https://img.shields.io/badge/comandos-200+-brightgreen)
![Node](https://img.shields.io/badge/node-%3E%3D18-green)
![License](https://img.shields.io/badge/license-ISC-orange)
![CarsaiDev](https://img.shields.io/badge/Made%20by-CarsaiDev-red)

## ✨ Novidades da Versão 0.1.0

Esta versão é uma reescrita focada em **estabilidade**. As melhorias:

### 🆕 ATUALIZAÇÃO MAIS RECENTE (206 comandos: Bíblia completa, ciência, esportes, saúde e mais)
- ✅ **📚 De 129 para 206 comandos reais (724 nomes/aliases únicos, zero conflitos)** — o `!comandos`, `!menu` e o site agora contam com **206 comandos** em 15 categorias
- ✅ **✝️ Bíblia completa em português (bible.helloao.org, Bíblia Livre):** `!biblia <ref|aleatoria|livros>`, `!salmo [n] [versos]`, `!proverbio [n]`, `!evangelho`, `!devocional` (versículo + reflexão do dia), `!oracao [tema]` (10 temas), `!dua [n]` (súplicas islâmicas), `!fe` (índice de todos os comandos de fé)
- ✅ **🔬 Ciência & Espaço:** `!iss` (posição da Estação Espacial), `!astronautas` (quem está no espaço), `!lancamento` (próximos foguetões), `!lua` (fase da Lua, cálculo local), `!sol [cidade]` (nascer/pôr do sol), `!ar [cidade]` (qualidade do ar), `!populacao <país>`, `!covid [país]`, `!planeta [nome]`, `!numerofato <n>` (primo, romano, binário…), `!anofato <ano>` (história)
- ✅ **⚽ Esportes:** `!futebol [liga]` (Premier League, Champions, Portugal… via ESPN) e `!nba`
- ✅ **💚 Saúde:** `!imc` e `!agua` (hidratação por peso)
- ✅ **🎮 Diversão & jogos:** `!quiz` (banca PT de cultura geral + OpenTDB), `!jokenpo`, `!loteria`, `!equipa` (divide nomes em times), `!charada`, `!bola8`, `!sorte`, `!verdade`, `!desafio`, `!nunca`, `!numerologia`, `!signo`, `!nomes`, `!dica`, `!citacao`, `!motivacao`, `!conselho`, `!chucknorris`, `!fato`, `!fatogato`, `!fatocao`, `!raposa`, `!pato`, `!pessoa` (identidade fictícia)
- ✅ **🛠️ Utilidades:** `!cep`, `!ddd`, `!moedas` (Frankfurter/BCE), `!diasate`, `!idade`, `!fusos`, `!calendario`, `!contato`, `!regras`, `!reverter`, `!alternado`, `!fontes` (letras estilizadas), `!palavras`, `!hash` (SHA/MD5), `!binario`, `!morse`, `!receita` (TheMealDB com foto), `!cocktail` (TheCocktailDB), `!avatar` (DiceBear PNG), `!bandeira` (flagcdn)
- ✅ **🔍 Pesquisa:** `!manga` e `!personagem` (AniList com capa), `!github` (perfil/repo), `!dicionario` (Dicionário Aberto PT)
- ✅ **👥 Grupos:** `!grupoinfo`, `!setnome` (admin), `!resetlink` (admin), `!apagar` (deleta a mensagem respondida), `!reagir` (emoji na mensagem citada), `!perfil [@membro]`
- ✅ **🧹 Categorias normalizadas** (`Download`→`download`, `musica`→`download`, `midia/voz/figurinhas`→`multimidia`, `conversao/geral`→`utilidades`, `interacao`→`diversao`) e novas entradas no `!menu` (Ciência & Espaço, Esportes, Saúde)

### ATUALIZAÇÃO ANTERIOR (multi-contas, fé & religião, marca CarsaiBot)
- ✅ **📱 MULTI-CONTAS (multi-device) de verdade** — o bot agora corre **vários números de WhatsApp no MESMO processo**. A conta principal + contas extra (`database/accounts.json`), cada uma com sessão própria em `lib/sessions/<id>/` (a sessão antiga `lib/session_data` é **migrada automaticamente** — nada de re-escanear QR)
  - **No chat (só donos):** `!contas` (lista), `!contas add 258840000000` (pede código de pareamento e mostra no chat), `!contas rm <número|id>`, `!contas limpar <número|id>`, `!contas reiniciar <número|id>` — aliases `!conta`, `!numeros`, `!accounts`, `!multiconta`
  - **No site:** a página **"Números & contas"** (`/contas`, antiga `/conectar` que agora faz 301) mostra um cartão por conta com QR ao vivo, código de pareamento, estado, último erro e ações (pedir código, limpar sessão, reconectar, **remover conta**)
  - **API:** `GET/POST /api/accounts`, `POST /api/accounts/:id/pairing|wipe|restart`, `DELETE /api/accounts/:id`
- ✅ **🧹 Sessão auto-limpa TAMBÉM no arranque** — se o bot arranca e a conexão fecha **3 vezes seguidas sem nunca ter aberto** (o famoso erro "foi desconectado" logo ao iniciar), a sessão é considerada inválida e é **limpa automaticamente** — o bot volta sozinho ao pareamento (QR/código), sem o dono apagar ficheiros à mão. As quedas de sessão mortas (`loggedOut` 401, `forbidden` 403, `badSession` 500, `multideviceMismatch` 411) continuam a limpar de imediato — agora **por conta**
- ✅ **🌙 Comandos de Fé & Religião (categoria nova no `!menu`)**
  - `!alcorao <sura>:<aya>` — Alcorão em **árabe + português** (tradução El-Hayek, alquran.cloud). Também `!alcorao 2:255-257`, `!alcorao aleatorio`, `!alcorao suras` e sura completa por nome (`!alcorao fatiha`, `!alcorao yasin`…)
  - `!hadith` — hadiths autênticos do Profeta ﷺ em árabe + português, **colecção curada embutida** (funciona mesmo sem internet); `!hadith <n>` e `!hadith lista`
  - `!salat [cidade]` — horários de oração (Fajr→Isha) via Aladhan, com 17 cidades embutidas (Maputo, Matola, Beira, Nampula, Meca, Medina…) + geocodificação aberta; `!salat -25.97 32.58` por coordenadas
  - `!hijri [dd-mm-aaaa]` — calendário islâmico (Hijri) de hoje ou de uma data, com feriados
  - `!qibla [cidade|coordenadas]` — direção de Meca em graus + ponto cardeal (API + cálculo local de fallback)
- ✅ **📚 Mais APIs públicas:** `!livro <termo>` (busca de livros na Open Library) e `!universidade <país> [nome]` (base mundial de universidades)
- ✅ **🏷️ Marca e identidade: é CarsaiBot** — removidas **todas** as menções a "cbot"/"CARS AI BOT" do código, site, README e chaves de ativação (agora `carsaibot-XXXXX`). O `!about` e a página **"Sobre o bot"** explicam a origem do nome: **Carsai = Car (Carimo) + Sai (Saide)**, fundador da Carsai Mozambique

### ATUALIZAÇÃO ANTERIOR (logo WhatsApp, sessão auto-limpa, menus centrados, +12 comandos)
- ✅ **🎨 Logo nova com o WhatsApp no centro** — `carsaibot.svg` redesenhada com o **glifo oficial do WhatsApp** (balão + telefone em verde) no meio, antena de robô com brilho ciano e anel tecnológico. Exportada para `assets/carsaibot.png` (1024px) e usada **como imagem nos menus do WhatsApp** (`!menu` e `!about`) — o WhatsApp não renderiza SVG, por isso o painel web continua com a SVG e os chats recebem o PNG
- ✅ **🧹 Sessão auto-limpa na desconexão** — quando o WhatsApp encerra a sessão (`loggedOut` 401, `forbidden` 403, `badSession` 500, `multideviceMismatch` 411) o bot **não termina e não pede limpeza manual**: remove `lib/session_data`, reinicia o socket no mesmo processo e volta a gerar **QR/código de pareamento** (também no painel web), mantendo o dashboard vivo
- ✅ **📐 Menus redesenhados (caixas abertas + texto centrado)** — novo sistema de estilo em `lib/utils.js` (`caixa`, `caixaMulti`, `centro`, `divisor`): linhas `╭─╮/╰─╯` **abertas no início/fim do texto** (sem `│` que fecham e desalinhavam), texto **centrado com largura visual real** (emojis = 2 colunas) e caixas que **auto-ajustam a largura** para nunca "furarem". Aplicado ao `!menu` (hero + secções), sub-menus por categoria, `!about`, `!creditos`, `!info`, `!projetos`, `!ajuda` e formas de apoio
- ✅ **🌐 Site: limpar sessão e conectar outro número (verificado de ponta a ponta)** — testado ao vivo: `/conectar` mostra QR em tempo real, pede código de 8 dígitos (`POST /api/connect/pairing`) e o botão **"Limpar sessão"** (`POST /api/connect/logout`) apaga a sessão e regenera um QR novo **sem reiniciar o processo** — trocar de número é 100% pelo navegador
- ✅ **🛰️ 12 novos comandos com APIs públicas (sem chave de API):** `!pais` (CountriesNow + Banco Mundial + bandeira), `!feriados` (Nager.Date — Moçambique incluído), `!letra` (LRCLIB, letras de músicas), `!gato` / `!cao` (TheCatAPI / Dog CEO, enviam imagem), `!pokemon` (PokéAPI com arte oficial), `!nasa` (APOD da NASA), `!terremoto` (USGS), `!cor` (TheColorAPI), `!distancia` (Nominatim + haversine, ex: `!distancia Maputo -> Beira`), `!versiculo` (Bíblia Livre em português, bible.helloao.org) e `!meme` (meme-api). Total: **121 comandos** e **440 nomes/aliases únicos** sem conflitos

### ATUALIZAÇÃO ANTERIOR (site refeito do zero, comando !about, sem duplicações)
- ✅ **🏗️ Site 100% refeito do zero (todas as páginas)** — o painel agora é **renderizado no servidor** (`lib/dashboard-site.js`): cada rota (`/`, `/conectar`, `/comandos`, `/canais`, `/donos`, `/config`, `/logs`, `/sobre`) devolve HTML completo, sem injetar layout no navegador. A duplicação de informação ficou **estruturalmente impossível**: versão só no rodapé, estado só no badge, menu único no DOM. Antigos endereços `*.html` respondem **301** para as rotas novas
- ✅ **🤖 Novo comando `!about`** (aliases: `!sobre`, `!sobreobots`, `!capacidades`, `!funcionalidades`, `!oquefaz`) — apresenta o bot em detalhe: quem é, quem desenvolve, tudo o que sabe fazer por categoria (IA, grupos, downloads, canais, utilidades, diversão), anti-ban, painel web, formas de apoio e estado ao vivo. No site, a página **"Sobre o bot"** mostra o mesmo conteúdo em formato web
- ✅ **🎨 Logo `carsaibot.svg` refeita** — silhueta mais limpa e legível (balão + visor do robô + indicador online), usada na sidebar, login, favicon e rodapé
- ✅ **🩹 `!youtube` corrigido** — o comando se chamava `yt` com alias `yt` duplicado e o exemplo `!youtube` nem estava registado; agora `youtube` é alias válido
- ✅ **🔍 `scripts/verificar-aliases.js`** — deteta conflitos de nomes/aliases entre comandos (o loader sobrescreve em silêncio)

### ATUALIZAÇÃO ANTERIOR (site cirúrgico, logo nova, conectar número pelo site, aliases e portabilidade)
- ✅ **🩹 Correção do painel: nada duplicado + tudo com dados** — o conteúdo das páginas aparecia **duas vezes** (bug do layout) e já não aparece; gráficos e tabelas ganharam **estados vazios** ("Sem dados por agora" em vez de canvas branco); a home agora separa corretamente **Grupos com o bot** e **Canais registados**; a página de comandos funciona **antes mesmo de o bot conectar** (lê `commands/` do disco como fallback)
- ✅ **🎨 Logo nova (`assets/carsaibot.svg`)** — ícone redesenhado (balão de conversa + robozinho, gradiente azul→verde da marca) e usado no **menu lateral, offcanvas, login, favicon e rodapé** do painel
- ✅ **📱 Melhoria cirúrgica do site (design + funcionalidades)** — fonte **Inter** carregada, topbar/mobile mais responsivos, badges de estado duplicados (desktop + mobile), cartão "Conectar" rápido quando o bot está sem sessão, zona de perigo destacada
- ✅ **🔗 Conectar novo número pelo site (página "Conectar número")** — mostra o **QR em tempo real**, pede **código de pareamento de 8 dígitos** para qualquer número (`POST /api/connect/pairing`), permite **"Desconectar e limpar sessão"** (apaga `lib/session_data` e reinicia dentro do próprio processo — funciona no Termux, sem depender da plataforma) e **Reiniciar bot**. Tudo em `POST /api/connect/*`, protegido pela senha do painel
- ✅ **🏷️ Aliases em TODOS os comandos** — 108 comandos com **275 apelidos únicos** (ex.: `!latencia`, `!dl`, `!tagall`, `!s`, `!qr`, `!yt`...). Corrigidos conflitos antigos (`!dashboard` executava o comando errado, `!moeda`/`!tempo`/`!teste` sobrescritos). O `!menu` agora lista os apelidos de cada comando e o painel mostra a coluna "Aliases"
- ✅ **📲 Portabilidade total (Termux, PC, hospedagem)** — o site e o bot **não dependem de um servidor específico**: porta configurável `PORT` → `SERVER_PORT` → `DASH_PORT` → **8080** (Termux: `npm start` e abrir `http://localhost:8080`; para 8030/3380 use `PORT=8030 npm start`). Caminho da sessão agora é **absoluto** (funciona a partir de qualquer diretório) e o bind continua em `0.0.0.0`. Novas chaves no `!config`/painel: `botNumber`, `dashboard.port`, `dashboard.enabled`

### ATUALIZAÇÕES ANTERIORES (IA multi-provedor, canais corrigidos, painel Bootstrap, !dashboard e !logs)
- ✅ **🧠 IA multi-provedor (fim do erro 400)** — `!ia` agora funciona com **provedor gratuito built-in** (Pollinations, sem chave) e aceita **APIs próprias: Gemini, GPT/OpenAI, OpenRouter (modelos :free), FreeLLMAPI, Z.ai/GLM** e qualquer endpoint OpenAI-compatível. Fallback automático para o grátis quando a API falha. Configurável no chat (só donos): `!config ia` → `!config ia provedor gemini` • `!config ia chave SUA_CHAVE` • `!config ia modelo ...` • `!config ia testar`. As chaves ficam em `database/ai.json` **no servidor (nunca no repositório)** ou em variáveis de ambiente (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL`)
- ✅ **📢 Canais funcionando de verdade** — o bot agora processa as mensagens de canais (`m.type === 'newsletter'`, antes eram descartadas). Novas formas de registar: **`!canais add <link>`** (resolve o convite para o JID!), **responder a uma postagem encaminhada com `!canais add`** (extrai o JID do contexto) e o clássico **`!canais add aqui`** dentro do canal. `!canalid <link>` converte link → JID com `newsletterMetadata('invite')` do Baileys. Continua a ler APENAS os canais registados pelo dono
- ✅ **📊 `!dashboard` (dono)** — analíticas completas no chat: uptime, conexão, mensagens por tipo, últimas 12h, top comandos, erros, memória, donos e canais
- ✅ **📋 `!logs` (dono)** — últimos eventos no chat: `!logs 50` (quantidade) ou `!logs erro` (só erros/avisos)
- ✅ **🎨 Painel web profissional em Bootstrap 5.3** — sidebar fixa + **offcanvas** no mobile, **Chart.js** (mensagens/hora, tipos de conversa, top comandos), **tabelas** com busca/filtro (comandos, canais, donos, configurações, logs ao vivo), Bootstrap Icons, visual minimalista. Nova secção **IA** no painel: provedor, modelo, chave mascarada e **botão Testar IA** ao vivo (`GET/POST /api/ai`, `POST /api/ai/test`)

### 🆕 ATUALIZAÇÃO ANTERIOR (donos, canais próprios, !config, porta da plataforma)
- ✅ **👥 Multi-dono com gestão no chat** — donos padrão **258847545020** e **258874512581** (via `OWNER_NUMBERS`). Novo comando `!dono`: `!dono` (lista), `!dono add <numero>` e `!dono del <numero>` (só os próprios donos podem alterar; extras guardados em `database/owners.json`). Todos os comandos restritos ao dono passaram a reconhecer TODOS os donos
- ✅ **📢 Bot só lê os SEUS canais** — já não atua em todos os canais/newsletters: apenas nos registados pelo dono (`database/canais.json`). Registre de dentro do próprio canal com `!canais add aqui` (ou `!id` numa postagem encaminhada). Canais não registados são ignorados silenciosamente
- ✅ **⚙️ Configurações pelo chat (só donos)** — novo comando `!config`: ver/editar API keys (`!config set openWeatherKey ...`), prefixo, atrasos anti-ban, modos (antilink, simulateTyping, requireBotAdminInGroups...), senha do painel e mais. Aplica na hora, guarda em `database/config.json` e sobrevive a reinícios. `!config reset <chave>` volta ao padrão
- ✅ **🔌 Porta da plataforma corrigida (freesrv/Wispbyte)** — o painel agora escuta em **0.0.0.0** na porta `PORT` → `SERVER_PORT` → **13221** (porta atribuída no painel da Wispbyte para `carsaibot.freesrv.com`), nunca só em localhost. Novo endpoint `/health` (sem senha) para o health check da plataforma

### 🆕 ATUALIZAÇÃO ANTERIOR (painel web, botões, canais)
- ✅ **🚀 Painel Web (Dashboard + Analytics)** — inicia automaticamente junto com o bot, no mesmo processo/plataforma. Acesso: **https://carsaibot.freesrv.com** (porta `PORT`, senha via `DASH_PASSWORD`, padrão `carsaidev`). Inclui: mensagens por hora, comandos mais usados, tipos de conversa, uptime, memória, grupos monitorizados, registo de eventos ao vivo, lista de comandos e **QR de pareamento no navegador**
- ✅ **⌨️ "Digitando..." durante os 5–10 segundos de atraso** — todas as respostas aparecem como se o bot estivesse a digitar antes de enviar (anti-ban + naturalidade). Configurável via `MESSAGE_DELAY` (5000) e `MESSAGE_JITTER` (5000)
- ✅ **🔘 Botões interativos** — o menu e os atalhos são enviados com botões nativos do WhatsApp (quick_reply), com fallback automático para botões clássicos e texto simples. As respostas dos botões são convertidas em comandos (`cmd:ping` → `!ping`)
- ✅ **📢 Comunidades e Canais** — o bot funciona em grupos ligados a comunidades (onde é admin) e em Canais (newsletter): registe os canais com `!canais add <JID>` e publique com `!postcanal <texto>`. Descubra o JID com `!id` (responda a uma postagem encaminhada do canal)
- ✅ **🌐 Projetos CarsaiMz** — portal principal em **carsaimz.vercel.app**, com CarsaiDev, Carsai LMS e Carsai IPT nos seus sites da Vercel
- ✅ **🧠 Novos comandos úteis:** `!ia` (IA real, grátis e sem chave) • `!lembrete <min> <texto>` • `!sorteio` • `!painel` • `!id` • `!canais` / `!postcanal` (dono)

### 🛠️ CORREÇÃO DO CRASH DE INICIALIZAÇÃO
- ✅ **Fim do erro `ERR_MODULE_NOT_FOUND ... @cacheable/memory/dist/index.mjs`** — o `package.json` agora fixa (via `overrides`) versões coerentes do ecossistema `@cacheable` usado pelo Baileys, eliminando cópias aninhadas e dessincronizadas na `node_modules`
- ✅ **Novo diagnóstico `npm run verificar`** — detecta instalação corrompida antes de o bot iniciar
- ✅ **Nova instalação limpa `npm run setup`** — apaga `node_modules` e o lockfile e reinstala tudo do zero
- ✅ **Dependências podadas** — 9 pacotes não utilizados removidos (o que também elimina a maioria das vulnerabilidades do `npm audit`)
- ✅ **Scripts de instalação aprovados** — fim dos avisos de `install scripts blocked` no npm moderno

### 🔄 RECONEXÃO E ESTABILIDADE
- ✅ **Reconexão corrigida** — antes, após uma queda de conexão o socket era recriado sem os comandos e o bot "morria" silenciosamente. Agora toda queda recria o socket com todos os comandos reanexados
- ✅ **Backoff exponencial** entre tentativas (5s → 10s → 20s... máx. 5min), sem martelar os servidores do WhatsApp
- ✅ **Encerramento gracioso** (SIGINT/SIGTERM) sem tentar reconectar em loop
- ✅ **Fallback de versão do protocolo** — o bot não derruba mais se a consulta de versão do WhatsApp falhar (hosting offline)
- ✅ **Banco de grupos salvo atomicamente** — sem arquivos JSON corrompidos em quedas de energia
- ✅ **Filtro de mensagens** de status/broadcast/protocolo e proteção contra `!` sem comando
- ✅ **Comando `!reload` embutido** apenas para o dono, sem duplicar handlers

### ⚙️ CONFIGURAÇÃO
- ✅ **Variáveis de ambiente** suportadas para todas as configurações (`BOT_NUMBER`, `OWNER_NUMBER`, `BOT_PREFIX`, `ACTIVATION_KEY`, chaves de API etc.)
- ✅ **Validação de configuração na inicialização** com avisos claros
- ✅ **Banner e status mostram a versão real** do `package.json` automaticamente

### 🛡️ PROTEÇÃO CONTRA BANIMENTO (anti-ban)
- ✅ **Fila de envio em todas as mensagens** (`lib/queue.js`) — envio sequencial por chat com atraso de **5 a 10 segundos** + jitter aleatório (parece humano, não robô)
- ✅ **"Digitando..." visível durante todo o atraso** — o contacto vê o bot a digitar antes da resposta chegar
- ✅ **Cooldown por usuário** (3s) e limite de comandos por minuto por chat — fim do spam
- ✅ **Broadcast lento e seguro** — ~3,5s entre grupos / 6s entre canais
- ✅ **Bot só responde em grupos onde é admin** (ou no privado) — regra padrão do projeto

### 💸 APOIO & PAGAMENTOS
O bot é gratuito; contribuições ajudam nos custos de servidor:

| Método | Número | Titular |
|---|---|---|
| e-Mola | **874512581** | Carimo |
| M-Pesa | **847545020** | CARIMO |
| m-Kesh | **835020143** | Carimo |

### 🧩 NOVOS COMANDOS (92+ disponíveis)
- **Voz:** `!tts` (texto→voz, 13 idiomas) • `!transcrever` (voz→texto)
- **Conversão:** `!topdf` (imagem→PDF real) • `!base64`
- **Figurinhas:** `!semoji` (emoji→sticker) • `!roubar` / `!take` (reenvia com seu pacote)
- **Downloads:** `!instagram` • `!pinterest` • `!download` universal
- **APIs públicas:** `!clima` • `!noticias` • `!cripto` • `!cambio` • `!ip` • `!encurtar` • `!horoscopo`
- **Utilidades:** `!senha` • `!creditos` • `!apoiar`
- **Para devs:** `!novocmd` • `!atualizarcmd` • `!deletarcmd` (com backup) • `!extraircmd` (baixa o código) • `!exemplo` (modelo .js para download) • `!backupcmd` • `!contarcmd`
- **Menu estilizado:** `!menu` com categorias e sub-menus (`!menu download`, `!menu adm`...)

### 📦 Recursos já incluídos (versões anteriores)

- **Downloads:** YouTube, TikTok, Facebook, Google Drive, MediaFire e MEGA, com detecção automática de plataforma
- **Pesquisa de mídia:** Filmes, séries, animes e atores com TMDB
- **Economia:** sistema de saldo, mineração e apostas
- **Grupos:** anti-link, boas-vindas/despedida, administração completa
- **Utilidades:** tradução, QR Codes, Wikipedia, calculadora e mais

### ⚠️ REQUISITOS
- Node.js 18+ (recomendado 20+)
- FFmpeg instalado no servidor (necessário para figurinhas e conversões de mídia)
- API Key TMDB (gratuita)
- Conexão estável com internet

📖 **Ver todas as mudanças no [CHANGELOG.md](CHANGELOG.md)**

## 🛠️ Solução de Problemas

### Erro `ERR_MODULE_NOT_FOUND ... @cacheable/memory/dist/index.mjs`

Este erro (comum em hospedagens como Pterodactyl/wispbyte) acontece quando a
`node_modules` fica **dessincronizada**: versões de `@cacheable/*` e
`cacheable` incompatíveis acabam instaladas em cópias aninhadas. Causas
típicas: `npm audit fix --force` forçando upgrades quebrados, instalação
interrompida ou instalação de pacotes avulsos por cima do `package.json`.

**Correção (em ordem):**

```bash
# Opção A: instalação limpa automática (recomendado)
npm run setup

# Opção B: manualmente
rm -rf node_modules package-lock.json
npm install
npm run verificar

# Depois inicie
npm start
```

> Não rode `npm audit fix --force`: ele força upgrades de versão maior
> (breaking changes) e recria o problema. As versões seguras já estão
> fixadas no `package.json` via `overrides`.

### Avisos `install scripts blocked`

npm moderno bloqueia scripts de instalação de pacotes por segurança. O
CarsaiBot já declara `allowScripts` no `package.json` para os pacotes
necessários (`@whiskeysockets/baileys` e `protobufjs`), então com uma
instalação limpa os avisos desaparecem.

### Sessão desconectada / `loggedOut`

```bash
npm run limpar-sessao   # remove lib/session_data
npm start               # pareie novamente com o código de pareamento
```

### Bot não responde depois de cair a internet

Nas versões anteriores os comandos ficavam "presos" no socket antigo.
Na 0.1.0 a reconexão é automática com backoff (5s, 10s, 20s... até 5min).
Verifique nos logs as linhas `[CONEXAO]`.

## 🚀 Começando Rápido

Siga estes passos para colocar o bot em funcionamento:

1.  **Clone e Instale:**
    ```bash
    git clone https://github.com/carsaimz/carsaibot.git
    cd carsaibot
    npm install
    ```

    > **Atualizando de uma versão antiga** (ou se já havia um erro de
    > dependência antes)? Rode `npm run setup` em vez de `npm install`:
    > ele limpa a `node_modules` e reinstala tudo de forma coerente.

2.  **Verifique a instalação (recomendado):**
    ```bash
    npm run verificar
    ```
    Se tudo estiver OK, o diagnóstico avisa que o bot está pronto. Se
    indicar problemas, rode `npm run setup`.

3.  **Gere a Chave de Ativação de Bot (se necessário, caso seja novo):**
- Entra no site do bot [carsaibot.linkpc.net](https://carsaibot.linkpc.net)
- Clique em "Chaves" ou "Começar Agora" (ou procure documentação)
- Na página de geração de chaves, clique em "Gerar Chave"
- Copie a chave e coloque no arquivo *configuration.js* no campo *activationKey = "chave"* (substituir palavra *chave* pela chave copiada)

4.  **Configure as APIs (opcional mas recomendado):**
    Edite `configuration.js` e adicione suas chaves gratuitas:
    - OpenWeatherMap (para `!clima`)
    - NewsAPI (para `!noticias`)
    - TMDB API (para `!filme`, `!serie`, `!anime` e `!ator`)

5.  **Inicie o Sistema:**
    ```bash
    npm start
    ```
ou
    ```bash
    sh start.sh
    ```

6.  **Realize o Pareamento:** No primeiro acesso, o bot solicitará o número do WhatsApp. Um código de pareamento será exibido no terminal. Basta inseri-lo no seu aplicativo WhatsApp em **Aparelhos Conectados > Conectar com número**.

### 📱 Termux (Android) — o bot e o site funcionam em qualquer máquina

O bot **não depende de um servidor específico**: roda na hospedagem, no PC e
no Termux com os mesmos comandos. No Termux:

```bash
pkg update && pkg install nodejs-lts git -y
git clone https://github.com/carsaimz/carsaibot.git
cd carsaibot
npm install
npm start
```

- O painel web abre em **http://localhost:8080** (porta padrão agora é 8080).
- Outras portas (`8030`, `3380`, etc.): `PORT=8030 npm start` ou defina
  `dashboard.port` no `!config`/painel (aplica-se após reinício).
- O pareamento também pode ser feito **pelo navegador**: abra o painel →
  **Conectar número** → escaneie o QR **ou** peça um **código de 8 dígitos**
  para o número do bot.
- A sessão fica em `lib/session_data` (caminho absoluto — pode iniciar o bot
  de qualquer diretório) e o servidor escuta em `0.0.0.0` (acesso pela rede
  local via `http://IP-DO-TELEFONE:8080` também funciona).
- Na hospedagem (Wispbyte/freesrv), a plataforma injeta `SERVER_PORT`
  (ex.: 13221) e o subdomínio continua a apontar para o painel sem mudanças.

## 🏗️ Arquitetura do Projeto

A estrutura modular facilita a expansão e organização do código.

*   `index.js`: O cérebro do bot. Gerencia o fluxo de mensagens, comandos, antilink, auto-sticker e a reconexão automática.
*   `connection.js`: Cuida de toda a comunicação com a biblioteca Baileys e do processo de Pairing Code.
*   `configuration.js`: Central de configurações (Nome do Bot, Prefixo, Números de Admin, Chave de Licença, API Keys). Suporta variáveis de ambiente.
*   `/commands`: Pasta modular com **100+ comandos** organizados automaticamente. Cada novo arquivo `.js` aqui é automaticamente reconhecido como um comando.
*   `/lib`: Bibliotecas internas com funções utilitárias e um sistema avançado de logs coloridos.
*   `/database`: Armazenamento local para persistência de dados.
*   `/scripts`: Ferramentas de suporte — `verificar-deps.js` (diagnóstico de dependências) e `setup.js` (instalação limpa).

## ✨ Funcionalidades Principais

### 🎯 **Núcleo Avançado**
*   **Sistema de Licenciamento:** Ativação segura via chave, configurável em `configuration.js`.
*   **Arquitetura Modular:** Adicione ou remova funcionalidades criando arquivos na pasta `/commands` sem tocar no núcleo.
*   **Logs Inteligentes:** Saída no console organizada de forma vertical e colorida para melhor depuração e monitoramento.
*   **Conexão via Pairing Code:** Conecte-se usando apenas o número de telefone, sem a necessidade de escanear QR Codes.

### 🎨 **Processamento de Mídia**
*   **Auto-Sticker:** Converta qualquer imagem em figurinha automaticamente ao enviá-la com a legenda **"s"**.
*   **Conversor de Mídia:** Converta entre formatos de áudio, vídeo e imagem.
*   **Download do YouTube:** Baixe vídeos e áudio do YouTube com qualidade configurável.
*   **Text-to-Speech:** Converta texto em áudio em múltiplos idiomas.

### 👥 **Gestão Inteligente**
*   **Gestão Completa de Grupos:** Comandos integrados para administração (banir, adicionar, promover, marcar todos).
*   **Sistema Anti-Link:** Detecta e remove automaticamente links não autorizados em grupos.
*   **Simulação de Presença:** O bot simula o status "digitando..." durante o processamento, proporcionando uma interação mais natural.

### 🌐 **Integrações Online**
*   **Tradução em Tempo Real:** Traduza entre 100+ idiomas usando Google Translate.
*   **Consultas Online:** Busque informações em Wikipedia, notícias, cotações, clima, filmes e séries.
*   **Geração de QR Codes:** Crie QR Codes personalizados para qualquer texto ou URL.

## 📜 Sistema de Comandos Modular

A pasta `/commands` é o coração da expansibilidade do bot. Para criar um novo comando:

1.  Crie um novo arquivo `.js` dentro da pasta `/commands`.
2.  Exporte um objeto seguindo este modelo:

```javascript
const config = require('../configuration');

module.exports = {
    nome: "nomecomando", // Nome do comando (sem prefixo)
    descricao: "Descrição clara do que o comando faz.",
    categoria: "categoria", // Categoria para organização automática
    exemplo: "exemplo de uso", // Opcional: exemplo de uso
    executar: async (sock, msg, args) => {
        // Sua lógica aqui
        const from = msg.key.remoteJid;
        await sock.sendMessage(from, { text: "Resposta do comando!" });
    }
};
```

O sistema automaticamente:

- Registra o comando para ser acionado com ${config.prefixo}nomecomando.
- Organiza por categoria na listagem gerada pelo ${config.prefixo}menu.
- Inclui exemplo de uso no comando ${config.prefixo}ajuda.

### 📋 Exemplos de Uso

**Comandos Básicos**

```bash
!menu                    # Mostra todos os comandos organizados
!ajuda ping              # Ajuda específica sobre um comando
!ping                    # Testa a latência do bot
!status                  # Status completo do sistema
```

**Utilitários Práticos**

```bash
!clima Maputo            # Previsão do tempo atual
!calc 15 * 3             # Calculadora científica
!traducao pt en Olá      # Traduz "Olá" de português para inglês
!qrcode https://google.com # Gera QR Code para o Google
```

**Administração de Grupos**

```bash
!ban @usuário            # Remove um membro do grupo
!promover @usuário       # Torna um membro administrador
!marcartodos Atenção!    # Menciona todos os membros
!antilink                # Ativa/desativa sistema anti-link
!listaradmins            # Lista todos os administradores
```

**Entretenimento**

```bash
!dado 20                 # Rola um dado de 20 lados
!caraoucoroa             # Joga cara ou coroa
!piada                   # Conta uma piada aleatória
!quiz                    # Inicia um quiz interativo
!filme Titanic           # Informações sobre o filme
```

## 🔧 Configuração Avançada

### API Keys Gratuitas

Para funcionalidades completas, obtenha estas APIs gratuitas:

1. OpenWeatherMap (clima): https://openweathermap.org/api
2. NewsAPI (notícias): https://newsapi.org
3. OMDB API (filmes): http://www.omdbapi.com/apikey.aspx

**Adicione as chaves em configuration.js** (ou use variáveis de ambiente):

```javascript
module.exports = {
    // ... outras configurações
    openWeatherKey: "SUA_CHAVE_AQUI",
    newsApiKey: "SUA_CHAVE_AQUI",
    omdbApiKey: "SUA_CHAVE_AQUI",
    // ...
};
```

**Instalação do FFmpeg (Requerido para mídia)**

```bash
# Ubuntu/Debian
sudo apt update && sudo apt install ffmpeg -y

# macOS
brew install ffmpeg

# Windows (Chocolatey)
choco install ffmpeg
```


**Modo Debug**

```bash
npm run dev  # Modo desenvolvimento com recarga automática (node --watch)
```

### Variáveis de Ambiente (opcional)

Toda configuração de `configuration.js` pode ser sobrescrita por variável
de ambiente — útil em hospedagens com painel de variáveis (Pterodactyl,
Render, Railway etc.):

| Variável | Configura | Exemplo |
| --- | --- | --- |
| `PORT` | Porta do painel web (a plataforma usa esta porta) | `13221` |
| `SERVER_PORT` | Porta alternativa (Pterodactyl/Wispbyte, usada se `PORT` não vier) | `13221` |
| `DASH_PASSWORD` | Senha do painel web | `mSenhaForte123` |
| `DASHBOARD_URL` | URL público do painel | `https://carsaibot.freesrv.com` |
| `MESSAGE_DELAY` | Atraso base anti-ban (ms) | `5000` |
| `MESSAGE_JITTER` | Jitter somado ao atraso (ms) | `5000` |
| `ALLOW_CHANNELS` | Bot funciona em Canais (newsletter) | `true` |
| `BOT_NUMBER` | Número do bot (pareamento) | `258840000000` |
| `OWNER_NUMBERS` | Donos do bot (separados por vírgula) | `258847545020,258874512581` |
| `BOT_PREFIX` | Prefixo dos comandos | `!` |
| `BOT_NAME` | Nome exibido do bot | `CarsaiBot` |
| `ACTIVATION_KEY` | Chave de ativação | `carsaibot-12345` |
| `AUTO_STICKER` | Auto-sticker ativo | `true` |
| `ANTILINK` | Anti-link ativo por padrão | `true` |
| `OPENWEATHER_KEY` | Chave OpenWeatherMap | `abc123` |
| `NEWSAPI_KEY` | Chave NewsAPI | `abc123` |
| `TMDB_KEY` | Chave TMDB | `abc123` |
| `OMDB_KEY` | Chave OMDB | `abc123` |

### 👨‍💻 Sobre os projetos

CarsaiMz é o projeto principal do ecossistema, que reúne iniciativas independentes em tecnologia e educação.

- Dono do Projeto: CarsaiDev
- Nome do Bot: CarsaiBot
- Versão: 0.1.0
- WhatsApp para Contato: +258 86 241 4345
- Email: suporte.carsaimz@gmail.com

### 🌐 Projetos CarsaiMz

*   **[CarsaiMz](https://carsaimz.vercel.app):** Portal principal do projeto e ponto de entrada para o ecossistema.
*   **[CarsaiDev](https://carsaidev.vercel.app):** Desenvolvimento web, programação e soluções digitais.
*   **[Carsai LMS](https://carsailms.vercel.app):** Plataforma de cursos online e aprendizagem digital.
*   **[Carsai IPT](https://carsaiipt.vercel.app):** Programa de ensino e prática da língua inglesa.

![CarsaiDev](assets/projects/carsaidev.svg)
![Carsai LMS](assets/projects/carsailms.svg)
![Carsai IPT](assets/projects/carsaiipt.svg)

No bot, use `!projetos` para ver a apresentação e `!projetos <nome>` para receber o logótipo de um projeto.

### 🔐 Segurança (importante)

- **Nunca coloque tokens/chaves no repositório** (PAT do GitHub, senhas, chaves de API). Use sempre variáveis de ambiente ou o `configuration.js` com valores padrão substituíveis por env.
- Se um token for exposto acidentalmente, **revogue-o imediatamente** (GitHub → Settings → Developer settings → Tokens) e gere um novo.
- A sessão do WhatsApp (`lib/session_data/`) está no `.gitignore` — nunca a versionar.
- O painel web é protegido por senha (`DASH_PASSWORD`). **Troque a senha padrão em produção.**

### 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Faça um Fork do projeto
2. Crie uma Branch para sua Feature (git checkout -b feature/AmazingFeature)
3. Commit suas mudanças (git commit -m 'Add: AmazingFeature')
4. Push para a Branch (git push origin feature/AmazingFeature)
5. Abra um Pull Request

### 📄 Licença

Distribuído sob licença ISC. Veja [LICENSE](LICENSE) para mais informações.

---

🇲🇿 Desenvolvido com ❤️ em Moçambique pela CarsaiMz
"Democratizando o acesso à tecnologia em Moçambique e além"

---

Nota: Este bot é fornecido como uma ferramenta para desenvolvimento e aprendizado. Utilize-o com responsabilidade e em conformidade com os Termos de Serviço do WhatsApp.

