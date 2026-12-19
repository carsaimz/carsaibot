// Teste funcional dos novos comandos (mock de sock/msg) — CarsaiBot
const path = require('path');

const mensagens = [];
const sock = {
    user: { id: '258000000000@s.whatsapp.net' },
    sendMessage: async (jid, conteudo, opts) => {
        const texto = typeof conteudo === 'string' ? conteudo : (conteudo.text || conteudo.caption || '(sem texto)');
        mensagens.push(texto.slice(0, 100).replace(/\n/g, ' | '));
        return { key: { id: 'x' } };
    },
};

const msg = { key: { remoteJid: '258847545020@s.whatsapp.net' }, pushName: 'Teste' };

const TESTES = [
    ['biblia', []], ['biblia', ['aleatoria']], ['biblia', ['Salmos', '23:1-3']],
    ['salmo', []], ['salmo', ['23']],
    ['proverbio', []], ['evangelho', []], ['devocional', []], ['oracao', []],
    ['dua', ['lista']], ['fe', []],
    ['citacao', []], ['motivacao', []], ['conselho', []], ['chucknorris', []],
    ['charada', []], ['charada', ['resposta']], ['bola8', ['vou ter sorte?']],
    ['sorte', []], ['verdade', []], ['desafio', []], ['nunca', []],
    ['numerologia', ['1994-05-23']], ['signo', ['1994-05-23']], ['nomes', []], ['dicas', []],
    ['quiz', []], ['quiz', ['a']], ['jokenpo', ['pedra']], ['loteria', []],
    ['equipa', ['2', 'Ana,', 'Carlos,', 'João,', 'Zita']],
    ['iss', []], ['astronautas', []], ['lua', []], ['sol', ['beira']],
    ['populacao', ['mozambique']], ['covid', ['mozambique']], ['planeta', ['marte']],
    ['futebol', []], ['nba', []],
    ['imc', ['70', '1.75']], ['agua', ['65']],
    ['cep', ['01001000']], ['ddd', ['11']], ['moedas', ['100', 'USD', 'BRL']],
    ['diasate', ['2026-12-25']], ['idade', ['1994-05-23']], ['fusos', []],
    ['calendario', []], ['contato', []], ['regras', []],
    ['reverter', ['olá']], ['alternado', ['teste']], ['fontes', ['Carsai']],
    ['palavras', ['um dois tres']], ['hash', ['ola']], ['binario', ['ola']],
    ['morse', ['sos']], ['receita', []], ['cocktail', []],
    ['avatar', []], ['pessoa', []], ['bandeira', ['mz']], ['ar', ['maputo']],
    ['manga', ['naruto']], ['personagem', ['luffy']], ['github', ['torvalds']],
    ['dicionario', ['casa']],
    ['fato', []], ['numerofato', ['144']], ['anofato', ['1975']],
    ['fatogato', []], ['fatocao', []],
    ['raposa', []], ['pato', []],
];

(async () => {
    let ok = 0, fail = 0;
    for (const [nome, args] of TESTES) {
        try {
            const cmd = require(path.join(__dirname, '..', 'commands', nome + '.js'));
            await cmd.executar(sock, msg, args);
            ok++;
        } catch (e) {
            fail++;
            console.log(`❌ ${nome}: ${e.message.slice(0, 90)}`);
        }
    }
    console.log(`\nOK: ${ok}/${TESTES.length} | Falhas: ${fail}`);
    console.log('\nAmostra de respostas:');
    mensagens.slice(0, 12).forEach(m => console.log('  •', m));
})();
