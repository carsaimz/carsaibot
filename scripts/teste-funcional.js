// Teste funcional: executa comandos com sock simulado
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

// Mock do sock que captura mensagens enviadas
const enviadas = [];
const sock = {
    sendMessage: async (jid, content) => {
        enviadas.push({ jid, content });
        return { key: { id: 'fake' } };
    },
    sendPresenceUpdate: async () => {},
    groupMetadata: async () => null,
    user: { id: '258000000000:1@test' }
};

const msg = {
    key: { remoteJid: '258910000000@s.whatsapp.net', fromMe: false, participant: '258910000000@s.whatsapp.net' },
    pushName: 'Testador',
    message: { conversation: '' }
};

async function main() {
    const menu = require(path.join(ROOT, 'commands', 'menu.js'));
    const apoiar = require(path.join(ROOT, 'commands', 'apoiar.js'));
    const creditos = require(path.join(ROOT, 'commands', 'creditos.js'));
    const senha = require(path.join(ROOT, 'commands', 'senha.js'));
    const base64 = require(path.join(ROOT, 'commands', 'base64.js'));
    const exemplo = require(path.join(ROOT, 'commands', 'exemplo.js'));
    const tts = require(path.join(ROOT, 'commands', 'tts.js'));
    const deletarcmd = require(path.join(ROOT, 'commands', 'deletarcmd.js'));

    console.log('=== 1. MENU (só estrutura, sem enviar imagem) ===');
    try {
        await menu.executar(sock, msg, []);
    } catch (e) { console.log('erro (esperado se logo.png msg):', e.message.split('\n')[0]); }

    console.log('=== 2. APOIAR ===');
    await apoiar.executar(sock, msg, []);
    const ap = enviadas.find(e => e.content.text?.includes('e-Mola'));
    console.log(ap ? 'OK - contém e-Mola' : 'FALHOU');
    console.log(ap?.content.text?.substring(0, 200));

    console.log('\n=== 3. VERIFICAR NÚMEROS DE PAGAMENTO ===');
    const todos = JSON.stringify(enviadas);
    console.log('874512581 presente:', todos.includes('874512581'));
    console.log('847545020 presente:', todos.includes('847545020'));
    console.log('835020143 presente:', todos.includes('835020143'));
    console.log('Números antigos (842846463):', todos.includes('842846463'));
    console.log('CarsaiDev presente:', todos.includes('CarsaiDev'));

    console.log('\n=== 4. CRÉDITOS ===');
    await creditos.executar(sock, msg, []);
    console.log(enviadas[enviadas.length - 1].content.text?.substring(0, 150));

    console.log('\n=== 5. SENHA ===');
    await senha.executar(sock, msg, ['16']);
    console.log(enviadas[enviadas.length - 1].content.text?.substring(0, 160));

    console.log('\n=== 6. BASE64 ===');
    await base64.executar(sock, msg, ['Ola CarsaiBot']);
    console.log(enviadas[enviadas.length - 1].content.text?.substring(0, 120));

    console.log('\n=== 7. EXEMPLO (doc p/ dev) ===');
    await exemplo.executar(sock, msg, []);
    const doc = enviadas[enviadas.length - 1].content;
    console.log('documento:', !!doc.document, '| nome:', doc.fileName, '| mimetype:', doc.mimetype);

    console.log('\n=== 8. DELETARCMD (protegido) ===');
    await deletarcmd.executar(sock, msg, ['menu']);
    console.log(enviadas[enviadas.length - 1].content.text?.substring(0, 100));

    console.log('\n=== TOTAL DE MENSAGENS ENVIADAS NO TESTE:', enviadas.length, '===');
}

main().catch(e => { console.error('ERRO FATAL:', e); process.exit(1); });
