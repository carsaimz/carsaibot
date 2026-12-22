# CHANGELOG — CarsaiBot

Todas as mudanças notáveis deste projeto são documentadas neste arquivo.

> **Política de versão:** a partir da **v0.1.0**, cada atualização **incrementa a versão** (minor para recursos novos, patch para correções). O histórico abaixo está consolidado: tudo o que foi feito antes ficou agrupado na versão correspondente, **sem entradas repetidas**.

---

## [0.4.0] - 2026-12-22 — Comando Play: !filme !serie !assistir com links para assistir

### Adicionado

- **Integração com o Comando Play (comandoplay.tv) nos comandos de filmes e séries** — além das infos do TMDB, o bot agora procura o MESMO título no Comando Play e devolve os LINKS DIRETOS para assistir no navegador:
  - `!filme <título>` (aliases `!movie` `!filmes` `!cinema`): infos TMDB (poster, sinopse, elenco, avaliação, bilheteira…) + bloco **ASSISTIR — Comando Play** com os servidores extraídos do código-fonte da página (`watch.brstream.cc/watch?v=...`) + link de download quando existir + página do filme. Se a busca for ambígua, botões com os outros resultados (`!assistir <slug>`).
  - `!serie <título>` (aliases `!series` `!tv` `!tvshow`): infos TMDB + lista de temporadas do Comando Play em **BOTÕES** (`T1 · 8 eps` …). Ao tocar, `!serie <slug> temp <n>` envia **todos os episódios da temporada com o link de assistir de cada um** e o link de download, com botões para trocar de temporada. Sessão curta: depois de abrir uma série, `!serie temp <n>` funciona sem repetir o nome.
  - `!assistir <título>` refeito (aliases `!ver` `!comandoplay` `!cp`): busca rápida no Comando Play — série devolve botões por temporada (+ botões "Não é? …" com outros resultados); filme devolve os servidores diretos. Também aceita slug direto (`!assistir the-boys`), que é o formato que os botões dos outros comandos usam.
  - **Resolução automática de embeds:** os servidores que apontam para `embedplay.icu/player.php?id=...` são abertos e o bot extrai o player real dentro dos botões da página (`playVideo('https://watch.brstream.cc/watch?v=...')`), devolvendo sempre o link final para assistir (brstream primeiro). Resolução com concorrência limitada (5) e cache (embeds 1h, páginas 30 min, buscas 10 min).
- **Nova lib `lib/comandoplay.js`** — scraper dedicado: busca pela API própria do tema MovieWP (`wp-json/moviewp/search` com nonce extraído do HTML), páginas de detalhe (mapa `var streaming`/`var download` das séries com chaves `s<temp>_<ep>`, âncoras `class="multi"` dos filmes), resolução de embedplay, matching de título (normalizado, com IMDb de reserva) e caches com TTL.
- **HTTP por curl:** a Cloudflare do Comando Play bloqueia o fingerprint TLS do Node (403 no fetch) mas deixa passar o curl — o scraper passa por `curl` via `child_process` (disponível em Termux/Linux/Mac, onde o bot corre).
- **Comando `!dominiopublico` (aliases `!gratis` `!classicos`)** — a busca antiga de filmes LEGAIS em domínio público/CC no Internet Archive (antes era o `!assistir`) continua disponível sob este comando, código do dono preservado.
- Script de teste `scripts/test-comandoplay.js` (scraper) e `scripts/test-comandos.js` (fluxos dos comandos com mock do Baileys) — testados contra o site real (filme, série, temporadas, embedplay, slug, sessão).

### Alterado

- `!assistir` deixou de ser a busca do Internet Archive (movida para `!dominiopublico`); o nome ficou para "onde assistir agora no Comando Play".
- Ajudas (`!filme` sem argumentos, `!serie` sem argumentos, `!assistir` sem argumentos) atualizadas com os novos fluxos.

---

## [0.3.0] - 2026-12-22 — Aprovação de grupos + botões que funcionam + !animes

### Adicionado

- **Aprovação de grupos (regra do dono):** o bot **só responde em grupos APROVADOS** — admin ou não, a aprovação é obrigatória. Grupo não aprovado: comandos **ignorados silenciosamente** para os membros; o dono recebe um aviso com o passo-a-passo (limitado a 1 a cada 10 min por grupo, sem spam). Boas-vindas/despedida também só saem em grupos aprovados.
  - **Aprovar:** de dentro do grupo com `!aprovargrupo` (o dono pode aprovar DE DENTRO de um grupo ainda não aprovado — os comandos `!aprovargrupo`, `!grupos` e `!id` passam pelo portão), ou `!grupos aprovar 2` (pelo número da lista), ou `!aprovargrupo <id@g.us>`, ou pelo painel web (nova página **Grupos (aprovação)** → Aprovar).
  - **Desaprovar:** `!desaprovargrupo` (no grupo) / `!grupos desaprovar <n>` / botão no painel — o bot volta a ignorar os comandos desse grupo.
  - **Listar:** `!grupos` (dono) lista todos os grupos em que o bot é membro com estado ✅/⏳, IDs e membros; `!grupos pendentes` só os sem aprovação.
  - Estado persistido em `database/grupos.json` (sobrevive a reinícios). Portão liga/desliga em três lugares: painel (Configurações → `requireGroupApproval`), chat (`!config requireGroupApproval sim|nao`) e variável `REQUIRE_GROUP_APPROVAL`. Padrão: **ligado**.
- **Comando novo `!animes` (do dono): catálogo de Animes Grátis** — busca animes e envia o LINK dos episódios para assistir no navegador (não baixa, não gasta disco). `!animes <título>` detalhes com imagem · `!animes <título> <ep>` link direto do episódio · `!animes lista` catálogo completo · `!animes alta` / `novos` / `dublados` · `!animes generos` / `genero <nome>` · `!animes aleatorio` · sessão com `!animes eps` / `ep <n>` / `prox` / `ant`. API própria (Animes Grátis), com cache e paginação. "animes" deixou de ser alias de `anime` e é agora comando próprio (o antigo `!anime <nome>` TMDB continua, alias `!aninfo`).
- **Botões do `!animes` no menu (ligação verificada):** o atalho do menu principal chama o comando `!animes` (id `cmd:animes` → vira `!animes`: ajuda + lista "Em alta") e, dentro do sub-menu de downloads, o atalho extra "Catálogo completo de animes" usa `cmd:animes lista` → `!animes lista`. Os IDs dos botões correspondem exatamente aos subcomandos que existem no comando — botão e comando ligados corretamente.
- **Página Grupos (aprovação) no painel web:** lista todos os grupos em que o bot está (com nome, ID, membros), estado de aprovação, filtros (só aprovados / só pendentes / bot já não é membro) e botões **Aprovar / Retirar aprovação / Apagar registo**. API nova: `GET/POST /api/groups`.

### Corrigido

- **Botões nunca apareciam nas conversas.** A causa: os envios usavam `buttonsMessage` (botões clássicos), tipo que o WhatsApp **descontinuou** — a mensagem chegava sem botões ou nem chegava. Refeito o `lib/buttons.js` para usar o formato que o próprio WhatsApp usa hoje: **`interactiveMessage` + native flow** (`quick_reply` até 10 botões; `single_select` para listas; header de imagem para mídia + botões num único envio), com fallback para os formatos legados e, em último caso, texto com os comandos copiáveis. A resposta de um botão continua a ser convertida em comando (`cmd:animes` → `!animes`). Validado no Baileys 7: o proto é construído com `quick_reply` + `paramsJson` e `messageVersion: 1`.
- Painel: etiquetas de estado dos grupos e contagem "aprovados/total" na página Grupos; classes CSS novas (`cb-tag-ok`, `cb-tag-warn`).

### Alterado

- `requireBotAdminInGroups` ficou **secundário** à aprovação de grupos (opcional: os grupos aprovados podem ainda exigir o bot como admin; padrão continua **falso**).
- Cache-busting das assets do painel incrementado (navegador não volta a carregar `app.js`/`style.css` antigos).

---

## [0.2.1] - 2026-12-19 — Bot volta a responder nos grupos

### Corrigido

- **O bot ignorava TODAS as mensagens nos grupos.** O portão de grupo (`requireBotAdminInGroups`) vinha **ligado por padrão** e o bot só falava onde fosse administrador — fora disso, silêncio total (o log dizia apenas "bot nao e admin"). Agora o padrão é **falso**: o bot responde em **todos os grupos**, admin ou não. O modo restrito continua disponível para quem o quiser, em três lugares: painel web (Configurações → `requireBotAdminInGroups`), chat (`!config requireBotAdminInGroups sim|nao`) ou variável `REQUIRE_BOT_ADMIN`.
- **Admin do bot não era reconhecido nos grupos (bug de LID).** No WhatsApp atual os participantes dos grupos aparecem como **LID** (`@lid`) e não como número (`@s.whatsapp.net`); a comparação antiga (`admins.includes(botNumber)`) nunca batia — mesmo com o bot promovido a admin, o modo restrito o deixaria mudo. A verificação agora compara **todas as identidades** (telefone e LID do bot, com/sem sufixo de device) contra todas as identidades do participante (`p.id`, `p.lid`, `p.phoneNumber`), cada uma no seu espaço de IDs.

### Documentação

- `DOCUMENTATION.md` atualizado para refletir o novo padrão (`requireBotAdminInGroups = não` por padrão) e explicar o reconhecimento LID.

---

## [0.2.0] - 2026-12-19 — Aluguel/duração de sessão + site de contas funcional

### Adicionado

- **Sistema de aluguel e duração de sessão (multi-device):** `!alugar <número> [período]` aluga e conecta um número por tempo determinado; `!alugar ver` lista os aluguéis com o tempo restante. Períodos aceites: `30m`, `90m`, `1h`, `2h`, `1d`, `7d`, `30d`, `1semana`, `teste` (= 30 min) — **sem período fica indeterminado**.
- **Duração também no `!contas`:** `!contas add <número> [período]` (ex.: `!contas add 258840000000 7d`), `!contas renovar <número> [período]` para reativar/estender (só o dono) e `!contas parear <número|id|main> <número>` para pedir código de pareamento de uma conta existente.
- **Expiração automática:** monitor interno (a cada 30 s, inclusive depois do bot ficar offline) encerra a sessão quando o tempo acaba: a conta fica marcada como **Expirada**, **não reconecta sozinha** e o usuário não consegue religá-la — apenas o dono reativa com `!contas renovar` ou o botão **Renovar** do site. Contas expiradas ficam de fora do arranque e do reinício geral. Os donos recebem **aviso automático no WhatsApp** quando um aluguel expira.
- **Aluguel no painel web:** seletor de duração no formulário "Adicionar número" (Teste 30 min, 1h, 6h, 1d, 7d, 30d, sem prazo), linha de aluguel em cada cartão ("falta X — até data"), botão **Renovar** por conta e endpoint `POST /api/accounts/:id/renovar`.
- **Limite de contas:** nova configuração `maxContas` (padrão 6; 0 = sem limite) — bloqueia a adição de contas extras quando atingida, com instrução de como aumentar.
- **Boas-vindas ligáveis:** nova configuração `boasVindas` (sim/não) para as mensagens de entrada/saída em grupos.
- **Documentação em arquivos separados:** `README.md` (visão geral + início rápido), `DOCUMENTATION.md` (manual completo), `ABOUT.md` (apresentação detalhada), `CHANGELOG.md` (este arquivo) — e a página **Sobre o bot** do site aponta para todos.

### Alterado

- **Fim do estado eterno "A conectar…"/"Reconectando…":** contas sem sessão (novas, limpas ou desvinculadas) deixam de reconectar em loop — entram no estado **"Aguardando pareamento"** e ficam à espera que o dono peça o código (painel ou `!contas parear`). O badge do site e o `!contas` passam a refletir isso; nada mais martela o WhatsApp nem trava deploys.
- **"Pedir código" que funciona sempre:** o endpoint de pareamento de qualquer conta **reinicia o socket dela** (mesmo caído/aguardando) antes de pedir o código e **devolve o código na própria resposta** (espera até 12 s) — no site o código aparece na hora, com botão de copiar. O mesmo vale para "Adicionar e parear" (agora mostra o código imediatamente).
- **Página "Números & contas" nunca mais muda de contas:** se a API falhar, a página **mostra o erro** em vez de ficar vazia; todos os estados novos têm etiquetas claras (Aguardando pareamento, Expirada, Parada); cartões ganham aviso de pendência com instruções de pareamento.
- **`!contas` e `!about` atualizados:** a lista de contas mostra plano/tempo restante/expiração; o `!about` ficou **compacto** (detalhes completos vivem no site e no `ABOUT.md`).
- **Site "Sobre o bot" detalhado** (mais capacidades, documentação, versão) e **removidos de todo o projeto os textos que explicam a origem do nome** — a marca é simplesmente CarsaiBot.
- **Configurações no site ampliadas:** `maxContas`, `boasVindas` e `adminCacheTTL` agora também são editáveis na página Configurações (além das chaves existentes de comportamento, anti-ban, painel, IA e APIs) — o terminal não é necessário para gerir o bot em execução.

### Corrigido

- Contas com aluguel/duração vencida não são mais iniciadas no boot nem no reinício do painel (eram religadas sem verificação).
- Removida referência desnecessária ao nome do fundador no comando `!contato`.
- Import sem uso e variável morta removidos da API do painel (lint limpo).

---

## [0.1.0] - 2025-12 → 2026-12 — Base completa (consolidado, sem repetições)

### Multi-contas (multi-device)

- Vários números no **mesmo processo**: conta principal (`main`) + contas extra, cada uma com sessão própria em `lib/sessions/<id>/` (migração automática da antiga `lib/session_data`).
- Gestão pelo chat (`!contas add/rm/limpar/reiniciar`) e pelo painel web (adicionar, código de pareamento, QR sob pedido, limpar, reconectar, remover).
- Sockets por "geração": eventos de sockets antigos são ignorados — nunca há dois sockets para a mesma conta (fim do efeito "serra" de desconectar/conectar em loop).

### Sessão durável e conexão

- **A sessão sobrevive a reinícios, quedas de rede e deploys.** Só é limpa quando o WhatsApp informa desvinculação (`loggedOut`/401) ou quando o dono pede — e nesse caso vai para uma **lixeira recuperável** (`lib/sessions/.lixeira`, 2 cópias por conta).
- Reconexão automática com **backoff exponencial** para todas as outras quedas; `connectionReplaced` espera 45 s; `restartRequired` reconecta em 1 s (normal após pareamento).
- **QR só quando pedir:** nada de QR no terminal (`printQRInTerminal: false`) nem QR girando no site. O arranque sem sessão pede **código de pareamento de 8 dígitos** pelo número (registado, `BOT_NUMBER` ou digitado no terminal); no painel o QR vira imagem apenas com o clique em **"Gerar QR"**.
- **Deploy sem travar:** o painel web sobe **antes** da conexão do WhatsApp (health check da plataforma passa de imediato) e o arranque não bloqueia na geração de QR.

### Comandos (200+)

- Crescimento de 129 → **200+ comandos reais** (207 arquivos, 15 categorias, 521 aliases, zero conflitos) com categorias normalizadas e aliases PT/EN.
- **Bíblia completa** (bible.helloao.org): `!biblia`, `!salmo`, `!proverbio`, `!evangelho`, `!devocional`, `!oracao`, `!fe`.
- **Fé & religião islâmica:** `!alcorao` (árabe+PT), `!hadith` (offline), `!salat`, `!hijri`, `!qibla`, `!dua`.
- **Ciência & espaço:** `!iss`, `!astronautas`, `!lancamento`, `!lua`, `!sol`, `!ar`, `!populacao`, `!covid`, `!planeta`, `!numerofato`, `!anofato`.
- **Esportes:** `!futebol` (ESPN), `!nba`. **Saúde:** `!imc`, `!agua`.
- **APIs públicas resilientes:** `!pais` (CountriesNow com fallback), `!wikipedia` (UA próprio contra 403), `!cripto` (fallback Binance + BRL), entre outras.
- **Diversão/jogos:** `!quiz`, `!jokenpo`, `!loteria`, `!equipa`, `!charada`, `!bola8`, `!sorte`, `!verdade`, `!desafio`, `!nunca`, `!numerologia`, `!signo`, `!nomes` e mais.
- Comandos de dono/informação: `!about`, `!dashboard`, `!logs`, `!canalid`, `!canais`, `!postcanal`, `!livro`, `!universidade`, `!reload`/`!atualizarcmd`, `!broadcast`, `!eval`, `!exec`, `!backupcmd`.

### Anti-ban e comportamento

- **Fila de envio** com atraso 5–10 s + **"Digitando..."** durante todo o atraso; mídia com atraso menor.
- Anti-spam: cooldown por usuário (dono imune) e limite de comandos/minuto por chat.
- Bot só responde em grupos onde é **administrador** (com cache de 10 min); `!config` pode desligar.
- Boas-vindas/despedida em grupos com layout em caixa.

### Marca e identidade

- **Marca unificada: CarsaiBot** — removidas todas as menções a "cbot"/"CARS AI BOT" do código, site, aliases e chaves de ativação (`carsaibot-XXXXX`).
- **Banner e logo oficiais** (imagens do dono): `assets/banner.jpg` no hero do site e `assets/logo.jpg` como favicon/marca/login/rodapé e imagem enviada nos **menus do WhatsApp**.
- Menus do WhatsApp em **caixa aberta** (sem fechar o contorno) com texto **centralizado**.
- Créditos **CarsaiDev** em todas as respostas; links oficiais carsaimz.vercel.app e carsaidev.vercel.app; pagamentos de apoio e-Mola/M-Pesa/m-Kesh.

### Painel web (reescrito do zero)

- Páginas **renderizadas no servidor** (`lib/dashboard-site.js`): Visão geral, Números & contas, Comandos, Canais, Donos, Configurações, Logs, Sobre — sem duplicação de conteúdo e sem recriar estrutura no cliente.
- **Gráficos** (Chart.js): mensagens por hora, comandos mais usados, tipos de conversa; estatísticas de sistema.
- **Configurações no site** (sem terminal): todas as chaves do `runtimeconfig` com editar/repor; **IA multi-provedor com teste ao vivo**.
- Corrigido o erro `Cannot read properties of undefined (reading 'filter')` (guardas defensivas + cache-busting `?v=versão-época` nas assets e HTML sem cache).
- Atualização da lista de contas **sem atrapalhar a digitação** (assinatura de estado; redesenha só quando algo muda de verdade).
- Bind em **0.0.0.0** com porta automática: `PORT` → `SERVER_PORT` (Pterodactyl/Wispbyte) → `DASH_PORT` → 8080; Termux com 8080/8030/3380; subdomínio da plataforma aponta para a porta injetada.

### IA multi-provedor

- Provedores: **Gemini, GPT, OpenRouter, FreeLLMAPI, Z.ai** com **fallback gratuito embutido** e troca automática em falhas (fim do erro 400 travando o comando).
- Chaves guardadas **no servidor** (`database/ai.json`, fora do repositório); configuração pelo chat (`!config ia`) ou painel.

### Infra e qualidade

- Versão **0.1.0** em `package.json` (era 1.0.0 legada) e fontes de versão unificadas.
- Corrigido crash `ERR_MODULE_NOT_FOUND` das dependências internas do Baileys (versões fixadas via `overrides` no `package.json`).
- ESLint limpo (0 erros) e scripts de verificação: `scripts/auditar-comandos.js`, `verificar-aliases.js`, `verificar-conflitos.js`, `teste-apis-publicas.js`, entre outros.
- Donos gerenciáveis no chat (`!dono`) e no site, com dois números padrão protegidos.

---
