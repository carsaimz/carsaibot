/**
 * scripts/test-comandos.js — Testa os comandos !filme !serie !assistir com um mock do Baileys
 */
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const { execSync } = require('child_process');

function mockSock(label) {
    return {
        sendMessage: async (jid, content, opts) => {
            if (content.text) {
                console.log(`\n───── [${label}] TEXTO ─────`);
                console.log(content.text.slice(0, 1800));
                if (content.text.length > 1800) console.log('...(+truncado)');
            } else if (content.interactive) {
                console.log(`\n───── [${label}] INTERATIVO ─────`);
                console.log('body:', String(content.interactive.body).slice(0, 1200));
                const b = content.interactive.nativeFlow?.buttons || [];
                for (const x of b) {
                    if (x.type === 'quick_reply') console.log('  botão:', x.text, '->', x.id);
                    if (x.type === 'single_select') console.log('  lista:', x.title, 'rows:', x.sections[0].rows.length);
                }
            } else if (content.image) {
                console.log(`\n───── [${label}] IMAGEM + CAPTION ─────`);
                console.log('image url:', content.image.url);
                console.log(String(content.caption || '').slice(0, 1800));
            } else {
                console.log(`\n───── [${label}] OUTRO ─────`, JSON.stringify(content).slice(0, 300));
            }
            return { key: { id: 'fake' } };
        },
        sendPresenceUpdate: async () => {},
    };
}

const msg = { key: { remoteJid: '123@s.whatsapp.net', fromMe: false, id: 'ABC' }, message: { conversation: 'x' } };

async function run(nome, args, label) {
    console.log(`\n\n██████████ ${label}: !${nome} ${args.join(' ')} ██████████`);
    const cmd = require(`../commands/${nome}.js`);
    await cmd.executar(mockSock(label), msg, args, {});
}

(async () => {
    const qual = process.argv[2] || 'tudo';
    if (qual === 'filme' || qual === 'tudo') await run('filme', ['oppenheimer'], 'FILME');
    if (qual === 'serie' || qual === 'tudo') await run('serie', ['the boys'], 'SERIE');
    if (qual === 'temps' || qual === 'tudo') await run('serie', ['the-boys', 'temp', '5'], 'SERIE TEMP 5');
    if (qual === 'assistir' || qual === 'tudo') await run('assistir', ['cidade de deus'], 'ASSISTIR');
    if (qual === 'slug' || qual === 'tudo') await run('assistir', ['the-boys'], 'ASSISTIR SLUG');
    if (qual === 'session') await run('serie', ['temp', '2'], 'SERIE TEMP 2 (por sessão)');
    process.exit(0);
})().catch(e => { console.error('FALHA:', e); process.exit(1); });
