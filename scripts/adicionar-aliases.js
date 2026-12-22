/**
 * scripts/adicionar-aliases.js - Utilitário de desenvolvimento (CarsaiDev)
 *
 * 1) Corrige conflitos de alias existentes (painel/dashboard, moeda, horoscopo).
 * 2) Adiciona `aliases:` aos comandos que ainda não têm.
 * 3) Verifica (require de todos os comandos) que não há colisões entre
 *    nomes e aliases — cada apelido aponta para UM comando.
 *
 * Uso: node scripts/adicionar-aliases.js
 * Idempotente: comandos que já têm aliases não são alterados (exceto os 3 fixes).
 */
const fs = require('fs');
const path = require('path');

const CMD_DIR = path.join(__dirname, '..', 'commands');

// ===================== 1) FIXES DE CONFLITO =====================
// painel.js tinha alias "dashboard" que sobrescrevia o comando dashboard.js;
// caraoucoroa.js e cripto.js partilhavam "moeda"; horoscopo tinha self-alias.
const FIXES = {
    'painel.js':       { from: /aliases:\s*\[[^\]]*"dashboard"[^\]]*\]/, to: 'aliases: ["webpainel", "painelweb", "sitepainel"]' },
    'caraoucoroa.js':  { from: /aliases:\s*\[[^\]]*"moeda"[^\]]*\]/,     to: 'aliases: ["coinflip", "flipcoin", "caraocoroa"]' },
    'horoscopo.js':    { from: /aliases:\s*\[[^\]]*"horoscopo"[^\]]*\]/, to: 'aliases: ["signo", "astros", "zodiaco"]' },
    // "tempo" pertence ao comando clima (horario sobrescrevia o alias)
    'horario.js':      { from: /aliases:\s*\[[^\]]*"tempo"[^\]]*\]/,     to: 'aliases: ["hora", "data", "horadeagora"]' },
    // "teste" é o nome do comando teste.js (o alias do ping sobrescrevia-o)
    'ping.js':         { from: /aliases:\s*\[[^\]]*"teste"[^\]]*\]/,     to: 'aliases: ["latencia", "latency", "pong"]' },
};

// ===================== 2) NOVOS ALIASES =====================
// ficheiro -> aliases (só aplicado se o ficheiro ainda NÃO tiver aliases:)
const NOVOS = {
    'abracar.js':       ['abraco', 'hug', 'abracos'],
    'abrir.js':         ['abrirgrupo', 'open', 'unlock'],
    'adicionar.js':     ['add', 'addmembro', 'addparticipante'],
    'ajuda.js':         ['suporte', 'docs', 'faqmenu'],
    'anime.js':         ['aninfo', 'animeinfo'], // "animes" virou comando próprio em v0.3.0
    'antilink.js':      ['nolink', 'antilinks', 'protegerlinks'],
    'apostar.js':       ['bet', 'aposta', 'roleta'],
    'ator.js':          ['actor', 'atores'],
    'atualizarcmd.js':  ['updatecmd', 'editarcmd', 'atualizarcomando'],
    'audio.js':         ['converteraudio', 'audioformatos'],
    'backupcmd.js':     ['backup', 'backups', 'salvarcmds'],
    'ban.js':           ['banir', 'expulsar', 'kick'],
    'beijar.js':        ['beijo', 'kiss'],
    'bloquear.js':      ['block', 'bloquearuser'],
    'calc.js':          ['calculadora', 'calcular'],
    'contarcmd.js':     ['contarcomandos', 'cmdcount', 'totalcmds'],
    'converter.js':     ['convertermidia', 'convertmedia'],
    'dado.js':          ['dado6', 'rolardado', 'dice'],
    'desbloquear.js':   ['unblock', 'desbloquearuser'],
    'descricao.js':     ['descgrupo', 'setdesc', 'alterardescricao'],
    'download.js':      ['dl', 'baixar', 'descargar'],
    'estado.js':        ['relacionamento', 'meuestado'],
    'eval.js':          ['js', 'avaliar'],
    'exec.js':          ['shell', 'terminal', 'bash'],
    'facebook.js':      ['face', 'facebookdl'],
    'faq.js':           ['perguntasfrequentes', 'faqadd'],
    'fb.js':            ['facebookvideo'],
    'fechar.js':        ['fechargrupo', 'close', 'closegroup'],
    'figurinha.js':     ['fig', 'figurinhas'],
    'filme.js':         ['movie', 'filmes', 'cinema'],
    'foto.js':          ['fotogrupo', 'setfoto', 'groupphoto'],
    'gdrive.js':        ['drive', 'googledrive', 'gdrivedl'],
    'google.js':        ['pesquisa', 'buscar', 'search'],
    'listaradmins.js':  ['admins', 'listadmins'],
    'marcartodos.js':   ['todos', 'tagall', 'mentionall'],
    'marcartodos2.js':  ['todos2', 'tagall2'],
    'mediafire.js':     ['mf', 'mfdl', 'dlmediafire'],
    'mega.js':          ['megadl', 'meganz'],
    'minerar.js':       ['minar', 'mining', 'mineracao'],
    'mp3.js':           ['ytmp3', 'ytaudio'],
    'musica.js':        ['music', 'song'],
    'novocmd.js':       ['newcmd', 'criarcmd', 'addcmd'],
    'pergunta.js':      ['ask', 'bola8'],
    'piada.js':         ['joke', 'piadas', 'humor'],
    'promover.js':      ['promote', 'adm', 'promoveradmin'],
    'qrcode.js':        ['qr', 'gerarqr', 'qrgen'],
    'rebaixar.js':      ['demote', 'rebaixaradmin'],
    'sairgrupo.js':     ['sair', 'leave', 'sairdogrupo'],
    'saldo.js':         ['bank', 'banco', 'dinheiro', 'money'],
    'serie.js':         ['series', 'tv', 'tvshow'],
    'sticker.js':       ['s', 'stickers', 'stiker'],
    'teste.js':         ['test', 'testcmd'],
    'tiktok.js':        ['tt', 'tiktokdl', 'toktik'],
    'toimg.js':         ['toimage', 'paraimg'],
    'toimg2.js':        ['toimage2', 'paraimg2'],
    'tomp3.js':         ['paraaudio'],
    'traducao.js':      ['translation', 'traduzirtexto'],
    'tradutor.js':      ['translate', 'translator'],
    'traduzir.js':      ['tr', 'tl', 'traduziragora'],
    'video.js':         ['ytvideo', 'baixarvideo', 'videoyt'],
    'youtube.js':       ['yt', 'youtubedl', 'ytdownload'],
    'ytmp4.js':         ['mp4', 'videoyt4'],
    'status.js':        ['statusbot', 'botstatus', 'infobot'],
};

let fixes = 0, adicionados = 0, mantidos = 0, reparados = 0;

// --- 0) REPARO: restaurar "nome:" perdido por execuções anteriores ---
// Padrão quebrado: linha só com "nome" entre aspas seguida da linha aliases.
const RE_QUEBRADO = /^([ \t]*)("[^"']+",)[ \t]*\n([ \t]*aliases:\s*\[)/gm;
for (const file of fs.readdirSync(CMD_DIR).filter(f => f.endsWith('.js') && !f.startsWith('_'))) {
    const full = path.join(CMD_DIR, file);
    let src = fs.readFileSync(full, 'utf-8');
    if (RE_QUEBRADO.test(src)) {
        src = src.replace(RE_QUEBRADO, (_m, ind, nomePart, aliasPart) => `${ind}nome: ${nomePart}\n${aliasPart}`);
        fs.writeFileSync(full, src);
        reparados += 1;
        console.log(`REPARO ${file}`);
    }
}

// --- Aplicar fixes ---
for (const [file, { from, to }] of Object.entries(FIXES)) {
    const full = path.join(CMD_DIR, file);
    if (!fs.existsSync(full)) continue;
    let src = fs.readFileSync(full, 'utf-8');
    if (from.test(src)) {
        src = src.replace(from, to);
        fs.writeFileSync(full, src);
        fixes += 1;
        console.log(`FIX  ${file} -> ${to}`);
    }
}

// --- Adicionar novos aliases ---
for (const [file, aliases] of Object.entries(NOVOS)) {
    const full = path.join(CMD_DIR, file);
    if (!fs.existsSync(full)) { console.log(`AVISO ${file} não existe`); continue; }
    let src = fs.readFileSync(full, 'utf-8');
    if (/\balias(es)?\s*:/.test(src)) { mantidos += 1; continue; }

    const re = /^(\s*)nome\s*:\s*("[^"]+"|'[^']+')\s*(,)?\s*$/m;
    const m = src.match(re);
    if (!m) { console.log(`AVISO ${file}: linha "nome:" não encontrada`); continue; }
    const indent = m[1];
    const linhaNome = `nome: ${m[2]},`;
    const linhaAliases = `${indent}aliases: [${aliases.map(a => `"${a}"`).join(', ')}],`;
    const substituicao = `${indent}${linhaNome}\n${linhaAliases}`;
    src = src.replace(re, substituicao);
    fs.writeFileSync(full, src);
    adicionados += 1;
}

console.log(`\nReparos: ${reparados} | Fixes: ${fixes} | Comandos com aliases adicionados: ${adicionados} | Já tinham (mantidos): ${mantidos}`);

// ===================== 3) VERIFICAÇÃO =====================
const mapa = new Map(); // apelido/nome -> comando
const colisoes = [];
let totalComandos = 0, totalAliases = 0;

for (const file of fs.readdirSync(CMD_DIR).filter(f => f.endsWith('.js') && !f.startsWith('_'))) {
    let cmd;
    try { cmd = require(path.join(CMD_DIR, file)); } catch (e) { console.log(`ERRO carregar ${file}: ${e.message}`); continue; }
    if (!cmd?.nome) continue;
    totalComandos += 1;
    const chaves = [cmd.nome, ...(Array.isArray(cmd.aliases) ? cmd.aliases : [])];
    for (const chave of chaves) {
        const k = String(chave).toLowerCase();
        totalAliases += cmd.nome !== k ? 1 : 0;
        if (mapa.has(k) && mapa.get(k) !== cmd.nome) {
            colisoes.push(`"${k}" -> ${mapa.get(k)} E ${cmd.nome} (${file})`);
        } else {
            mapa.set(k, cmd.nome);
        }
    }
}

console.log(`\nTotal: ${totalComandos} comandos, ${totalAliases} aliases`);
if (colisoes.length) {
    console.log('\nCOLISÕES DETETADAS:');
    colisoes.forEach(c => console.log('  - ' + c));
    process.exit(1);
}
console.log('Sem colisões — todos os apelidos são únicos. ✔');

/* CarsaiBot - CarsaiDev */
