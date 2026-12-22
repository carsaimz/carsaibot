# 📖 DOCUMENTATION — CarsaiBot

Manual completo do **CarsaiBot** (v0.2.0): instalação, configuração, multi-contas, aluguel, painel web, comandos e solução de problemas.
Para a apresentação do projeto veja [ABOUT.md](ABOUT.md); histórico de versões em [CHANGELOG.md](CHANGELOG.md).

---

## 1. Requisitos

- **Node.js ≥ 18** (recomendado 20+) e npm ≥ 9
- Conexão à internet (o WhatsApp é acessado via biblioteca Baileys, sem API oficial)
- Funciona em: **Linux/Windows/macOS**, **Termux (Android)** e hospedagens (Pterodactyl/Wispbyte/freesrv, VPS, etc.)

## 2. Instalação

```bash
git clone https://github.com/carsaimz/carsaibot.git
cd carsaibot
npm install
npm start
```

No Termux (Android):

```bash
pkg update && pkg install nodejs git -y
git clone https://github.com/carsaimz/carsaibot.git
cd carsaibot && npm install && npm start
```

### 2.1 Primeira conexão (pareamento)

O bot **nunca gera QR sozinho**. Conta sem sessão fica em *"Aguardando pareamento"* e você escolhe:

1. **Código de pareamento (recomendado):** informe o número no painel web (página *Números & contas* → *Pedir código*) ou use `!contas parear main <número>`; no Termux/PC o arranque pergunta o número no terminal. Digite o código de 8 dígitos no WhatsApp: **Aparelhos ligados → Ligar com número de telefone**.
2. **QR (opcional):** botão **Gerar QR** no cartão da conta, só quando você clicar.

O número também pode vir por variável de ambiente: `BOT_NUMBER=2588xxxxxxxx npm start`.

### 2.2 Portas

- Padrão: **8080**. Ordem de detecção: `PORT` → `SERVER_PORT` (Pterodactyl/Wispbyte) → `DASH_PORT` → 8080.
- Termux: use `PORT=8080`, `PORT=8030` ou `PORT=3380 npm start` conforme a plataforma.
- O servidor escuta em **0.0.0.0** (nunca apenas localhost) para funcionar atrás de proxies e subdomínios (ex.: `carsaibot.freesrv.com` apontando para a porta injetada).

## 3. Multi-contas (multi-device)

Vários números correm no **mesmo processo**, cada um com sessão, socket e fila anti-ban próprios.

```
!contas                              — lista contas, estados e aluguéis
!contas add <número> [período]       — adiciona e pareia (7d, 1h, teste…)
!contas parear <número|id|main> <número> — pede código de pareamento de novo
!contas renovar <número> [período]   — renova/altera a duração (só dono)
!contas rm <número|id>               — remove conta extra e apaga a sessão
!contas limpar <número|id>           — limpa a sessão (novo pareamento)
!contas reiniciar <número|id>        — reconecta sem limpar a sessão
```

No painel web (página **Números & contas**): adicionar número com duração, pedir código, gerar QR sob pedido, limpar sessão, reconectar, renovar e remover — tudo pelo navegador.

- **Limite de contas:** `maxContas` (padrão 6; 0 = sem limite) — alterável no site ou `!config set maxContas 10`.
- A conta **principal** (`main`) não pode ser removida; pode limpar a sessão/parear de novo.
- Sessões ficam em `lib/sessions/<id>/`; contas antigas em `lib/session_data` são migradas automaticamente.

## 4. Aluguel e duração de sessão

Alugue o bot por horas ou dias:

```
!alugar 258840000000 7d       — aluga por 7 dias
!alugar 258840000000 1h       — aluga por 1 hora
!alugar 258840000000 teste    — aluguel de teste (30 minutos)
!alugar 258840000000          — tempo indeterminado
!alugar ver                   — lista aluguéis e o tempo restante
!contas add 258840000000 7d   — equivalente pelo comando de contas
```

**Períodos aceites:** `30m`, `90m`, `1h`, `2h`, `1d`, `7d`, `30d`, `1semana`, `teste` (= 30 min). Sem período = **indeterminado** (não expira).

**O que acontece no fim do tempo:**
1. O monitor interno (verifica a cada 30s) encerra a sessão da conta: o socket fecha e a conta fica marcada como **Expirada**.
2. A conta **não reconecta sozinha** e o usuário não consegue religá-la — apenas o dono reativa:
   - chat: `!contas renovar <número> [período]`
   - site: botão **Renovar** no cartão da conta
3. Renovar mantém a sessão em disco: se ela ainda for válida, a conta volta online imediatamente; se o WhatsApp a invalidou, volta ao pareamento normal.
4. Os donos recebem um aviso automático no WhatsApp quando um aluguel expira.

Também é possível **renovar antecipadamente** (estende a partir do tempo restante) ou tornar uma conta indeterminada (`!contas renovar <número>` sem período).

## 5. Painel web

Sobe junto com o bot no mesmo processo. Páginas:

| Página | O que faz |
|---|---|
| **Visão geral** | Uptime, mensagens recebidas/enviadas, erros, gráficos (por hora, por tipo, comandos mais usados), memória e sistema |
| **Números & contas** | Adicionar número (+ duração/aluguel), código de pareamento, QR sob pedido, limpar/reconectar/renovar/remover contas, reiniciar tudo |
| **Comandos** | Lista completa com busca, categorias e aliases |
| **Canais** | Registar/remover canais (newsletters) que o bot deve ler |
| **Grupos (aprovação)** | Aprovar/retirar aprovação dos grupos em que o bot está, com filtros por estado (o bot só responde em grupos aprovados — ver §7.1) |
| **Donos** | Gerir donos extra (exige senha do painel alterada) |
| **Configurações** | **Quase todas as configurações do bot** (ver §6), IA multi-provedor com teste ao vivo |
| **Logs** | Últimos eventos com filtro por nível |

**Login:** senha padrão `carsaidev` — **troque** em `!config set dashboard.password <nova>` (ou na própria página Configurações). A gestão de donos fica bloqueada enquanto a senha padrão estiver em uso.

## 6. Configuração

**Regra de ouro:** enquanto o bot está a correr o terminal não está disponível — por isso **quase todas as configurações são feitas no site** (página *Configurações*) ou no chat com `!config`. As alterações aplicam-se na hora e ficam guardadas em `database/config.json` (sobrevivem a reinícios).

```
!config                     — lista todas as chaves
!config set <chave> <valor> — altera e aplica
!config reset <chave>       — volta ao padrão
!config ia                  — configurar a IA (provedor/modelo/chave)
```

Chaves principais (todas editáveis no site também):

| Chave | Tipo | Descrição |
|---|---|---|
| `botName` | texto | Nome exibido nas mensagens |
| `prefix` | texto | Prefixo dos comandos (padrão `!`) |
| `timezone` | texto | Fuso (padrão `Africa/Maputo`) |
| `messageDelay` / `messageJitter` | número | Atraso anti-ban entre mensagens (ms); final = delay + jitter aleatório (padrão 5–10s) |
| `simulateTyping` | sim/nao | "Digitando..." antes de responder |
| `commandCooldown` / `maxCommandsPerMinute` | número | Anti-spam por usuário e por chat |
| `autoSticker` | sim/nao | Responder "s" em mídia com figurinha |
| `antilink` | sim/nao | Anti-link global em grupos |
| `requireGroupApproval` | sim/nao | **Só responder em grupos APROVADOS pelo dono** (padrão **sim**; aprovação com `!aprovargrupo`/`!grupos` ou na página Grupos do site) |
| `requireBotAdminInGroups` | sim/nao | Nos grupos aprovados, exigir ainda que o bot seja admin (padrão **não**; secundário à aprovação) |
| `onlyAdminMode` | sim/nao | Só admins usam comandos |
| `allowNewsletters` | sim/nao | Atuar nos canais registados |
| `boasVindas` | sim/nao | Boas-vindas/despedida em grupos |
| `adminCacheTTL` | número | Cache do status de admin (s) |
| `maxContas` | número | Máximo de contas extra (aluguel incluído) |
| `botNumber` | texto | Número do bot para pareamento por telefone |
| `dashboard.password` / `dashboard.port` / `dashboard.enabled` / `dashboard.publicUrl` | vários | Painel web (porta exige reinício) |
| `siteOficial` / `siteSecundario` | texto | Links nos menus |
| `openWeatherKey`, `newsApiKey`, `tmdbApiKey`, `omdbApiKey`, `speechApiKey` | segredo | Chaves de APIs externas (ficam mascaradas) |

**IA:** configure provedor/modelo/chave no site (ou `!config ia`). Provedores: Gemini, GPT, OpenRouter, FreeLLMAPI, Z.ai. Sem chave configurada usa um **fallback gratuito**. As chaves ficam em `database/ai.json` no servidor — nunca vão para o repositório.

**Variáveis de ambiente** (alternativa para produção): `BOT_NUMBER`, `OWNER_NUMBERS`, `BOT_PREFIX`, `MESSAGE_DELAY`, `MESSAGE_JITTER`, `DASH_PASSWORD`, `PORT`/`SERVER_PORT`/`DASH_PORT`, `DASHBOARD_URL`, `OPENWEATHER_KEY`, etc. Ver `configuration.js` para a lista completa.

## 7. Comandos

- **200+ comandos** em 15 categorias: `informacao`, `diversao`, `grupos`, `admin`, `saude`, `religiao`, `utilidades`, `dono`, `pesquisa`, `ciencia`, `jogos`, `multimidia`, `dev`, `download`, `esportes`.
- Veja tudo com `!menu` (ou `!comandos`), ou na página **Comandos** do site (com busca e aliases).
- Comandos de dono: `!contas`, `!alugar`, `!grupos`, `!aprovargrupo`, `!desaprovargrupo`, `!dono`, `!broadcast`, `!config`, `!dashboard`, `!logs`, `!canais`, `!postcanal`, `!eval`, `!exec`, `!backupcmd`, entre outros.
- Recarregar comandos sem reiniciar: `!atualizarcmd` (ou `!reload`).
- A lista viva de comandos está na pasta `commands/` — um arquivo = um comando (com `nome`, `descricao`, `categoria`, `aliases`, `executar`).

### 7.1 Aprovação de grupos (v0.3.0)

O bot **só responde em grupos aprovados pelo dono** (admin ou não). O estado fica em `database/grupos.json`.

```
!aprovargrupo              — aprova o grupo ATUAL (dono; funciona de dentro de grupo pendente)
!aprovargrupo <id@g.us>    — aprova por ID
!desaprovargrupo           — retira a aprovação do grupo atual (dono)
!grupos                    — lista grupos do bot com estado ✅/⏳
!grupos aprovar <n>        — aprova pelo número da lista
!grupos desaprovar <n>     — desaprova pelo número da lista
!grupos pendentes          — só os não aprovados
```

No painel web, a página **Grupos (aprovação)** faz tudo isto com botões. O portão liga/desliga com `requireGroupApproval` (site/chat/env).

### 7.2 Botões interativos (v0.3.0)

Os menus e listas do bot usam o formato atual do WhatsApp (interactiveMessage + native flow: `quick_reply` e `single_select`). Ao tocar num botão, a resposta é convertida no comando equivalente (`cmd:animes` → `!animes`; `cmd:animes lista` → `!animes lista`). Se o cliente não suportar, o bot envia os formatos legados e, em último caso, texto com os comandos copiáveis — nada de mensagens que não aparecem.

### 7.3 Animes Grátis (v0.3.0)

`!animes` é comando próprio (aliases `!ag`, `!animesgratis`, `!assistiranimes`) — catálogo do dono com links dos episódios para assistir no navegador: `!animes <título>` · `<título> <ep>` · `lista` · `alta` · `novos` · `dublados` · `generos` · `genero <nome>` · `aleatorio` · `buscar <termo>` · `info <id|nome>` · `eps` / `ep <n>` / `prox` / `ant` / `play <nome> <ep>`. O antigo `!anime <nome>` (TMDB) continua como `!anime` / `!aninfo`.

### 7.4 Comando Play — assistir filmes e séries (v0.4.0)

Novo scraper `lib/comandoplay.js` ligado aos comandos de filmes/séries. Fonte: **comandoplay.tv** (tema MovieWP). O bot procura o mesmo título lá e devolve os links finais de reprodução (`watch.brstream.cc/watch?v=...`), resolvendo sozinho os embeds `embedplay.icu` (o player real fica nos botões da página deles).

- **`!filme <título>`** (`!movie` `!filmes` `!cinema`) — infos TMDB + servidores do Comando Play em links clicáveis (+ download quando existe). Ambiguidade → botões com os outros resultados.
- **`!serie <título>`** (`!series` `!tv` `!tvshow`) — infos TMDB + botões por temporada. **`!serie <slug> temp <n>`** (ou botão) lista TODOS os episódios da temporada com o link de assistir de cada um e o download; sessão de 20 min permite `!serie temp <n>` sem repetir o nome.
- **`!assistir <título>`** (`!ver` `!comandoplay` `!cp`) — busca rápida: séries devolvem botões de temporada + "Não é? …" com alternativas; filmes devolvem os servidores diretos. Aceita slug direto (`!assistir the-boys`).
- **`!dominiopublico`** (`!gratis` `!classicos`) — a busca antiga de filmes LEGAIS no Internet Archive (domínio público/CC), preservada do dono.

Detalhes técnicos: busca pela API do tema (`wp-json/moviewp/search/?keyword=…&nonce=…`, nonce extraído do HTML); séries têm mapa `var streaming`/`var download` com chaves `s<temporada>_<episódio>`; filmes têm âncoras dentro de `class="multi"`; matching do título normalizado (sem acentos) com IMDb de reserva; HTTP por **curl** porque a Cloudflare bloqueia o fingerprint TLS do Node; caches: buscas 10 min, páginas 30 min, embeds 1 h. Resolução de episódios com concorrência 5 e espaçamento leve.

## 8. Comportamento da conexão (referência técnica)

| Evento | O que o bot faz |
|---|---|
| Reinício do processo/deploy | Sessão preservada em `lib/sessions/` → reconecta sozinho, **sem novo QR/código** |
| Queda de rede/timeout/stream | Reconexão automática com backoff exponencial (até 5 min), sessão intacta |
| `connectionReplaced` (440) | Sessão preservada; nova tentativa em 45s |
| `restartRequired` (515) | Reconecta em 1s (normal logo após pareamento) |
| `loggedOut` (401) = desvinculado no celular | Sessão movida para `lib/sessions/.lixeira` (recuperável) e conta volta a *"Aguardando pareamento"* |
| Conta sem sessão | **Sem loop**: fica em *"Aguardando pareamento"* até o dono pedir código (site/chat) |
| Aluguel expirado | Sessão encerrada, conta marcada **Expirada**, não religa — só dono renova |

## 9. Solução de problemas

**O site mostra "Aguardando pareamento"** → normal para contas novas/limpas: informe o número e clique *Pedir código*; digite o código no celular.

**Depois de um deploy o bot não pede QR** → correto: a sessão sobrevive e ele reconecta sozinho. Só pedirá pareamento se o número foi desvinculado no WhatsApp.

**"Limite de contas atingido"** → aumente com `!config set maxContas <n>` (0 = sem limite).

**Conta expirada não conecta** → é proposital: reative com `!contas renovar <número> [período]` ou o botão *Renovar* no site.

**Erro `ERR_MODULE_NOT_FOUND` em dependências internas** → `rm -rf node_modules package-lock.json && npm install` (as versões problemáticas já estão fixadas via `overrides` no `package.json`).

**Painel não abre** → confirme a porta (`PORT`/`SERVER_PORT`/`DASH_PORT`) e o bind `0.0.0.0`; veja os logs da plataforma. O painel sobe **antes** da conexão do WhatsApp justamente para o health check da plataforma passar.

**Comando não existe/contagem baixa** → `!atualizarcmd` recarrega a pasta `commands/`; o total correto aparece em `!comandos` e no site.

**Perdi a senha do painel** → edite `database/config.json` (remova a chave `dashboard.password`) e reinicie, ou defina `DASH_PASSWORD` antes de arrancar.

## 10. Estrutura do projeto

```
├─ index.js             # ponto de entrada: multi-contas, reconexão, aluguel
├─ connection.js        # socket Baileys por conta (pareamento por código, QR sob pedido)
├─ configuration.js     # valores padrão (tudo sobrescrito por env / site / !config)
├─ clean.js / start.sh  # utilitários de limpeza de sessão e arranque
├─ commands/            # 200+ comandos (1 arquivo = 1 comando)
├─ lib/
│  ├─ accounts.js       # multi-contas + períodos/aluguel (parsePeriodo, expiraEm)
│  ├─ botstate.js       # estado por conta (QR sob pedido, pareamento, status)
│  ├─ dashboard.js      # API do painel (Express)
│  ├─ dashboard-site.js # páginas renderizadas no servidor
│  ├─ dashboard-public/ # app.js + style.css do painel
│  ├─ runtimeconfig.js  # configurações alteráveis no chat/site
│  ├─ queue.js          # fila anti-ban (delay + "Digitando...")
│  ├─ owners.js         # donos (padrão + extras)
│  ├─ channels.js       # canais registados
│  ├─ ai.js             # IA multi-provedor com fallback
│  └─ sessions/         # sessões por conta (.lixeira = sessões recuperáveis)
├─ database/            # grupos, canais, estatísticas, contas, overrides
└─ assets/              # logo.jpg e banner.jpg oficiais
```

## 11. Segurança

- **Nunca** coloque chaves de API no código: use o site/`!config` (ficam em `database/`, fora do git) ou variáveis de ambiente.
- Troque a senha do painel (`dashboard.password`) logo na primeira instalação.
- Mantenha os créditos ao usar/derivar o código — implementação de autoria de **CarsaiDev**.

---

CarsaiBot v0.2.0 — CarsaiDev 🇲🇿
