/**
 * lib/queue.js - Fila de envio anti-ban do CarsaiBot (cbot)
 *
 * Problema: enviar muitas mensagens seguidas e instantâneas é o motivo
 * nº 1 de banimento de bots no WhatsApp (comportamento não-humano).
 *
 * Solução: TODA mensagem enviada pelo bot passa por esta fila:
 *  - Envio sequencial por chat (nunca dispara em paralelo para o mesmo chat)
 *  - Atraso configurável entre mensagens (MESSAGE_DELAY, padrão 5s)
 *  - Jitter aleatório (MESSAGE_JITTER, padrão até 5s) => 5 a 10 segundos
 *  - "Digitando..." visível durante TODO o atraso (parece humano)
 *  - Status "pausado" logo após o envio
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const config = require('../configuration');
const stats = require('./stats');

// jid -> { chain: Promise, pending: Number }
const queues = new Map();

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Texto -> "Digitando" + atraso 5–10s; mídia -> atraso menor (2–4s).
function computeDelay(content) {
    const isTexto = content && (content.text || content.caption || content.interactiveMessage);
    if (isTexto) {
        const len = Math.min(String(content.text || content.caption || '').length, 300);
        return rand(config.messageDelay, config.messageDelay + config.messageJitter) + len * 2;
    }
    if (content && (content.image || content.video || content.audio || content.sticker || content.document)) {
        return rand(Math.round(config.messageDelay * 0.4), Math.round(config.messageDelay * 0.4 + config.messageJitter / 2));
    }
    return rand(config.messageDelay, config.messageDelay + config.messageJitter);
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
        const isTexto = !!(content?.text || content?.caption || content?.interactiveMessage);

        const task = q.chain.then(async () => {
            // 1) Mostra "Digitando..." ANTES do atraso (o utilizador vê
            //    o bot a digitar durante os 5–10 segundos que antecedem a resposta)
            if (config.simulateTyping && isTexto) {
                try { await sock.sendPresenceUpdate('composing', jid); } catch (_) {}
            }

            await sleep(delayMs);

            // 2) Refresca o estado de digitação (o WhatsApp expira o estado
            //    após ~25s; com delays longos mantemos o "Digitando" vivo)
            if (config.simulateTyping && isTexto && delayMs > 6000) {
                try { await sock.sendPresenceUpdate('composing', jid); } catch (_) {}
            }

            try {
                const resultado = await originalSend(jid, content, options);
                stats.incMsgOut();
                return resultado;
            } finally {
                // 3) Para de "digitar" logo após o envio
                if (config.simulateTyping && isTexto) {
                    try { await sock.sendPresenceUpdate('paused', jid); } catch (_) {}
                }
            }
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
