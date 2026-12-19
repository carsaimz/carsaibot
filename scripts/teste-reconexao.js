/**
 * scripts/teste-reconexao.js — Teste comportamental da lógica de conexão
 * do CarsaiBot, SEM abrir sockets reais do WhatsApp.
 *
 * Substitui o Baileys por um socket falso (emissor de connection.update) e
 * exercita o index.js REAL para provar que:
 *   1. Quedas de rede (connectionLost/timeout/streamErrored) NUNCA limpam a sessão;
 *   2. forbidden (403), badSession (500), multideviceMismatch (411) NÃO limpam;
 *   3. connectionReplaced (440) NÃO limpa (retry em 45s);
 *   4. restartRequired (515) reconecta rápido (1s);
 *   5. loggedOut (401) = desvinculado -> sessão vai para a LIXEIRA (recuperável)
 *      e a conta volta ao pareamento;
 *   6. sockets substituídos não geram eventos fantasma (geração).
 *
 * Uso: node scripts/teste-reconexao.js
 */
process.env.DASHBOARD = 'false';      // painel fora do teste
process.env.DASH_PORT = '0';

const path = require('path');
const fs = require('fs');
const Module = require('module');

// ===================== FAKES =====================
const { DisconnectReason } = require('@whiskeysockets/baileys');

class FakeBoom extends Error {
    constructor(mensagem, code) {
        super(mensagem);
        this.output = { statusCode: code };
    }
}

let socketsCriados = [];
let numeroSocket = 0;

function criarSocketFalso() {
    numeroSocket += 1;
    const listeners = new Map();
    const sock = {
        __numero: numeroSocket,
        authState: { creds: { registered: true } }, // sessão registada: sem pareamento
        user: null,
        ev: {
            on(ev, fn) {
                if (!listeners.has(ev)) listeners.set(ev, []);
                listeners.get(ev).push(fn);
            },
            emit(ev, payload) {
                (listeners.get(ev) || []).forEach(fn => { try { fn(payload); } catch (e) { /* */ } });
            },
        },
        end(err) {
            // Replica o Baileys: end() dispara 'close' com o erro dado
            const code = err instanceof FakeBoom ? err.output.statusCode : 428;
            setTimeout(() => sock.ev.emit('connection.update', {
                connection: 'close',
                lastDisconnect: { error: new FakeBoom(err?.message || 'fechado', code) },
            }), 0);
        },
        sendMessage: async () => ({}),
        groupMetadata: async () => ({ participants: [] }),
        requestPairingCode: async () => 'ABCD-1234',
    };
    socketsCriados.push(sock);
    return sock;
}

// Intercepta os módulos pesados antes de o index.js os carregar
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
    if (request === '@whiskeysockets/baileys') {
        return {
            default: () => criarSocketFalso(),
            useMultiFileAuthState: async () => ({
                state: { creds: { registered: true } },
                saveCreds: () => {},
            }),
            fetchLatestBaileysVersion: async () => ({ version: [2, 3000, 0], isLatest: true }),
            makeCacheableSignalKeyStore: (keys) => keys,
            DisconnectReason,
        };
    }
    if (request === '@hapi/boom') return { Boom: FakeBoom };
    return origLoad.apply(this, arguments);
};

// ===================== PREPARAÇÃO DA SESSÃO =====================
const sessaoMain = path.join(__dirname, '..', 'lib', 'sessions', 'main');
const lixeira = path.join(__dirname, '..', 'lib', 'sessions', '.lixeira');
fs.rmSync(sessaoMain, { recursive: true, force: true });
fs.rmSync(lixeira, { recursive: true, force: true });
fs.mkdirSync(sessaoMain, { recursive: true });
fs.writeFileSync(path.join(sessaoMain, 'creds.json'), JSON.stringify({ teste: true }));
fs.writeFileSync(path.join(sessaoMain, 'session-abc.json'), '{}');

const resultados = [];
function verificar(nome, cond, extra = '') {
    resultados.push({ nome, ok: !!cond, extra });
    console.log(`${cond ? 'PASS' : 'FAIL'} — ${nome}${extra ? ` (${extra})` : ''}`);
}
const dormir = (ms) => new Promise(r => setTimeout(r, ms));

// ===================== CARREGA O BOT REAL =====================
console.log('\n=== Carregando index.js com sockets falsos ===');
require('../index.js');

(async () => {
    await dormir(2500); // espera o arranque (banner, comandos, conta main)

    const sock1 = socketsCriados[0];
    verificar('conta main criou 1 socket', socketsCriados.length === 1, `sock #${sock1?.__numero}`);

    // ===== CENÁRIO 1: queda de rede repetida — sessão TEM de sobreviver =====
    console.log('\n=== C1: quedas de rede (428) — sessão preservada ===');
    for (let i = 0; i < 3; i++) {
        sock1.ev.emit('connection.update', {
            connection: 'close',
            lastDisconnect: { error: new FakeBoom('connection lost', DisconnectReason.connectionLost) },
        });
        await dormir(300);
    }
    verificar('sessão intacta após 3 quedas de rede', fs.existsSync(path.join(sessaoMain, 'creds.json')));
    verificar('sem lixeira criada', !fs.existsSync(lixeira));

    // ===== CENÁRIO 2: forbidden/badSession/multideviceMismatch — NÃO limpam =====
    console.log('\n=== C2: códigos "feios" (403/500/411) — sessão preservada ===');
    for (const code of [DisconnectReason.forbidden, DisconnectReason.badSession, DisconnectReason.multideviceMismatch]) {
        sock1.ev.emit('connection.update', {
            connection: 'close',
            lastDisconnect: { error: new FakeBoom('erro', code) },
        });
        await dormir(200);
    }
    verificar('sessão intacta após 403/500/411', fs.existsSync(path.join(sessaoMain, 'creds.json')));

    // ===== CENÁRIO 3: connectionReplaced — NÃO limpa, agenda retry =====
    console.log('\n=== C3: connectionReplaced (440) — sessão preservada ===');
    sock1.ev.emit('connection.update', {
        connection: 'close',
        lastDisconnect: { error: new FakeBoom('replaced', DisconnectReason.connectionReplaced) },
    });
    await dormir(300);
    verificar('sessão intacta após 440', fs.existsSync(path.join(sessaoMain, 'creds.json')));

    // ===== CENÁRIO 4: socket velho não gera eventos fantasma =====
    // Força uma reconexão rápida (restartRequired) e depois emite close do
    // sock VELHO: não pode criar socket novo por causa do evento velho.
    console.log('\n=== C4: geração — evento do socket velho é ignorado ===');
    sock1.ev.emit('connection.update', {
        connection: 'close',
        lastDisconnect: { error: new FakeBoom('restart', DisconnectReason.restartRequired) },
    });
    await dormir(1800); // espera o reconnect de 1s
    const socketsAposRestart = socketsCriados.length;
    verificar('restartRequired criou socket novo', socketsAposRestart >= 2, `${socketsAposRestart} sockets`);
    const sockVelho = socketsCriados[0];
    const totalAntes = socketsCriados.length;
    sockVelho.ev.emit('connection.update', { connection: 'close', lastDisconnect: { error: new FakeBoom('velho', DisconnectReason.connectionLost) } });
    await dormir(1200);
    verificar('evento do socket VELHO não criou socket novo', socketsCriados.length === totalAntes,
        `${socketsCriados.length} == ${totalAntes}`);

    // ===== CENÁRIO 5: loggedOut (401) — ÚNICA queda que limpa (para lixeira) =====
    console.log('\n=== C5: loggedOut (401) — sessão desvinculada -> lixeira ===');
    const sockAtual = socketsCriados[socketsCriados.length - 1];
    sockAtual.ev.emit('connection.update', {
        connection: 'close',
        lastDisconnect: { error: new FakeBoom('logged out', DisconnectReason.loggedOut) },
    });
    await dormir(3000); // espera a limpeza (2s) + socket novo
    const credesSumiu = !fs.existsSync(path.join(sessaoMain, 'creds.json'));
    verificar('sessão removida de lib/sessions/main', credesSumiu);
    const backupOk = fs.existsSync(lixeira) && fs.readdirSync(lixeira).some(n => n.startsWith('main-'));
    verificar('cópia da sessão guardada na lixeira', backupOk, backupOk ? fs.readdirSync(lixeira).filter(n => n.startsWith('main-')).join(', ') : '');
    verificar('socket novo criado para o pareamento', socketsCriados.length > totalAntes, `${socketsCriados.length} sockets`);

    // ===== CENÁRIO 6: nova ligação abre — status conectado =====
    console.log('\n=== C6: socket novo abre — estado "conectado" ===');
    const sockNovo = socketsCriados[socketsCriados.length - 1];
    sockNovo.ev.emit('connection.update', { connection: 'open' });
    await dormir(400);
    const botstate = require('../lib/botstate');
    verificar('estado da conta principal = conectado', botstate.getBotState().status === 'conectado',
        botstate.getBotState().status);

    // ===================== RESULTADO =====================
    console.log('\n════════ RESUMO ════════');
    const falhas = resultados.filter(r => !r.ok);
    console.log(`${resultados.length - falhas.length}/${resultados.length} verificações OK`);
    if (falhas.length) {
        falhas.forEach(f => console.log(`  FALHOU: ${f.nome}`));
        process.exitCode = 1;
    } else {
        console.log('Toda a lógica de sessão/reconexão está de acordo com o pedido do dono.');
    }
    process.exit(process.exitCode || 0);
})().catch((e) => {
    console.error('ERRO NO TESTE:', e);
    process.exit(1);
});
