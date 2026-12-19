# CHANGELOG — CarsaiBot

Todas as mudanças notáveis deste projeto são documentadas neste arquivo.

> **Política de versão:** a partir da **v0.1.0**, cada atualização **incrementa a versão** (minor para recursos novos, patch para correções). O histórico abaixo está consolidado: tudo o que foi feito antes da v0.2.0 ficou agrupado na versão correspondente, **sem entradas repetidas**.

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
