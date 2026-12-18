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

function commandForOption(id) {
    const value = String(id || '');
    return value.startsWith('cmd:') ? config.prefix + value.slice(4) : value;
}

function listFallback(text, rows, footerText) {
    const options = rows.map((row, index) =>
        `${index + 1}. ${row.title}${row.description ? ` — ${row.description}` : ''}\n   ${commandForOption(row.id)}`
    ).join('\n');
    return `${text}\n\n${options}${footerText ? `\n\n${footerText}` : ''}`;
}

async function sendList(sock, jid, text, rows, buttonTitle = 'Escolher', footerText, options) {
    const validRows = (Array.isArray(rows) ? rows : [])
        .filter(row => row && typeof row.id === 'string' && row.id && typeof row.title === 'string' && row.title)
        .map(row => ({
            id: row.id,
            title: row.title.slice(0, 24),
            ...(row.description ? { description: String(row.description).slice(0, 72) } : {}),
        }));

    if (validRows.length > 0 && validRows.length <= 10) {
        try {
            return await sock.sendMessage(jid, {
                list: {
                    body: text,
                    footer: footerText || undefined,
                    title: String(buttonTitle || 'Escolher').slice(0, 20),
                    buttonText: String(buttonTitle || 'Escolher').slice(0, 20),
                    sections: [{ title: 'Opções', rows: validRows }],
                },
            }, options);
        } catch (error) {
            console.warn(`[BOTÕES] Lista interativa indisponível; usando texto: ${error.message}`);
        }
    }

    if (!validRows.length) return sock.sendMessage(jid, { text }, options);
    return sock.sendMessage(jid, {
        text: listFallback(text, validRows, footerText),
    }, options);
}

async function sendImageList(sock, jid, image, caption, rows, buttonTitle, footerText, options) {
    await sock.sendMessage(jid, { image, caption }, options);
    return sendList(sock, jid, 'Escolha uma opção:', rows, buttonTitle, footerText, options);
}

async function sendButtons(sock, jid, text, buttons, footerText) {
    if (!Array.isArray(buttons) || buttons.length === 0) {
        return sock.sendMessage(jid, { text });
    }
    if (buttons.length > 3) {
        return sendList(sock, jid, text, buttons.map(button => ({
            id: button.id,
            title: button.label,
        })), 'Escolher', footerText);
    }

    // Baileys 7 serializes replyButtons into a native-flow quick-reply message.
    try {
        return await sock.sendMessage(jid, {
            replyButtons: {
                body: text,
                footer: footerText || undefined,
                buttons: buttons.map(button => ({ id: button.id, text: button.label })),
            },
        });
    } catch (error) {
        console.warn(`[BOTÕES] Quick replies indisponíveis; usando texto: ${error.message}`);
    }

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
    if (buttons.length > 3) {
        await sock.sendMessage(jid, { image, caption });
        return sendList(sock, jid, 'Escolha uma opção:', buttons.map(button => ({
            id: button.id,
            title: button.label,
        })), 'Escolher', footerText);
    }

    // Baileys 7 sends image quick replies as an interactive media header.
    try {
        return await sock.sendMessage(jid, {
            replyButtons: {
                body: caption,
                footer: footerText || undefined,
                header: { image },
                buttons: buttons.map(button => ({ id: button.id, text: button.label })),
            },
        });
    } catch (error) {
        console.warn(`[BOTÕES] Mídia com quick replies indisponível; enviando em separado: ${error.message}`);
    }

    try {
        const primeiro = await sock.sendMessage(jid, { image, caption });
        await sendButtons(sock, jid, 'Escolha uma opção:', buttons, footerText);
        return primeiro;
    } catch (error) {
        console.error(`[BOTÕES] Não foi possível enviar a mídia e os atalhos: ${error.message}`);
        throw error;
    }

}

/**
 * Lê a resposta de um botão (buttonsResponseMessage ou interactiveResponseMessage)
 * e devolve o texto de comando equivalente.
 *  - id "cmd:ping"  -> "!ping"
 *  - id "cmd:menu download" -> "!menu download"
 */
function parseButtonPress(msg) {
    let m = msg?.message;
    if (!m) return null;

    for (let depth = 0; depth < 5; depth += 1) {
        const wrapped = m.ephemeralMessage?.message ||
            m.viewOnceMessage?.message ||
            m.viewOnceMessageV2?.message ||
            m.documentWithCaptionMessage?.message;
        if (!wrapped) break;
        m = wrapped;
    }

    if (m.buttonsResponseMessage) {
        const id = m.buttonsResponseMessage.selectedButtonId || '';
        if (id) {
            return { text: commandForOption(id) };
        }
        const display = m.buttonsResponseMessage.selectedDisplayText || '';
        return display ? { text: display } : null;
    }

    const rowId = m.listResponseMessage?.singleSelectReply?.selectedRowId;
    if (rowId) return { text: commandForOption(rowId) };

    const templateId = m.templateButtonReplyMessage?.selectedId;
    if (templateId) return { text: commandForOption(templateId) };

    const params = m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
    if (params) {
        try {
            const data = JSON.parse(params);
            const id = data.id || data.row_id || data.selected_id || '';
            if (id) {
                return { text: commandForOption(id) };
            }
        } catch (_) { /* params inválidos */ }
        return null;
    }

    return null;
}

module.exports = { sendButtons, sendImageButtons, sendList, sendImageList, parseButtonPress, buildClassic };

/* CarsaiBot - cbot - carsai - CarsaiDev */
