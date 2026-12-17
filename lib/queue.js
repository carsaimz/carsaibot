/**
 * lib/queue.js - Fila de envio anti-ban do CarsaiBot (cbot)
 *
 * Problema: enviar muitas mensagens seguidas e instantâneas é o motivo
 * nº 1 de banimento de bots no WhatsApp (comportamento não-humano).
 *
 * Solução: TODA mensagem enviada pelo bot passa por esta fila:
 *  - Envio sequencial por chat (nunca dispara em paralelo para o mesmo chat)
 *  - Atraso configurável entre mensagens (MESSAGE_DELAY, padrão 2s)
 *  - Jitter aleatório (MESSAGE_JITTER, padrão até 1,5s) para parecer humano
 *  - Simulação de "digitação..." antes de respostas de texto
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const config = require('../configuration');

// jid -> { chain: Promise, pending: Number }
const queues = new Map();

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Texto -> simula digitação + atraso proporcional; mídia -> atraso menor.
function computeDelay(content) {
    if (content && (content.text || content.caption)) {
        const len = Math.min(String(content.text || content.caption).length, 300);
        return rand(config.messageDelay, config.messageDelay + config.messageJitter) + len * 2;
    }
    return rand(Math.round(config.messageDelay * 0.6), Math.round(config.messageDelay * 0.6 + config.messageJitter / 2));
}

/**
 * Envolve o sock para que TODAS as chamadas sock.sendMessage passem
 * pela fila com atraso anti-ban. Retorna o próprio sock modificado.
 */
function wrapWithSendQueue(sock) {
    const originalSend = sock.sendMessage.bind(sock);

    sock.sendMessage = async function (jid, content, options) {
        if (!jid) return;

        if (!queues.has(jid)) {
            queues.set(jid, { chain: Promise.resolve(), pending: 0 });
        }
        const q = queues.get(jid);
        q.pending += 1;

        const delayMs = computeDelay(content);
        const task = q.chain.then(async () => {
            await sleep(delayMs);

            // Simula digitação antes de respostas de texto (mais humano)
            if (config.simulateTyping && (content?.text || content?.caption)) {
                try { await sock.sendPresenceUpdate('composing', jid); } catch (_) {}
            }

            return originalSend(jid, content, options);
        });

        // A fila continua mesmo se um envio falhar
        q.chain = task.catch(() => {});

        task.finally(() => {
            q.pending -= 1;
            if (q.pending <= 0 && queues.get(jid) === q) {
                queues.delete(jid);
            }
        }).catch(() => {});

        return task;
    };

    return sock;
}

/**
 * Broadcast com proteção de ban: envia para vários chats com atraso
 * entre cada um (mais longo que o normal).
 */
async function broadcastWithDelay(sock, jids, content, delayPerChat = 3000) {
    const results = { enviados: 0, falhas: 0 };
    for (const jid of jids) {
        try {
            await sock.sendMessage(jid, content);
            results.enviados += 1;
        } catch (_) {
            results.falhas += 1;
        }
        await sleep(delayPerChat + rand(0, 1000));
    }
    return results;
}

module.exports = { wrapWithSendQueue, broadcastWithDelay, sleep, rand };
/* CarsaiBot - cbot - carsai - CarsaiDev */
