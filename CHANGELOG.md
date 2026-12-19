
# CHANGELOG - CarsaiBot

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.


## [0.1.0] - 2026-12-19 (onda 12 — QR só quando pedir + código de pareamento no arranque + banner/logo oficiais)

### Alterado

- **FIM DO QR INFINITO (o QR só existe quando o dono pede):** o bot deixou de imprimir QR no terminal (`printQRInTerminal: false`) e deixou de guardar/exibir QR no painel por conta própria. O Baileys ainda recebe o QR rotativo do servidor (a cada ~20s, quando a conta não está pareada), mas ele fica guardado em silêncio (`botstate.qrRaw`) e SÓ vira imagem quando o dono clica **"Gerar QR"** (endpoint `POST /api/accounts/:id/qr`, instantâneo se já houver QR cru; **"Fechar"** esconde, `DELETE` do mesmo endpoint). Enquanto não há pedido, aparece UM aviso por tentativa de conexão — nunca mais um QR novo a cada 3-5 segundos.
- **Arranque sem sessão = CÓDIGO DE PAREAMENTO, não QR:** no primeiro boot (ou após limpeza/desvinculação) o bot pede o **código de pareamento de 8 dígitos** para o número conhecido (número registado, `BOT_NUMBER` ou digitado no terminal do Termux/PC) e mostra as instruções ("Aparelhos ligados → Ligar com número de telefone"). Sem número configurado e sem terminal, ele só avisa para parear pelo painel web — **nunca gera QR sozinho**.
- **Deploy que não trava mais:** a geração de QR no terminal inundava os logs da plataforma e fazia o deploy parecer parado. Com o QR desligado por defeito, o arranque em hospedagem é limpo e o painel sobe de imediato; a sessão continua sobrevivendo a reinícios/deploy (só `loggedOut`/401 ou limpeza pelo dono apagam).
- **Site: atualização das contas sem atrapalhar:** a página "Números & contas" deixou de redesenhar tudo a cada 5s (o que apagava o que se estava digitando). Agora só redesenha quando algo muda de verdade (assinatura de estado) E enquanto você digita num formulário dos cartões nada é redesenhado (aplica ao sair do campo).
- **QR no painel só sob pedido:** no cartão de cada conta o QR aparece com hora de geração + botões **Atualizar** e **Fechar**; sem QR pedido, o cartão recomenda o código de pareamento e mostra o botão "Gerar QR". Textos do site, do `!contas` e dos logs alinhados ("código de pareamento é o caminho; QR é opcional").

### Adicionado

- **Banner e logo oficiais (imagens do dono):** `assets/banner.jpg` (HUD azul futurista) como **banner do site** (hero da Visão geral com logo por cima) e `assets/logo.jpg` (robô CarsaiBot) como **logo/ícone oficial**: favicon, marca da barra lateral, login, rodapé e imagem enviada nos **menus do WhatsApp** (`config.logo`, substitui o antigo carsaibot.png). Servidos por `/assets/logo.jpg` e `/assets/banner.jpg`.


## [0.1.0] - 2026-12-19 (onda 11 — 206 comandos: Bíblia completa, ciência, esportes, saúde e mais)

### Adicionado

- **77 comandos novos (129 → 206 reais)** — o `!comandos`, `!menu`, `!about` e a página "Comandos" do site agora mostram **206 comandos** em **15 categorias** normalizadas, com **724 nomes/aliases únicos sem conflitos** (`scripts/verificar-conflitos.js`).
  - **✝️ Bíblia completa (bible.helloao.org — Bíblia Livre em português):** `!biblia` (passagem por referência, intervalo até 10 versos, capítulo resumido, `aleatoria` entre 80+ passagens clássicas, lista de livros), `!salmo` (aleatório entre clássicos ou capítulo/versos), `!proverbio`, `!evangelho` (só os 4 Evangelhos), `!devocional` (versículo do dia + reflexão rotativa, muda a cada dia), `!oracao` (10 temas: manhã, noite, família, trabalho, viagem, cura, gratidão, dificuldade, filhos, paz + negócios/estudo), `!dua` (15 súplicas islâmicas com árabe + tradução), `!fe` (índice de toda a categoria de fé). O `!versiculo` deixa de reivindicar o alias `biblia` (agora aponta para o comando completo).
  - **🔬 Ciência & Espaço:** `!iss` (posição ao vivo), `!astronautas` (pessoas no espaço), `!lancamento` (próximos foguetões, thespacedevs), `!lua` (fase por cálculo astronómico local, sem API), `!sol` (nascer/pôr por cidade ou coordenadas), `!ar` (qualidade do ar PM2.5/PM10), `!populacao` (histórico por país), `!covid` (disease.sh), `!planeta` (ficha dos 8 planetas), `!numerofato` (primo/quadrado/romano/binário/divisores, calculado localmente), `!anofato` (banca histórica com foco em Moçambique).
  - **⚽ Esportes:** `!futebol [liga]` (ESPN: premier, champions, portugal, laliga…), `!nba`.
  - **💚 Saúde:** `!imc`, `!agua` (meta diária por peso).
  - **🎮 Diversão & jogos:** `!quiz` (12 perguntas PT de cultura geral + OpenTDB EN como extra, com resposta por `!quiz A-D`), `!jokenpo`, `!loteria`, `!equipa`, `!charada` (40 charadas com `!charada resposta`), `!bola8`, `!sorte`, `!verdade`/`!desafio`/`!nunca`, `!numerologia`, `!signo`, `!nomes`, `!dica` (20 dicas), `!citacao`, `!motivacao`, `!conselho` (adviceslip), `!chucknorris`, `!fato` (uselessfacts), `!fatogato`/`!fatocao`, `!raposa`/`!pato` (imagens), `!pessoa` (randomuser com foto).
  - **🛠️ Utilidades:** `!cep` (ViaCEP), `!ddd` (BrasilAPI), `!moedas` (Frankfurter/BCE com conversão), `!diasate`, `!idade` (exata + próximo aniversário), `!fusos` (10 cidades), `!calendario` (grade do mês), `!contato`, `!regras`, `!reverter`, `!alternado`, `!fontes` (4 estilos unicode), `!palavras`, `!hash` (SHA-256/SHA-1/MD5), `!binario` (bidirecional), `!morse` (bidirecional), `!receita` (TheMealDB com foto e ingredientes), `!cocktail` (TheCocktailDB), `!avatar` (DiceBear PNG), `!bandeira` (flagcdn 1280px).
  - **🔍 Pesquisa:** `!manga`/`!personagem` (AniList GraphQL com capa, o Jikan estava inacessível), `!github` (perfil e repositório), `!dicionario` (Dicionário Aberto).
  - **👥 Grupos:** `!grupoinfo`, `!setnome`, `!resetlink`, `!apagar`, `!reagir`, `!perfil`.
- `lib/api.js` — helpers partilhados para APIs públicas (User-Agent próprio contra 403, `getJSON` com fallback entre várias URLs, timeout, download de imagens) e `lib/biblia-livros.js` (mapa de livros USFM + 80 passagens clássicas partilhado pelos comandos da Bíblia).

### Alterado

- **Categorias normalizadas** em 16 comandos antigos: `Download`→`download`, `musica`→`download`, `midia`/`voz`/`figurinhas`→`multimidia`, `conversao`/`geral`→`utilidades`, `interacao`→`diversao`. Novos títulos no `!menu`: Ciência & Espaço, Esportes, Saúde.
- **Conflitos de alias resolvidos** (o carregador sobrescreve em silêncio): `suporte` (ajuda) liberado para `!contato`, `bola8`/`oracao`/`signo`/`zodiaco`/`letras`/`exchange`/`foto perfil` redistribuídos para os comandos certos.
- `scripts/teste-novos-comandos.js`: **75 testes funcionais** (mock de socket) contra as APIs reais — todos passam. `scripts/teste-novas-apis.js` valida os endpoints antes de incluir.


## [0.1.0] - 2026-12-19 (onda 10 — sessão sobrevive a reinícios, fim do "desconecta sozinho", ícone simples)

### Corrigido

- **SESSÃO SÓ MORRE NA DESVINCULAÇÃO (pedido do dono):** a sessão em disco **sobrevive a reinícios, quedas de rede e falhas de arranque**. A auto-limpeza de arranque (3 tentativas) foi **REMOVIDA** e `forbidden` (403), `badSession` (500) e `multideviceMismatch` (411) **nunca mais** limpam sessão — todas essas quedas apenas reconectam com backoff, com a sessão intacta.
- **Única queda que limpa: `loggedOut` (401)** = número desvinculado no WhatsApp (Aparelhos ligados → Sair). Nesse caso a pasta da sessão é movida para uma **lixeira recuperável** (`lib/sessions/.lixeira`, 2 cópias por conta) em vez de apagada.
- **Fim do efeito "serra" (desconecta sozinho em loop):** cada socket tem uma **geração**; eventos de sockets substituídos são ignorados e `iniciarConta` cancela timers de reconexão pendentes — **nunca há dois sockets para a mesma conta** (que lutavam entre si gerando `connectionReplaced` em cascata).
- **`connectionReplaced` (440)**: retry em 45s com sessão preservada (não luta com outro WhatsApp Web). **`restartRequired` (515)**: reconecta em 1s (normal após o pareamento).
- **Reinício pelo painel à prova de corridas:** cancela timers, invalida gerações e é guardado contra execução dupla (`reinicioEmCurso`).
- **Erro "Cannot read properties of undefined (reading 'filter')" nas Configurações do site:** vinha de um `app.js` antigo em cache do navegador. Agora as páginas são servidas com `Cache-Control: no-store`, os assets levam **cache-busting por versão** (`app.js?v=0.1.0-2`) e o cliente (`app.js`) usa `comoLista()` em **todas** as respostas — qualquer resposta inesperada vira lista vazia, nunca crash.
- `require('@hapi/boom')` no `connection.js` devolvia o módulo e não a classe `Boom` — rejeição "instanceof is not callable" no encerramento; corrigido.

### Adicionado

- `scripts/teste-reconexao.js`: teste comportamental da conexão com sockets falsos — **11 verificações** que provam a política da sessão (rede/403/500/411/440 preservam; 401 limpa para a lixeira; eventos de socket velho ignorados).
- `scripts/teste-dashboard-api.js`: verifica todas as rotas e páginas do painel (inclui cache-busting) e sai com código de erro.

### Alterado

- **Ícone novo, limpo e simples** (`assets/carsaibot.svg` + `carsaibot.png` 1024px regenerado): balão do WhatsApp centrado e inteiro dentro do cartão + antena de robô ciano — sem anel pontilhado, sem brilhos, sem recortes.


## [0.1.0] - 2026-12-19 (onda 9 — multi-contas (multi-device), fé & religião, marca CarsaiBot)

### Adicionado

- **Multi-contas / multi-device:** o bot corre **vários números de WhatsApp no mesmo processo**.
  - `lib/accounts.js`: registo em `database/accounts.json`, sessões em `lib/sessions/<id>/` com **migração automática** da antiga `lib/session_data` → `lib/sessions/main` (ninguém perde o pareamento).
  - `index.js` refatorado: um socket Baileys, fila anti-ban e handlers **por conta** (`iniciarConta`/`pararConta`); a conta principal mantém compatibilidade total.
  - **Comando `!contas` (dono):** listar, `add <número>` (pede código de pareamento e mostra no chat), `rm`, `limpar` e `reiniciar` — aliases `!conta`, `!numeros`, `!accounts`, `!multiconta`.
  - **Site:** nova página **"Números & contas"** (`/contas`) com cartão por conta (QR ao vivo, código de pareamento, estado, último erro) e ações por conta; `/conectar` faz **301** para `/contas`.
  - **API:** `GET/POST /api/accounts`, `POST /api/accounts/:id/pairing|wipe|restart`, `DELETE /api/accounts/:id` (principal protegida contra remoção).
- **Comandos de Fé & Religião (categoria nova no `!menu`):**
  - `!alcorao` — Alcorão árabe + português (El-Hayek) via alquran.cloud: aya, intervalo (máx. 5), aleatório, lista das 114 suras e sura completa por nome (Fatiha, Yasin…).
  - `!hadith` — hadiths autênticos (árabe + tradução PT) com **colecção curada embutida** — funciona sem internet; por número ou aleatório, com lista de temas.
  - `!salat` — horários de oração por cidade (Aladhan), 17 cidades embutidas (Maputo, Matola, Beira, Nampula, Meca…) + Nominatim; coordenadas também aceitas.
  - `!hijri` — data islâmica de hoje ou `!hijri dd-mm-aaaa`, com feriados do dia.
  - `!qibla` — direção de Meca em graus/ponto cardeal (Aladhan + cálculo local como fallback).
- **Mais APIs públicas:** `!livro` (Open Library) e `!universidade` (universities.hipolabs.com).
- **Menu:** nova categoria `religiao` → "🌙 Fé & Religião".

### Corrigido

- **Sessão auto-limpa também no arranque:** 3 quedas de conexão seguidas **sem nunca ter conectado** limpam a sessão automaticamente e voltam ao pareamento (QR/código) — fim da limpeza manual quando o bot inicia com erro de "foi desconectado". Aplicado por conta.
- **Sessão stale:** `connection.js` cria a pasta da sessão e o estado/QR ficam **por conta** no `lib/botstate.js` (mapa de contas + compatibilidade com a API antiga).

### Alterado

- **Marca: é CarsaiBot** — removidas **todas** as menções a "cbot" (205 substituições em 108 ficheiros), incluindo aliases (`!sobrecbot`), chaves de ativação (`cbot-…` → `carsaibot-…`) e títulos do site. **Nada de "CARS AI BOT"**: o `!about` e a página "Sobre" explicam a origem do nome — **Carsai = Car (Carimo) + Sai (Saide)**, fundador da Carsai Mozambique.
- `!about` atualizado: multi-contas, comandos de fé, novas APIs e a história do nome.


## [0.1.0] - 2026-12-19 (onda 8 — APIs públicas à prova de tempo, lint limpo, auditoria de segurança)

### Adicionado

- **`scripts/teste-apis-publicas.js`:** bateria que chama 22 comandos com APIs públicas diretamente (sem WhatsApp) e reporta OK/falha com tempo de resposta — qualquer API que mude no futuro é apanhada em segundos.

### Corrigido

- **`!pais` (API CountriesNow mudou de contrato):** o endpoint antigo `POST /countries/capital` agora responde **301** e o axios perdia o corpo no redirect. Migrado para o novo `GET /countries/capital/q?country=...`; `!pais Mozambique` volta a dar Maputo + região + população + bandeira (testado ao vivo).
- **`!wikipedia` (bloqueio 403 da Wikimedia):** a Wikipedia passa a recusar User-Agents genéricos de biblioteca (`axios/1.x`). O comando envia agora um UA descritivo conforme a política da Wikimedia — `!wikipedia Maputo` volta a devolver resumo real (testado ao vivo).
- **`!cripto` resiliente:** a CoinGecko limita por IP com frequência. Agora, ao falhar, cai automaticamente para a API pública da Binance (par USDT, com volume 24h) e busca a taxa USD→BRL real via open.er-api.com (nada de taxas inventadas). Dupla falha mostra mensagem amigável.
- **ESLint sem erros:** `FormData`, `Blob`, `fetch`, `Headers`, `Request`, `Response` e `AbortController` (globals do Node 18+) adicionados ao `eslint.config.js` — `npm run lint` passa com 0 erros.

### Verificado (sem mudanças de código)

- Boot limpo: 121/121 comandos carregados, painel web em `0.0.0.0:8080` (porta via PORT/SERVER_PORT/DASH_PORT), QR de pareamento gerado.
- Páginas `/`, `/conectar`, `/comandos`, `/canais`, `/donos`, `/logs` todas HTTP 200; `/api/*` protegidas por senha.
- Sessão auto-limpa na desconexão (401/403/500/411) e "limpar sessão + conectar outro número" no painel confirmados ao vivo.
- `npm audit`: 0 vulnerabilidades; 440 nomes+aliases únicos, sem conflitos.


## [0.1.0] - 2026-12-19 (onda 7 — logo WhatsApp, sessão auto-limpa, menus centrados, +12 comandos)

### Adicionado

- **Logo nova com o WhatsApp no centro:** `assets/carsaibot.svg` redesenhada com o glifo oficial do WhatsApp (balão + telefone) no meio, antena de robô com halo ciano, anel tecnológico e cartão escuro. Novo `assets/carsaibot.png` (1024px, gerado com cairosvg) usado como imagem nos menus do WhatsApp (`!menu` e `!about`), pois o WhatsApp não renderiza SVG. `configuration.js` passa a apontar `logo` para o PNG.
- **12 novos comandos com APIs públicas (todas testadas, sem chave):**
  - `!pais <nome>` — capital/região/renda/população (CountriesNow + Banco Mundial) + imagem da bandeira (flagcdn);
  - `!feriados [país] [ano]` — feriados públicos (Nager.Date; Moçambique/MZ suportado, com sugestão de códigos vizinhos);
  - `!letra <artista>; <música>` — letras de músicas (LRCLIB);
  - `!gato` / `!cao [raça]` — fotos aleatórias (TheCatAPI / Dog CEO), enviam imagem direto no chat;
  - `!pokemon <nome|nº>` — ficha com tipos em português, stats e arte oficial (PokéAPI);
  - `!nasa [aleatoria]` — foto astronómica do dia (NASA APOD, DEMO_KEY, com aviso claro se limitada);
  - `!terremoto [mag]` — últimos sismos do mundo (USGS);
  - `!cor <hex|nome>` — nome traduzido, RGB/HSL e cor complementar (TheColorAPI);
  - `!distancia <a> -> <b>` — distância entre cidades (Nominatim + haversine + estimativa rodoviária);
  - `!versiculo <livro> <cap>:<verso>` — Bíblia em português, tradução Bíblia Livre (bible.helloao.org), com mapa dos 66 livros;
  - `!meme` — meme aleatório com título/subreddit/upvotes (meme-api.com).
- **Sistema de estilo dos menus em `lib/utils.js`:** `larguraVisual()` (emojis=2 colunas, bandeiras=par), `centro()`, `caixa()` e `caixaMulti()` (largura auto-ajustável) e `divisor()`.

### Alterado

- **Menus redesenhados (caixas abertas + texto centrado):** o `!menu` (hero + secções "Comandos por categoria", "Atalhos de categoria" e "Dicas rápidas"), sub-menus por categoria, `!about` (que agora também envia a logo com a apresentação), `!creditos`, `!info`, `!projetos` e `!ajuda` usam caixas `╭─╮ … ╰─╯` com o texto **sem barras laterais `│`** e centrado por largura visual — acabou o desalinhamento em que as linhas "fechavam" torto no início/fim.

### Corrigido

- **Sessão auto-limpa na desconexão:** em `loggedOut` (401), `forbidden` (403), `badSession` (500) e `multideviceMismatch` (411) o bot já **não encerra o processo** nem pede `npm run limpar-sessao`: limpa `lib/session_data` automaticamente, reinicia o socket no mesmo processo (dashboard continua no ar) e volta a gerar QR/código de pareamento. Quedas comuns (428/408/515) continuam a reconectar **sem** limpar a sessão.
- Verificação ao vivo do fluxo "limpar sessão + conectar outro número" no painel: `POST /api/connect/logout` → sessão apagada → **QR novo** disponível via `/api/status` sem reiniciar o processo.


## [0.1.0] - 2026-12-18 (onda 6 — site refeito do zero, comando !about, sem duplicações)

### Corrigido

- **Site refeito do zero (todas as páginas):** o painel antigo injetava o layout no navegador com `layout.js` (mover DOM) — frágil e com histórico de conteúdo duplicado/estados quebrados. Agora **cada página é gerada no servidor** (`lib/dashboard-site.js`): HTML completo com sidebar, topbar, conteúdo, rodapé e login — nada é injetado ou recriado no cliente. A duplicação de informação fica **estruturalmente impossível** e cada dado aparece em exatamente um lugar (versão só no rodapé, estado só no badge do topbar, menu único no DOM).
- **Rotas novas e limpas:** `/`, `/conectar`, `/comandos`, `/canais`, `/donos`, `/config`, `/logs`, `/sobre` — os antigos `*.html` respondem **301** para as novas (links antigos continuam a funcionar).
- **Conflito `!youtube`:** o comando tinha `nome: "yt"` **e** alias `"yt"` (duplicado consigo próprio), e o exemplo `!youtube` nem sequer estava registado — agora `youtube` é alias e `!youtube` funciona.

### Adicionado

- **Comando `!about` (e `!sobre`, `!sobreobots`, `!capacidades`, `!funcionalidades`, `!oquefaz`):** apresentação detalhada do bot — identidade, desenvolvedor, links, tudo o que sabe fazer por categoria (IA, grupos, downloads, canais, utilidades, diversão), mecanismos anti-ban, painel web, formas de apoio e estado ao vivo (uptime, RAM, nº de comandos). Aliases `sobre`/`about` retirados do `!info` (agora `!info` mostra só sistema; `!sistema` mantém-se).
- **Página "Sobre o bot" no painel** (`/sobre`): mesma apresentação em formato web — hero com a nova logo, grelha de capacidades, links oficiais e números de apoio.
- **Logo `assets/carsaibot.svg` refeita:** silhueta mais limpa (balão + visor + indicador online), legível em 36px e 512px; usada na sidebar, login, favicon e rodapé.
- **CSS e JS do painel reescritos (`style.css` + `app.js`):** sem Bootstrap JS (só CSS próprio + Bootstrap Icons via CDN), sidebar única que desliza no celular com overlay, painel de edição em folha deslizante, tabelas responsivas, tags de nível de log, estados vazios em todos os gráficos/tabelas e auto-refresh por página (logs 10s, conectar 5s, estado 20s).
- **`scripts/verificar-aliases.js`:** deteta conflitos de nomes/aliases entre comandos (no loader, o último sobrescreve o anterior em silêncio) — executa na manutenção de novos comandos.

### Removido

- Ficheiros do painel antigo: `index.html`, `commands.html`, `channels.html`, `owners.html`, `settings.html`, `logs.html`, `conectar.html`, `layout.js`, `admin.js` (substituídos pelo renderizador server-side + `app.js` único).

## [0.1.0] - 2026-12-18 (onda 5 — site cirúrgico, logo nova, conectar pelo site, aliases, portabilidade)

### Corrigido

- **Conteúdo do painel duplicado:** o `layout.js` injetava o HTML de `#conteudo` na template **e** movia os nós originais para `#cbConteudo` — cada página renderizava duas vezes. Agora o conteúdo é apenas movido (uma única vez).
- **Dados que não apareciam no painel:**
  - A home misturava "Canais registados" com a contagem de grupos do cache de admin — agora mostra **Grupos com o bot** e **Canais registados** separados (via `/api/config`).
  - Gráficos sem dados ficavam com canvas em branco — agora há **estado vazio** com ícone e texto.
  - A página "Comandos" ficava vazia antes de o bot conectar — agora o `/api/commands` tem **fallback que lê `commands/` do disco**.
- **Conflitos de aliases no motor de comandos** (o último carregado sobrescrevia o anterior):
  - `!dashboard` executava o comando `painel` (alias duplicado); `!moeda` executava `cripto`; `!tempo` executava `horario`; `!teste` executava `ping`; `fb.js` e `facebook.js` tinham o **mesmo `nome`**.
- **`connection.js` usava caminho de sessão relativo** (`./lib/session_data`) — o bot quebrava se iniciado de outro diretório; agora é absoluto via `path.join(__dirname, ...)`.

### Adicionado

- **Logo nova `assets/carsaibot.svg`** (balão + robozinho, gradiente da marca) usada no menu lateral, offcanvas, login, favicon de todas as páginas e rodapé do painel.
- **Página "Conectar número" no painel** (`conectar.html`) + endpoints `POST /api/connect/pairing` (código de 8 dígitos para qualquer número) e `POST /api/connect/logout` (desconecta, apaga `lib/session_data` e reinicia). Estado do QR/código/sessão visível ao vivo; auto-refresh a cada 5s.
- **`lib/botctl.js`**: controle operacional registado pelo `index.js` — **reinício dentro do próprio processo** (funciona no Termux, não depende da plataforma reiniciar) e limpeza de sessão.
- **Aliases em todos os 108 comandos** (275 apelidos únicos, verificados por `scripts/adicionar-aliases.js`, que também corrige os conflitos). O `!menu` lista os apelidos de cada comando.
- **Portabilidade (Termux/PC/hospedagem):** porta `PORT` → `SERVER_PORT` → `DASH_PORT` → **8080**; `DASH_HOST` configurável (padrão `0.0.0.0`); `DASHBOARD_URL` opcional (sem env, mostra `http://localhost:<porta>`); `start.sh` atualizado; seção Termux no README.
- **Novas chaves no `!config`/painel:** `botNumber`, `dashboard.port`, `dashboard.enabled`.
- Fonte **Inter** no painel (os gráficos Chart.js já a referenciavam sem ela estar carregada), responsividade mobile melhorada (topbar, paddings, alturas de gráfico, badges compactos) e zona de perigo destacada na página Conectar.

## [0.1.0] - 2026-12-18 (onda 4 — IA multi-provedor, canais corrigidos, painel Bootstrap, !dashboard e !logs)

### Corrigido

- **IA respondia "erro 400" (`!ia`):**
  - Novo `lib/ai.js`: sistema multi-provedor com **fallback automático** — se o provedor configurado falha, o bot tenta o Pollinations (grátis, sem chave).
  - Pollinations corrigido: agora usa `referrer` de domínio válido (sem isso a API responde 402/400) e POST OpenAI-compatível com GET de recurso; mensagens de limite grátis (1 resposta/~45s por rede) agora são claras ao utilizador.
  - O antigo GET com caracteres especiais (causa do erro 400) é apenas último recurso, com encoding correto.
- **Bot não respondia nos Canais:**
  - `index.js` agora aceita `m.type === 'newsletter'` (as postagens de canais chegam com este tipo — antes eram descartadas na primeira linha).
  - Deteção de dono dentro do canal: mensagens `fromMe` (conta do bot) contam como dono; postagens anónimas num canal NÃO registado só permitem o bootstrap `!canais add aqui`.
- **`!id` não mostrava o JID do canal citado:** o campo correto do proto é `contextInfo.forwardedNewsletterMessageInfo.newsletterJid` (antes lia-se `ctx.newsletterJid` que não existe).
- **`!canalid` usava funções que o Baileys 7.2.3 não tem** (`newsletterFetchByInvite`/`newsletterFetchMetadata`): reescrito para `sock.newsletterMetadata('invite', code)`.

### Adicionado

- **IA multi-provedor (grátis + APIs):**
  - Provedores: `pollinations` (grátis, sem chave, padrão), `gemini`, `openai` (GPT), `openrouter` (tem modelos `:free`), `freellmapi`, `zai` (GLM) e `custom` (qualquer endpoint OpenAI-compatível).
  - Configuração guardada em `database/ai.json` — **fora do repositório** (adicionado ao `.gitignore`) — e por env (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL`).
  - Novo `!config ia` (só donos): `!config ia` (estado), `!config ia provedor <nome>`, `!config ia chave <API_KEY>`, `!config ia modelo <modelo>`, `!config ia baseurl <url>`, `!config ia testar`.
- **Comandos de canal melhorados:**
  - `!canais add <link>` — aceita o link do convite (ex: `https://whatsapp.com/channel/0029VaXXX`) e resolve o JID automaticamente.
  - `!canais add` respondendo a uma postagem encaminhada do canal — extrai o JID do contexto (`forwardedNewsletterMessageInfo`).
  - `!canais del <link>` e `del` respondendo a postagem também funcionam.
  - `!canalid` aceita link, código cru, e resposta a postagem citada.
- **Novos comandos para donos:**
  - `!dashboard` (aliases `analiticas`/`analytics`/`estatisticas`/`stats`): resumo completo das métricas no chat (uptime, conexão, mensagens por tipo, últimas 12h, top comandos, erros, memória, donos, canais).
  - `!logs` (aliases `log`/`eventos`/`registo`): últimos eventos no chat — `!logs 50` (quantidade) ou `!logs erro` (só erros/avisos).
- **Painel web reescrito (Bootstrap 5.3 profissional):**
  - Sidebar fixa no desktop + **offcanvas** no mobile, navbar com badge de estado, visual minimalista.
  - Bibliotecas por CDN: Bootstrap 5.3.3, Bootstrap Icons 1.11.3, Chart.js 4.4.7.
  - Página inicial: cards de métricas + 3 gráficos (linha mensagens/hora, donut tipos de conversa, barras top comandos) + tabela de sistema.
  - Página **Comandos**: tabela com busca e filtro por categoria.
  - Página **Canais / Donos / Configurações**: tabelas de gestão com formulários e offcanvas de edição.
  - Nova secção **IA** nas Configurações: escolher provedor, modelo (com sugestões clicáveis), chave (mascarada), baseUrl e botão **Testar IA** ao vivo.
  - Nova página **Logs**: tabela ao vivo com filtro por nível (atualiza a cada 10s).
  - Novos endpoints: `GET/POST /api/ai` e `POST /api/ai/test`.

## [0.1.0] - 2026-12-18 (onda 3 — donos, canais próprios, !config e porta da plataforma)

### Adicionado

- **Multi-dono (owners) com gestão no chat:**
  - `lib/owners.js`: lista de donos = padrão (`OWNER_NUMBERS`, default `258847545020,258874512581`) + extras guardados em `database/owners.json`.
  - Novo comando `!dono` (aliases `donos`/`owner`/`owners`): lista, `!dono add <numero>` e `!dono del <numero>` — alterações só pelos próprios donos; donos padrão não podem ser removidos (o bot nunca fica sem dono).
  - `configuration.js`: `ownerNumber` passou a ser um getter que devolve o dono principal atual; `ownerNumbers` é a lista completa.
  - Os ~25 comandos restritos ao dono passaram a usar `lib/owners.js` — qualquer dono reconhecido em todos eles.
  - Suporte a conversas LID (comunidades): `msg.senderPn`/`participantAlt` resolvidos dinamicamente (`owners.noteSender`).
- **Canais: o bot só lê os canais do dono:**
  - `lib/channels.js` centraliza o registro (`database/canais.json`).
  - O gate de mensagens em `index.js` agora ignora qualquer canal não registado (antes respondia em todos onde era admin).
  - Exceção apenas para o dono usar `!canais`, `!id` e `!ping` dentro de um canal ainda não registado, para o poder registar.
  - `!canais add aqui` / `!canais del aqui`: registar/remover o canal a partir de dentro dele.
  - `commands/canais.js` e `commands/postcanal.js` reescritos para usar os novos módulos.
- **Configurações pelo chat (só donos):**
  - `lib/runtimeconfig.js` + novo comando `!config` (aliases `configuracao`/`configurar`/`configs`): `!config` lista, `!config get/set/reset <chave>`, `!config tipos`.
  - Chaves editáveis: API keys (openWeather, news, TMDB, OMDB, speech), senha/URL do painel, prefixo, nome do bot, fuso, atrasos anti-ban, cooldown, modos (simulateTyping, autoSticker, antilink, requireBotAdminInGroups, onlyAdminMode, allowNewsletters) e sites oficiais.
  - Aplicação imediata (objeto de configuração partilhado) + persistência em `database/config.json`, reaplicada a cada arranque. Segredos mascarados nas listagens.
- **Painel web:**
  - Porta: ordem `PORT` → `SERVER_PORT` → `13221` (porta atribuída no painel da Wispbyte); bind sempre em `0.0.0.0` (corrige "Web server isn't running" da plataforma).
  - Novo endpoint `GET /health` sem autenticação para o health check da plataforma.
  - `/api/config` passa a mostrar donos (mascarados), total de donos e canais registados.

### Corrigido

- Website do subdomínio não respondia: o painel agora garante escuta em `0.0.0.0:13221` (ou `PORT`/`SERVER_PORT` da plataforma) desde o arranque, antes mesmo da conexão do WhatsApp.


## [0.1.0] - 2026-12-18

### Adicionado (onda 2 — funcionalidades, comandos e anti-ban)

- **Proteção contra banimento (anti-ban):**
  - `lib/queue.js`: fila de envio que atravessa **todas** as mensagens do bot — envio sequencial por chat, atraso configurável (`MESSAGE_DELAY`, padrão 2s) + jitter aleatório (até 1,5s) para parecer humano.
  - Simulação de "digitação..." antes das respostas de texto (`SIMULATE_TYPING`).
  - Cooldown por usuário (`COMMAND_COOLDOWN`, padrão 3s) e limite de 15 comandos/minuto por chat (`MAX_CMDS_PER_MIN`) — o dono é sempre isento.
  - `!broadcast` reescrito com `broadcastWithDelay`: ~3,5s entre grupos em vez de 0,5s.
- **Restrição de grupos:** o bot agora responde apenas em grupos onde é **administrador** (ou no privado). Consulta com cache de 10 min por grupo; ignorado silenciosamente em grupos sem admin. Config: `REQUIRE_BOT_ADMIN` (padrão `true`).
- **Números de apoio atualizados** (config `pagamentos` + comando `!apoiar`):
  - e-Mola: **874512581** (Carimo)
  - M-Pesa: **847545020** (CARIMO)
  - m-Kesh: **835020143** (Carimo)
- **Créditos de desenvolvimento CarsaiDev** em todos os menus, boas-vindas, erros e rodapés de comandos.
- **Menu estilizado e reorganizado** (`!menu`): cabeçalho em caixas, categorias com títulos/contadores, dicas rápidas, números de apoio e créditos. Suporta sub-menus: `!menu download`, `!menu adm`, `!menu voz`, etc.
- **Novos comandos de voz:**
  - `!tts <texto>` — texto em nota de voz (Google TTS público, 13 idiomas)
  - `!transcrever` — nota de voz em texto (STT, respondendo ao áudio)
- **Novos comandos de conversão:**
  - `!topdf` — imagem em documento PDF (geração de PDF real, sem FFmpeg)
  - `!base64` — codifica/decodifica Base64
- **Novos comandos de figurinhas:**
  - `!semoji <emoji(s)>` — emoji em figurinha (CDN Twemoji)
  - `!roubar` — reenvia figurinha com seu pacote/autor (`!take`, `!wm`)
- **Novos comandos de download:**
  - `!instagram` — fotos/vídeos/carrosséis do Instagram (GraphQL pública) — corrige crash do `!download` com links de Instagram
  - `!pinterest` — download por link ou busca
- **Novos comandos de APIs públicas:**
  - `!clima <cidade>` — OpenWeatherMap (conserta comando anunciado mas inexistente)
  - `!noticias [cat]` — NewsAPI (idem)
  - `!cripto <moeda>` — preços em USD/BRL/MZN (CoinGecko)
  - `!cambio <valor> <de> <para>` — câmbio diário (open.er-api.com)
  - `!ip <ip/domínio>` — geolocalização de IP (ip-api.com)
  - `!encurtar <link>` — encurtador (TinyURL)
  - `!horoscopo <signo>` — horóscopo diário traduzido para PT
- **Novos comandos de gestão de comandos (devs):**
  - `!deletarcmd <nome>` — elimina comando com backup automático (protege comandos essenciais)
  - `!exemplo [basico|avancado]` — envia **modelo de comando .js para download** (documentação para devs)
  - `!extraircmd <nome> [text|arquivo]` — reescrito; corrige crash `Buffer.fromJid` → `Buffer.from` e proteção contra path traversal
  - `!novocmd`/`!atualizarcmd`/`!backupcmd`/`!contarcmd` mantidos e categorizados em `dev`
- **Novos utilidades:** `!senha [tamanho]` — gerador de senhas com `crypto` seguro.

### Corrigido

- **Crash na inicialização `ERR_MODULE_NOT_FOUND ... @cacheable/memory/dist/index.mjs`**: versões do ecossistema `@cacheable`/`cacheable` (dependências do Baileys) agora são fixadas via `overrides` no `package.json`, impedindo cópias aninhadas dessincronizadas na `node_modules` (causa típica de `npm audit fix --force` em hospedagens Pterodactyl/wispbyte).
- **Reconexão quebrada**: em quedas de conexão, o socket era recriado sem os handlers de comandos e o bot deixava de responder silenciosamente. A reconexão agora é centralizada no `index.js`: todo socket novo recebe todos os comandos reanexados.
- **Falha de rede na inicialização**: `fetchLatestBaileysVersion` falhando (sem internet) derrubava o bot. Agora há fallback para a versão embutida do Baileys.
- **Corrupção do banco de grupos**: `database/groups.json` agora é gravado de forma atômica (arquivo temporário + rename).
- **Mensagens de status/broadcast/protocolo** não são mais processadas; `!` sem comando é ignorado com segurança.
- **Avisos `install scripts blocked`**: `allowScripts` declarado no `package.json` para `@whiskeysockets/baileys` e `protobufjs`.

### Alterado

- **Versão do projeto: 2.0.1 → 0.1.0** (nova base de código).
- **Dependências removidas (não utilizadas pelo código)**: `axios-cookiejar-support`, `tough-cookie`, `node-cron`, `fluent-ffmpeg`, `node-fetch`, `qrcode-terminal`, `form-data`, `crypto` (built-in do Node) e `@vitalets/google-translate-api`. Remove as cadeias de vulnerabilidades de `@fastify/busboy` (high), `uuid` (moderate) e outras reportadas pelo `npm audit` sem precisar de `--force`.
- **Dependências atualizadas**: `cheerio` `1.0.0-rc.12` → `^1.2.0` (corrige vulnerabilidade `css-what`), `axios` → `^1.22.0`, `@whiskeysockets/baileys` → `^7.2.3`, `minimatch` fixado em `3.1.5` (corrige ReDoS do `yt-search`/`redstar`).
- **`nodemon` removido**: `npm run dev` agora usa `node --watch` nativo.
- **`configuration.js`** suporta variáveis de ambiente (sobrescrevem os valores padrão sem editar o arquivo) e expõe `versao`, `timezone` e novas opções de comportamento.
- **Banner e logs** mostram a versão real do `package.json` e usam o fuso configurado.

### Adicionado

- **`npm run setup`** (`scripts/setup.js`): reinstalação limpa automática (apaga `node_modules` + lockfile, reinstala e valida).
- **`npm run verificar`** (`scripts/verificar-deps.js`): diagnóstico de dependências, incluindo verificação de integridade do `@cacheable/memory` (dist/index.mjs e index.cjs).
- **`!reload` embutido** no núcleo, restrito ao dono configurado em `ownerNumber`.
- **Encerramento gracioso** em SIGINT/SIGTERM (fecha o socket, não reconecta).
- **`.gitignore`** (antes o repositório não ignorava `node_modules` nem a sessão do WhatsApp).
- **`eslint.config.js`** mínimo para o script `npm run lint`.
- **Backoff exponencial** na reconexão (5s → 10s → ... máx. 5min) e proteção contra reconexão duplicada.
- **`start.sh`** e **`install.sh`** reescritos: checam Node, rodam o diagnóstico e sempre instalam a partir do `package.json`.


## [2.0.1] - 2026-01-19

### 🎉 **NOVOS COMANDOS DE DOWNLOAD**

#### 📥 **Sistema de Download Completo**
- **`!yt` / `!youtube`** - Baixa vídeos e músicas do YouTube
  - Suporte a pesquisa por nome
  - Download de áudio (MP3) ou vídeo (MP4)
  - Detecção automática de qualidade
  - Limite de 30 minutos por vídeo

- **`!tiktok` / `!tt`** - Download de vídeos do TikTok
  - Suporte a links diretos
  - Mantém informações do vídeo (curtidas, comentários)
  - Baixa em qualidade HD

- **`!instagram` / `!ig`** - Download de mídias do Instagram
  - Fotos e vídeos
  - Reels e posts do feed
  - Suporte a carrossel (múltiplas mídias)

- **`!facebook` / `!fb`** - Download de vídeos do Facebook
  - Vídeos públicos apenas
  - Métodos alternativos para contornar restrições

- **`!gdrive`** - Download do Google Drive
  - Arquivos públicos
  - Detecta tipo de arquivo automaticamente
  - Limite de 100MB

- **`!mediafire`** - Download do MediaFire
  - Extração automática de links
  - Informações do arquivo
  - Suporte a vários tipos de arquivo

- **`!mega`** - Download do MEGA.nz
  - Links públicos sem senha
  - Progresso de download
  - Timeout configurável

- **`!download`** - **Download Universal**
  - Detecta automaticamente a plataforma
  - Roteia para o comando correto
  - Suporte a links diretos de mídia

### 🎬 **Sistema de Pesquisa de Mídia (TMDB)**

#### 📺 **Pesquisa Multiplataforma**
- **`!filme`** - Informações completas de filmes
  - Sinopse em português
  - Avaliação, elenco, diretor
  - Posters em alta qualidade
  - Informações de bilheteria

- **`!serie`** - Detalhes de séries de TV
  - Temporadas e episódios
  - Status (em andamento/concluída)
  - Próximos episódios
  - Canais de transmissão

- **`!anime`** - Informações de animes
  - Detecta tipo (série ou filme)
  - Gêneros específicos de anime
  - Informações do estúdio
  - Dicas para sites especializados

- **`!ator`** - Perfil de atores/atrizes
  - Biografia em português
  - Filmografia completa
  - Prêmios e reconhecimentos
  - Trabalhos mais populares
  
  ### ⚙️ MELHORIAS E OUTROS COMANDOS
  - **Comandos para conversão stickers, imagens, vídeos e áudios**
  - **Melhorias no comando de tradução automática (implementadas alternativas)**
  - **Mais**

### 🔧 **Melhorias Técnicas**

#### 🏗️ **Arquitetura**
- Sistema modular por arquivos independentes
- Cada comando em seu próprio arquivo `.js`
- Configuração centralizada em `configuration.js`
- Reutilização de funções auxiliares

#### ⚡ **Performance**
- Timeouts configuráveis por plataforma
- Limites de tamanho de arquivo
- Validação de links antes do download
- Cache de informações quando possível

#### 🛡️ **Segurança**
- Verificação de tamanho de arquivos
- Sanitização de nomes de arquivos
- Validação de URLs
- Limites de requisições

#### 🌐 **Compatibilidade**
- Suporte a múltiplas APIs
- Fallbacks automáticos quando APIs falham
- User-Agents configuráveis
- Headers personalizados por plataforma

### 📊 **Estatísticas da Versão**
- ✅ **8 novos comandos** de download
- ✅ **4 novos comandos** de pesquisa
- ✅ **12 comandos totais** na categoria mídia
- ✅ **7 plataformas** suportadas para download
- ✅ **Dependências** otimizadas
- ✅ **100MB limite** por arquivo (limite WhatsApp)

### 🔄 **Mudanças de Comportamento**

#### Para Usuários:
- Comandos mais específicos (`!yt` em vez de `!download youtube`)
- Mensagens de erro mais descritivas
- Progresso de download para arquivos grandes
- Dicas de uso quando o download falha

#### Para Desenvolvedores:
- Estrutura de arquivos mais organizada
- Código mais modular e reutilizável
- Melhor tratamento de erros
- Logs mais detalhados

### 🐛 **Correções de Bugs**
- Corrigido timeout em downloads longos
- Resolvido problema com caracteres especiais em nomes
- Corrigida detecção de tipo de mídia
- Melhor tratamento de links quebrados

### 📋 **Requisitos do Sistema**
- Node.js 16 ou superior
- 512MB RAM mínimo
- Conexão estável com internet
- API Key do TMDB (gratuita)

### ⚠️ **Limitações Conhecidas**
- Instagram pode bloquear downloads frequentes
- Facebook tem proteções contra download
- MEGA requer biblioteca adicional para alguns links
- YouTube limita vídeos a 30 minutos
- WhatsApp limita arquivos a 100MB

### 🔮 **Próximas Atualizações Planejadas**
- [ ] Suporte a Twitter/X
- [ ] Download de playlists do YouTube
- [ ] Compressão de vídeos
- [ ] Sistema de fila de downloads
- [ ] Interface web para gerenciamento

---

## [2.0.0] - 2026-01-18

### ✨ **Funcionalidades Principais**
- ✅ **100+ comandos** organizados em 8 categorias
- ✅ **Sistema de diversão** com piadas, quizzes e jogos diários
- ✅ **Download avançado** de mídia (YouTube, áudio, vídeo)
- ✅ **Tradução automática** entre 100+ idiomas
- ✅ **Pesquisas online** (Wikipedia, Google, notícias em tempo real)
- ✅ **API Keys configuráveis** para funcionalidades premium
- ✅ **Sistema anti-link** inteligente com detecção automática
- ✅ **QR Code generator** integrado
- ✅ **Figurinhas personalizadas** com watermark
- ✅ **Sistema de categorias** automático no menu

### 📁 **Categorias Disponíveis**
1. **Administração** - Comandos para admins do grupo
2. **Diversão** - Jogos, piadas, memes
3. **Utilidades** - Ferramentas úteis do dia a dia
4. **Multimídia** - Edição de imagens e áudio
5. **Download** - Baixar mídias da internet
6. **Pesquisa** - Buscar informações online
7. **Educação** - Aprendizado e conhecimento
8. **Figurinhas** - Criar e editar figurinhas

### ⚙️ **Configuração**
- Sistema de configuração modular
- API Keys em arquivo separado
- Variáveis de ambiente suportadas
- Backup automático de configurações

### 🛡️ **Segurança**
- Sistema anti-flood
- Verificação de links maliciosos
- Controle de permissões por grupo
- Logs de atividades

---

**Nota:** Esta versão representa uma reconstrução completa do bot com foco em estabilidade e funcionalidades avançadas de mídia.

*Para ver versões anteriores, consulte o histórico do Git.*