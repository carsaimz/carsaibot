/**
 * scripts/teste-apis-publicas.js
 * Testa todos os comandos que consomem APIs públicas diretamente (sem WhatsApp).
 * Uso: node scripts/teste-apis-publicas.js
 */
const path = require('path');

// nome do comando -> args de teste
const CASOS = {
    cao: [],
    gato: [],
    meme: [],
    pais: ['mozambique'],
    feriados: ['MZ'],
    terremoto: [],
    cor: ['25D366'],
    pokemon: ['pikachu'],
    nasa: [],
    cripto: ['bitcoin'],
    cambio: ['dolar'],
    versiculo: ['joão', '3:16'],
    letra: ['coldplay', 'yellow'],
    wikipedia: ['mozambique'],
    ip: ['8.8.8.8'],
    piada: [],
    horoscopo: ['aries'],
    clima: ['maputo'],
    encurtar: ['https://github.com/carsaimz/carsaibot'],
    distancia: ['maputo', 'beira'],
    horario: [],
    google: ['carsaibot'],
};

async function testar(nome, args) {
    try {
        const cmd = require(path.join('..', 'commands', nome + '.js'));
        if (typeof cmd.executar !== 'function') return `SKIP (sem executar)`;
        const msgs = [];
        const fakeSock = { sendMessage: async (f, m) => msgs.push(m) };
        const fakeMsg = { key: { remoteJid: 'teste@s.whatsapp.net' }, pushName: 'Teste' };
        const t0 = Date.now();
        await Promise.race([
            cmd.executar(fakeSock, fakeMsg, args),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 35s')), 35000)),
        ]);
        const ms = Date.now() - t0;
        const ult = msgs[msgs.length - 1];
        if (!ult) return 'SEM RESPOSTA';
        if (ult.image) return `OK imagem ${(ult.image.length / 1024).toFixed(0)}kb (${(ms / 1000).toFixed(1)}s)`;
        if (ult.text) return `OK texto (${(ms / 1000).toFixed(1)}s): ${String(ult.text).split('\n').find(l => l.trim())?.slice(0, 55)}`;
        return `OK outro tipo (${(ms / 1000).toFixed(1)}s)`;
    } catch (e) {
        return `ERRO ${e.message.slice(0, 90)}`;
    }
}

(async () => {
    let ok = 0, falha = 0, skip = 0;
    for (const [nome, args] of Object.entries(CASOS)) {
        const r = await testar(nome, args);
        const marca = r.startsWith('OK') ? '✅' : r.startsWith('SKIP') ? '⏭️ ' : '❌';
        if (r.startsWith('OK')) ok++; else if (r.startsWith('SKIP')) skip++; else falha++;
        console.log(`${marca} ${nome.padEnd(12)} ${r}`);
    }
    console.log(`\nResumo: ${ok} OK | ${falha} falhas | ${skip} skips`);
    process.exit(falha > 0 ? 1 : 0);
})();
