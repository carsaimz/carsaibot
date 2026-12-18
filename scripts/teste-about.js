/* Teste do comando !about — captura o texto enviado */
const about = require('/home/z/my-project/carsaibot/commands/about.js');

const fakeSock = {
    sendMessage: async (jid, content) => {
        console.log('=== JID:', jid, '===');
        console.log(content.text);
        console.log('=== TOTAL CHARS:', content.text.length, '===');
    },
};

about.executar(fakeSock, { key: { remoteJid: '258000000000@s.whatsapp.net' } }).then(() => process.exit(0));
