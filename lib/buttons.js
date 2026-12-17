/**
 * lib/buttons.js - Botões interativos do CarsaiBot (cbot)
 *
 * O WhatsApp muda o suporte a botões com frequência, por isso o envio
 * tenta três formatos por ordem:
 *   1) Mensagem interativa com quick_reply (nativa, atual)
 *   2) Botões clássicos (buttonsMessage)
 *   3) Texto simples listando as opções (fallback garantido)
 *
 * A resposta do botão é convertida em texto de comando ("cmd:ping" ->
 * "!ping") e tratada pelo index.js como se o utilizador tivesse digitado.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const config = require('../configuration');

function buildClassic(buttons) {
    return buttons.map((b) => ({
        buttonId: b.id,
        buttonText: { displayText: b.label },
        type: 1,
    }));
}

function buildNativeFlow(buttons) {
    return buttons.map((b) => ({
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({ display_text: b.label, id: b.id }),
    }));
}

async function sendButtons(sock, jid, text, buttons, footerText) {
    if (!Array.isArray(buttons) || buttons.length === 0) {
        return sock.sendMessage(jid, { text });
    }

    // 1) Mensagem interativa nativa (com footer)
    try {
        const interactive = {
            interactiveMessage: {
                body: { text },
                footer: footerText ? { text: footerText } : undefined,
                nativeFlowMessage: { buttons: buildNativeFlow(buttons) },
            },
        };
        return await sock.sendMessage(jid, interactive);
    } catch (_) { /* tenta o formato seguinte */ }

    // 2) Botões clássicos
    try {
        return await sock.sendMessage(jid, {
            text,
            footer: footerText || undefined,
            buttons: buildClassic(buttons),
            headerType: 1,
        });
    } catch (_) { /* tenta o formato seguinte */ }

    // 3) Fallback: texto simples com as opções
    const lista = buttons.map((b) => `› ${b.label}`).join('\n');
    return sock.sendMessage(jid, {
        text: `${text}\n\n${lista}${footerText ? `\n\n${footerText}` : ''}`,
    });
}

/**
 * Imagem/vídeo com caption + botões num único envio.
 * Se o formato com botões falhar, envia mídia e depois os botões em texto.
 */
async function sendImageButtons(sock, jid, image, caption, buttons, footerText) {
    if (!Array.isArray(buttons) || buttons.length === 0) {
        return sock.sendMessage(jid, { image, caption });
    }

    // 1) Imagem + caption + botões clássicos (um só envio)
    try {
        return await sock.sendMessage(jid, {
            image,
            caption,
            footer: footerText || undefined,
            buttons: buildClassic(buttons),
            headerType: 1,
        });
    } catch (_) { /* tenta o formato seguinte */ }

    // 2) Imagem com caption + mensagem de botões interativa separada
    try {
        const primeiro = await sock.sendMessage(jid, { image, caption });
        await sendButtons(sock, jid, 'Escolha uma opção:', buttons, footerText);
        return primeiro;
    } catch (_) { /* fallback final */ }

    return sock.sendMessage(jid, { image, caption });
}

/**
 * Lê a resposta de um botão (buttonsResponseMessage ou interactiveResponseMessage)
 * e devolve o texto de comando equivalente.
 *  - id "cmd:ping"  -> "!ping"
 *  - id "cmd:menu download" -> "!menu download"
 */
function parseButtonPress(msg) {
    const m = msg.message;
    if (!m) return null;

    if (m.buttonsResponseMessage) {
        const id = m.buttonsResponseMessage.selectedButtonId || '';
        if (id) {
            return { text: id.startsWith('cmd:') ? config.prefix + id.slice(4) : id };
        }
        const display = m.buttonsResponseMessage.selectedDisplayText || '';
        return display ? { text: display } : null;
    }

    const params = m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
    if (params) {
        try {
            const data = JSON.parse(params);
            const id = data.id || '';
            if (id) {
                return { text: id.startsWith('cmd:') ? config.prefix + id.slice(4) : id };
            }
        } catch (_) { /* params inválidos */ }
        return null;
    }

    return null;
}

module.exports = { sendButtons, sendImageButtons, parseButtonPress, buildClassic };

/* CarsaiBot - cbot - carsai - CarsaiDev */
