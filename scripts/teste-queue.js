// Testa a fila anti-ban (lib/queue.js) com envios rápidos simulados
const path = require('path');
const { wrapWithSendQueue } = require(path.join('/home/z/my-project/carsaibot', 'lib', 'queue.js'));

const enviados = [];
const sock = {
    sendMessage: async (jid, content) => {
        enviados.push({ jid, content, t: Date.now() });
        return {};
    },
    sendPresenceUpdate: async () => {}
};

wrapWithSendQueue(sock);

async function main() {
    const inicio = Date.now();
    // Dispara 3 mensagens quase em paralelo (como os comandos fazem)
    await Promise.all([
        sock.sendMessage('chat@s.whatsapp.net', { text: 'msg 1' }),
        sock.sendMessage('chat@s.whatsapp.net', { text: 'msg 2' }),
        sock.sendMessage('chat@s.whatsapp.net', { text: 'msg 3' })
    ]);
    const fim = Date.now();

    console.log('Mensagens enviadas:', enviados.length);
    console.log('Tempo total (deve ter delays >= ~2s por msg):', fim - inicio, 'ms');

    // Verifica que foram sequenciais (cada timestamp maior que o anterior)
    const sequencial = enviados.every((e, i) => i === 0 || e.t >= enviados[i - 1].t);
    console.log('Sequenciais (não paralelos):', sequencial);

    // Verifica que o atraso entre 1ª e 3ª mensagem é >= 4000ms (2 msgs * ~2s)
    const gap = enviados[2].t - enviados[0].t;
    console.log('Gap entre 1ª e 3ª msg:', gap, 'ms (esperado >= 4000)');
    console.log(gap >= 4000 ? 'FILA ANTI-BAN FUNCIONANDO ✔' : 'FALHOU ✘');
}

main();
