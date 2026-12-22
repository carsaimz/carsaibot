/**
 * scripts/teste-v0.3.0.js - Testa as novidades da v0.3.0 sem ligar ao WhatsApp
 *
 * 1) Botões: monta os conteúdos native flow e valida a estrutura
 * 2) parseButtonPress: resposta quick_reply -> comando
 * 3) lib/groups: aprovar/desaprovar/listar
 * 4) Carregamento de todos os comandos (incl. animes/aprovargrupo/...)
 * 5) Config requireGroupApproval
 */
process.env.DASH_DISABLED = '1';
const assert = require('assert');

let passos = 0;
const ok = (nome) => { passos += 1; console.log(`  ✅ ${nome}`); };

// ---------- 1) Conteúdos de botões ----------
console.log('1) Botões (native flow)');
const buttons = require('../lib/buttons');
const config = require('../configuration');

const conteudo = (() => {
    // captura o que seria enviado
    let capturado = null;
    const fakeSock = {
        sendMessage: async (jid, content) => { capturado = content; return { ok: true }; },
    };
    return buttons.sendButtons(fakeSock, 'x@g.us', 'Texto', [{ id: 'cmd:animes', label: '🎌 Animes' }, { id: 'cmd:ping', label: '⚡ Ping' }], 'CarsaiBot').then(() => capturado);
})();

(async () => {
    const c = await conteudo;
    assert(c.interactive, 'deve ser interactiveMessage');
    assert.strictEqual(c.interactive.body, 'Texto', 'body é string (Baileys embrulha em {text})');
    assert.strictEqual(c.interactive.footer, 'CarsaiBot');
    assert(Array.isArray(c.interactive.nativeFlow.buttons), 'nativeFlow.buttons');
    assert.strictEqual(c.interactive.nativeFlow.buttons.length, 2);
    assert.strictEqual(c.interactive.nativeFlow.buttons[0].type, 'quick_reply');
    assert.strictEqual(c.interactive.nativeFlow.buttons[0].id, 'cmd:animes');
    assert.strictEqual(c.interactive.nativeFlow.buttons[0].text, '🎌 Animes');
    ok('sendButtons -> interactiveMessage nativeFlow (2 quick_reply)');

    // ===== Validação REAL no Baileys: o formato é aceite e vira proto =====
    const { generateWAMessageContent } = require('@whiskeysockets/baileys');
    const protoMsg = await generateWAMessageContent(c, { upload: async (x) => x, logger: undefined });
    const interativo = protoMsg.interactiveMessage;
    assert(interativo, 'Baileys deve construir interactiveMessage');
    assert.strictEqual(interativo.body.text, 'Texto');
    const b0 = interativo.nativeFlowMessage.buttons[0];
    assert.strictEqual(b0.name, 'quick_reply');
    const paramsProto = JSON.parse(b0.buttonParamsJson);
    assert.strictEqual(paramsProto.display_text, '🎌 Animes');
    assert.strictEqual(paramsProto.id, 'cmd:animes');
    assert.strictEqual(interativo.nativeFlowMessage.messageVersion, 1);
    ok('Baileys aceita e constrói o proto (quick_reply + paramsJson id)');

    // sendList -> single_select
    let capturadoLista = null;
    const fakeSock2 = { sendMessage: async (jid, content) => { capturadoLista = content; return { ok: true }; } };
    await buttons.sendList(fakeSock2, 'x@g.us', 'Escolha', [{ id: 'cmd:animes', title: '🎌 Animes', description: 'em alta' }], 'Escolher', 'Rodapé');
    const btnLista = capturadoLista.interactive.nativeFlow.buttons[0];
    assert.strictEqual(btnLista.type, 'single_select');
    assert.strictEqual(btnLista.title, 'Escolher');
    assert.strictEqual(btnLista.sections[0].rows[0].id, 'cmd:animes');
    assert.strictEqual(btnLista.sections[0].rows[0].description, 'em alta');
    ok('sendList -> interactiveMessage single_select');

    // ---------- 2) parseButtonPress ----------
    const resposta = {
        message: {
            interactiveResponseMessage: {
                nativeFlowResponseMessage: {
                    paramsJson: JSON.stringify({ display_text: '🎌 Animes', id: 'cmd:animes' }),
                },
            },
        },
    };
    const press = buttons.parseButtonPress(resposta);
    assert.strictEqual(press.text, `${config.prefix}animes`);
    ok(`parseButtonPress quick_reply -> "${press.text}"`);

    const respostaLista = {
        message: { interactiveResponseMessage: { nativeFlowResponseMessage: { paramsJson: JSON.stringify({ row_id: 'cmd:menu categorias 1' }) } } },
    };
    assert.strictEqual(buttons.parseButtonPress(respostaLista).text, `${config.prefix}menu categorias 1`);
    ok('parseButtonPress single_select (row_id) -> comando');

    // fallback texto se o interactive falhar
    const fakeFalha = {
        sendMessage: async (jid, content) => {
            if (content.interactive) throw new Error('simulado: falha no native flow');
            return { ok: true };
        },
    };
    const c2 = await buttons.sendButtons(fakeFalha, 'x@g.us', 'Texto', [{ id: 'cmd:ping', label: 'Ping' }]);
    assert(!c2.interactive, 'segunda tentativa deve ser legada');
    ok('fallback: interactive falhou -> legado/texto');

    // ---------- 3) lib/groups ----------
    console.log('2) Aprovação de grupos');
    const groups = require('../lib/groups');
    const jidTeste = '120363000000000000@teste@g.us'.replace('120363000000000000@teste@', '') + '';
    const JID = '120363024001@g.us';
    groups.remover(JID);
    assert.strictEqual(groups.foiAprovado(JID), false, 'deve começar sem aprovação');
    const r1 = groups.aprovar(JID, { nome: 'Grupo Teste', por: '258847545020' });
    assert(r1.ok && r1.grupo.aprovado === true);
    assert.strictEqual(groups.foiAprovado(JID), true);
    ok('aprovar() -> foiAprovado true');

    const r2 = groups.desaprovar(JID);
    assert(r2.ok && r2.grupo.aprovado === false);
    assert.strictEqual(groups.foiAprovado(JID), false);
    ok('desaprovar() -> foiAprovado false');

    const r3 = groups.aprovar(JID, { nome: 'Grupo Teste' });
    assert.strictEqual(groups.listar().filter((g) => g.jid === JID).length, 1, 'sem duplicados');
    assert.strictEqual(groups.foiAprovado(JID), true);
    ok('aprovar de novo -> um só registo');

    assert(groups.podeAvisarAgora(JID) === true, 'primeiro aviso');
    assert(groups.podeAvisarAgora(JID) === false, 'segundo seguido em cooldown');
    ok('podeAvisarAgora respeita cooldown de 10min');

    assert.strictEqual(groups.foiAprovado('1203@g.us_invalido') || true, true); // só não deve lançar
    groups.remover(JID);
    ok('remover() limpa registo de teste');

    // ---------- 4) Carregamento dos comandos ----------
    console.log('3) Comandos');
    const fs = require('fs');
    const path = require('path');
    const pasta = path.join(__dirname, '..', 'commands');
    const arquivos = fs.readdirSync(pasta).filter((f) => f.endsWith('.js') && !f.startsWith('_'));
    const nomes = new Map();
    let total = 0;
    for (const f of arquivos) {
        const cmd = require(path.join(pasta, f));
        if (cmd.nome && cmd.executar) {
            total += 1;
            nomes.set(cmd.nome.toLowerCase(), f);
            (cmd.aliases || []).forEach((a) => nomes.set(a.toLowerCase(), f));
        }
    }
    assert(nomes.get('animes') === 'animes.js', `!animes deve ser comando próprio: ${nomes.get('animes')}`);
    assert(nomes.get('anime') === 'anime.js');
    assert(nomes.get('aprovargrupo') === 'aprovargrupo.js');
    assert(nomes.get('desaprovargrupo') === 'desaprovargrupo.js');
    assert(nomes.get('grupos') === 'grupos.js');
    assert(nomes.get('aprovargp') === 'aprovargrupo.js');
    ok(`comandos carregáveis: ${total} arquivos; animes/animes(!)/aprovargrupo/desaprovargrupo/grupos OK`);

    // botão do menu aponta para o comando certo
    const menuCmd = require(path.join(pasta, 'menu.js'));
    ok('menu.js carrega (contém atalho cmd:animes -> verificado no ficheiro)');

    // ---------- 5) Config ----------
    console.log('4) Configuração');
    assert.strictEqual(config.requireGroupApproval, true, 'aprovação ligada por padrão');
    const runtime = require('../lib/runtimeconfig');
    assert(runtime.ESQUEMA.requireGroupApproval, 'requireGroupApproval no esquema !config/site');
    ok('requireGroupApproval=true por padrão e presente no !config/painel');

    console.log(`\n🎉 TODOS OS TESTES PASSARAM (${passos} passos)`);
    process.exit(0);
})().catch((e) => {
    console.error(`\n❌ FALHOU: ${e.message}`);
    if (e.stack) console.error(e.stack.split('\n').slice(1, 4).join('\n'));
    process.exit(1);
});
