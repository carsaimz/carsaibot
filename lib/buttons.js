/**
 * lib/buttons.js - Botões interativos do CarsaiBot
 *
 * POR QUE REFEITO (v0.3.0): os botões antigos usavam `buttonsMessage`
 * (botões clássicos) e o WhatsApp DESCONTINUOU a renderização desse tipo
 * em clientes novos — a mensagem chegava sem botões ou nem chegava.
 * Agora usamos o formato que o próprio WhatsApp usa hoje, suportado
 * nativamente pelo Baileys 7 (sock.sendMessage com a chave `interactive`):
 *   • quick_reply     — botões de resposta rápida (até 10 por mensagem)
 *   • single_select   — botão que abre a lista de opções (apps do WhatsApp)
 *
 * Ordem de tentativa em cada envio:
 *   1) interactiveMessage (native flow — renderiza em Android/iOS/Web)
 *   2) listMessage / buttonsMessage legados (clientes antigos)
 *   3) Texto simples listando as opções (fallback garantido)
 *
 * A resposta do botão chega como interactiveResponseMessage (paramsJson
 * com {"display_text": "...", "id": "cmd:ping"}) — parseButtonPress()
 * converte em "!ping" e o index.js trata como se o utilizador tivesse
 * digitado o comando.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const config = require('../configuration');

/** Limite do WhatsApp: só quick_reply numa mensagem (até 10) OU só CTA (até 3). */
const MAX_QUICK_REPLIES = 10;
const MAX_ROWS_LIST = 100;

function commandForOption(id) {
    const value = String(id || '');
    return value.startsWith('cmd:') ? config.prefix + value.slice(4) : value;
}

/* ═══════════════ 1) NATIVE FLOW (formato atual do WhatsApp) ═══════════════ */

/** quick_reply: resposta volta como interactiveResponseMessage paramsJson {"id": "cmd:..."}. */
function botaoQuickReply(row) {
    return { type: 'quick_reply', id: row.id, text: row.title };
}

/** single_select: botão que abre a lista de opções nos apps do WhatsApp. */
function botaoSingleSelect(rows, buttonTitle) {
    return {
        type: 'single_select',
        title: String(buttonTitle || 'Escolher').slice(0, 24),
        sections: [{ title: 'Opções', rows: rows.slice(0, MAX_ROWS_LIST).map((r) => ({ id: r.id, title: r.title, ...(r.description ? { description: r.description } : {}) })) }],
    };
}

function corte(texto, max) {
    return String(texto || '').slice(0, max);
}

/**
 * TEXTO + botões quick_reply (até 10) num interactiveMessage.
 * text/footer são STRINGS no formato do Baileys (ele embrulha em body/footer).
 */
function nativeQuickReply(text, rows, footerText) {
    return {
        interactive: {
            body: corte(text, 4000),
            ...(footerText ? { footer: corte(footerText, 120) } : {}),
            nativeFlow: {
                buttons: rows.slice(0, MAX_QUICK_REPLIES).map(botaoQuickReply),
            },
        },
    };
}

/** TEXTO + lista (single_select) num interactiveMessage. */
function nativeSingleSelect(text, rows, buttonTitle, footerText) {
    return {
        interactive: {
            body: corte(text, 4000),
            ...(footerText ? { footer: corte(footerText, 120) } : {}),
            nativeFlow: {
                buttons: [botaoSingleSelect(rows, buttonTitle)],
            },
        },
    };
}

/* ═══════════════ 2) LEGADOS (clientes antigos) ═══════════════ */

function legacyButtonsMessage(text, rows, footerText) {
    return {
        replyButtons: {
            body: text,
            footer: footerText || undefined,
            buttons: rows.map((r) => ({ id: r.id, text: r.title })),
        },
    };
}

function legacyListMessage(text, rows, buttonTitle, footerText) {
    return {
        list: {
            body: text,
            footer: footerText || undefined,
            title: String(buttonTitle || 'Escolher').slice(0, 20),
            buttonText: String(buttonTitle || 'Escolher').slice(0, 20),
            sections: [{
                title: 'Opções',
                rows: rows.map((r) => ({ title: r.title, rowId: r.id, ...(r.description ? { description: r.description } : {}) })),
            }],
        },
    };
}

/* ═══════════════ 3) FALLBACK DE TEXTO ═══════════════ */

function textFallback(text, rows, footerText) {
    const lista = rows.map((r, i) =>
        `${i + 1}. ${r.title}${r.description ? ` — ${r.description}` : ''}\n   ${commandForOption(r.id)}`
    ).join('\n');
    return { text: `${text}\n\n${lista}${footerText ? `\n\n${footerText}` : ''}` };
}

/* ═══════════════ ENVIO ═══════════════ */

/**
 * Normaliza as opções vindas de sendButtons [{id,label}] e
 * sendList [{id,title,description}] para {id,title,description}.
 */
function normalizarRows(rows) {
    return (Array.isArray(rows) ? rows : [])
        .filter((r) => r && typeof r.id === 'string' && r.id && typeof (r.title || r.label) === 'string')
        .map((r) => ({
            id: r.id,
            title: String(r.title || r.label).slice(0, 24),
            ...(r.description ? { description: String(r.description).slice(0, 72) } : {}),
        }));
}

/**
 * Envia TEXTO + botões.
 *   sendButtons(sock, jid, texto, [{ id: 'cmd:ping', label: '⚡ Ping' }], footer)
 * Até 10 botões como quick_reply; acima disso vira lista (single_select).
 */
async function sendButtons(sock, jid, text, buttons, footerText, options) {
    const rows = normalizarRows(buttons);
    if (!text || !rows.length) return sock.sendMessage(jid, { text }, options);

    try {
        if (rows.length <= MAX_QUICK_REPLIES) {
            return await sock.sendMessage(jid, nativeQuickReply(text, rows, footerText), options);
        }
        return await sock.sendMessage(jid, nativeSingleSelect(text, rows, 'Escolher', footerText), options);
    } catch (error) {
        console.warn(`[BOTÕES] Native flow indisponível: ${error.message}`);
    }

    try {
        if (rows.length <= 3) return await sock.sendMessage(jid, legacyButtonsMessage(text, rows, footerText), options);
        return await sock.sendMessage(jid, legacyListMessage(text, rows, 'Escolher', footerText), options);
    } catch (error) {
        console.warn(`[BOTÕES] Legados indisponíveis: ${error.message}`);
    }

    return sock.sendMessage(jid, textFallback(text, rows, footerText), options);
}

/**
 * Envia TEXTO + LISTA de opções (um botão que abre a lista).
 *   sendList(sock, jid, texto, [{ id, title, description }], 'Escolher', footer)
 */
async function sendList(sock, jid, text, rows, buttonTitle = 'Escolher', footerText, options) {
    const validRows = normalizarRows(rows);
    if (!text || !validRows.length) return sock.sendMessage(jid, { text }, options);

    try {
        return await sock.sendMessage(jid, nativeSingleSelect(text, validRows, buttonTitle, footerText), options);
    } catch (error) {
        console.warn(`[BOTÕES] Lista native flow indisponível: ${error.message}`);
    }

    try {
        return await sock.sendMessage(jid, legacyListMessage(text, validRows, buttonTitle, footerText), options);
    } catch (error) {
        console.warn(`[BOTÕES] Lista legada indisponível: ${error.message}`);
    }

    return sock.sendMessage(jid, textFallback(text, validRows, footerText), options);
}

/** Header de imagem para o interactiveMessage (o Baileys faz o upload da mídia). */
function headerImagem(image) {
    return { header: { image, hasMediaAttachment: true } };
}

/**
 * Imagem com caption e botões num ÚNICO envio interativo (header de imagem —
 * como o WhatsApp Web faz). Se o formato falhar, envia mídia e depois os botões.
 */
async function sendImageButtons(sock, jid, image, caption, buttons, footerText, options) {
    const rows = normalizarRows(buttons);
    if (!rows.length) return sock.sendMessage(jid, { image, caption }, options);

    if (rows.length <= MAX_QUICK_REPLIES) {
        try {
            return await sock.sendMessage(jid, {
                interactive: {
                    ...headerImagem(image),
                    body: corte(caption, 4000),
                    ...(footerText ? { footer: corte(footerText, 120) } : {}),
                    nativeFlow: { buttons: rows.slice(0, MAX_QUICK_REPLIES).map(botaoQuickReply) },
                },
            }, options);
        } catch (error) {
            console.warn(`[BOTÕES] Interativo com imagem indisponível: ${error.message}`);
        }
    } else {
        try {
            return await sock.sendMessage(jid, {
                interactive: {
                    ...headerImagem(image),
                    body: corte(caption, 4000),
                    ...(footerText ? { footer: corte(footerText, 120) } : {}),
                    nativeFlow: { buttons: [botaoSingleSelect(rows, 'Escolher')] },
                },
            }, options);
        } catch (error) {
            console.warn(`[BOTÕES] Lista com imagem indisponível: ${error.message}`);
        }
    }

    try {
        return await sock.sendMessage(jid, { image, ...legacyButtonsMessage(caption, rows, footerText) }, options);
    } catch (error) {
        console.warn(`[BOTÕES] Legado com imagem indisponível: ${error.message}`);
    }

    const primeiro = await sock.sendMessage(jid, { image, caption }, options);
    await sendButtons(sock, jid, 'Escolha uma opção:', rows, footerText, options);
    return primeiro;
}

/** Atalho: imagem + LISTA (single_select) num único envio interativo. */
async function sendImageList(sock, jid, image, caption, rows, buttonTitle, footerText, options) {
    const validRows = normalizarRows(rows);
    if (!validRows.length) return sock.sendMessage(jid, { image, caption }, options);

    try {
        return await sock.sendMessage(jid, {
            interactive: {
                ...headerImagem(image),
                body: corte(caption, 4000),
                ...(footerText ? { footer: corte(footerText, 120) } : {}),
                nativeFlow: { buttons: [botaoSingleSelect(validRows, buttonTitle)] },
            },
        }, options);
    } catch (error) {
        console.warn(`[BOTÕES] Lista com imagem indisponível: ${error.message}`);
    }

    const primeiro = await sock.sendMessage(jid, { image, caption }, options);
    await sendList(sock, jid, 'Escolha uma opção:', validRows, buttonTitle, footerText, options);
    return primeiro;
}

/* ═══════════════ LEITURA DA RESPOSTA ═══════════════ */

/**
 * Lê a resposta de um botão/lista e devolve o texto de comando equivalente.
 *  - quick_reply press  -> interactiveResponseMessage paramsJson {"id":"cmd:ping"}
 *  - single_select      -> paramsJson {"row_id": ...} (ou legados abaixo)
 *  - id "cmd:menu download" -> "!menu download"
 */
function parseButtonPress(msg) {
    let m = msg?.message;
    if (!m) return null;

    // Desembrulha containers comuns (ephemeral/viewOnce/documentWithCaption)
    for (let depth = 0; depth < 5; depth += 1) {
        const wrapped = m.ephemeralMessage?.message ||
            m.viewOnceMessage?.message ||
            m.viewOnceMessageV2?.message ||
            m.documentWithCaptionMessage?.message;
        if (!wrapped) break;
        m = wrapped;
    }

    const params = m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
    if (params) {
        try {
            const data = JSON.parse(params);
            const id = data.id || data.row_id || data.selected_id || '';
            if (id) return { text: commandForOption(id) };
        } catch (_) { /* params inválidos */ }
        return null;
    }

    if (m.buttonsResponseMessage) {
        const id = m.buttonsResponseMessage.selectedButtonId || '';
        if (id) return { text: commandForOption(id) };
        const display = m.buttonsResponseMessage.selectedDisplayText || '';
        return display ? { text: display } : null;
    }

    const rowId = m.listResponseMessage?.singleSelectReply?.selectedRowId;
    if (rowId) return { text: commandForOption(rowId) };

    const templateId = m.templateButtonReplyMessage?.selectedId;
    if (templateId) return { text: commandForOption(templateId) };

    return null;
}

module.exports = { sendButtons, sendImageButtons, sendList, sendImageList, parseButtonPress, commandForOption };

/* CarsaiBot - carsai - CarsaiDev */
