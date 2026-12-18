const chalk = require('chalk');
const moment = require('moment-timezone');
const { version } = require('../package.json');
const config = require('../configuration');

const colors = {
    info: chalk.blue,
    success: chalk.green,
    error: chalk.red,
    warning: chalk.yellow,
    date: chalk.cyan,
    event: chalk.magenta,
    label: chalk.white.bold,
    gradient: (text) => chalk.hex('#00D9FF')(text)
};

function showBanner() {
    console.clear();
    const banner = `
${chalk.hex('#00D9FF').bold('╔═══════════════════════════════════════════════════════════╗')}
${chalk.hex('#00D9FF').bold('║')}                                                           ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}      ${chalk.hex('#FFD700').bold('██████╗ ') + chalk.hex('#00D9FF').bold('█████╗ ') + chalk.hex('#FF6B9D').bold('██████╗ ') + chalk.hex('#98FB98').bold('███████╗') + chalk.hex('#FFD700').bold(' █████╗ ') + chalk.hex('#00D9FF').bold('██╗')}           ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}     ${chalk.hex('#FFD700').bold('██╔════╝') + chalk.hex('#00D9FF').bold('██╔══██╗') + chalk.hex('#FF6B9D').bold('██╔══██╗') + chalk.hex('#98FB98').bold('██╔════╝') + chalk.hex('#FFD700').bold('██╔══██╗') + chalk.hex('#00D9FF').bold('██║')}           ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}     ${chalk.hex('#FFD700').bold('██║     ') + chalk.hex('#00D9FF').bold('███████║') + chalk.hex('#FF6B9D').bold('██████╔╝') + chalk.hex('#98FB98').bold('███████╗') + chalk.hex('#FFD700').bold('███████║') + chalk.hex('#00D9FF').bold('██║')}           ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}     ${chalk.hex('#FFD700').bold('██║     ') + chalk.hex('#00D9FF').bold('██╔══██║') + chalk.hex('#FF6B9D').bold('██╔══██╗') + chalk.hex('#98FB98').bold('╚════██║') + chalk.hex('#FFD700').bold('██╔══██║') + chalk.hex('#00D9FF').bold('██║')}           ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}     ${chalk.hex('#FFD700').bold('╚██████╗') + chalk.hex('#00D9FF').bold('██║  ██║') + chalk.hex('#FF6B9D').bold('██║  ██║') + chalk.hex('#98FB98').bold('███████║') + chalk.hex('#FFD700').bold('██║  ██║') + chalk.hex('#00D9FF').bold('██║')}           ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}     ${chalk.hex('#FFD700').bold(' ╚═════╝') + chalk.hex('#00D9FF').bold('╚═╝  ╚═╝') + chalk.hex('#FF6B9D').bold('╚═╝  ╚═╝') + chalk.hex('#98FB98').bold('╚══════╝') + chalk.hex('#FFD700').bold('╚═╝  ╚═╝') + chalk.hex('#00D9FF').bold('╚═╝')}           ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}                                                           ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}          ${chalk.hex('#98FB98')('Bot de WhatsApp Multi-Funcional')}            ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}     ${chalk.hex('#FFD700')(`Versão ${version} | Desenvolvido por CarsaiDev`)}         ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('║')}                                                           ${chalk.hex('#00D9FF').bold('║')}
${chalk.hex('#00D9FF').bold('╚═══════════════════════════════════════════════════════════╝')}

${chalk.hex('#00D9FF')('┌─────────────────────────────────────────────────────────┐')}
${chalk.hex('#00D9FF')('│')} ${chalk.hex('#98FB98').bold('STATUS:')} ${chalk.hex('#FFD700')('Inicializando sistema...')}                        ${chalk.hex('#00D9FF')('│')}
${chalk.hex('#00D9FF')('│')} ${chalk.hex('#98FB98').bold('HORA:')}   ${chalk.hex('#FFD700')(moment().tz(config.timezone || 'Africa/Maputo').format('DD/MM/YYYY HH:mm:ss'))}                             ${chalk.hex('#00D9FF')('│')}
${chalk.hex('#00D9FF')('└─────────────────────────────────────────────────────────┘')}
`;
    console.log(banner);
}

function verticalLog(data) {
    const date = moment().tz(config.timezone || 'Africa/Maputo').format('DD/MM/YYYY HH:mm:ss');
    
    console.log(chalk.hex('#444444')('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
    console.log(`${chalk.hex('#00D9FF').bold('⏰ DATA:')} ${chalk.hex('#FFD700')(date)}`);
    
    if (data.name) console.log(`${chalk.hex('#98FB98').bold('👤 NOME:')} ${chalk.hex('#FFFFFF')(data.name)}`);
    if (data.number) console.log(`${chalk.hex('#00D9FF').bold('📱 NÚMERO:')} ${chalk.hex('#FFFFFF')(data.number)}`);
    if (data.event) console.log(`${chalk.hex('#FF6B9D').bold('📍 EVENTO:')} ${chalk.hex('#FFFFFF')(data.event)}`);
    if (data.command) console.log(`${chalk.hex('#FFD700').bold('⚡ COMANDO:')} ${chalk.hex('#FFFFFF')(data.command)}`);
    if (data.text) console.log(`${chalk.hex('#98FB98').bold('💬 MENSAGEM:')} ${chalk.hex('#CCCCCC')(data.text)}`);
    
    console.log(chalk.hex('#444444')('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
}

// ===================== ESTILO DE MENUS (caixas abertas + texto centrado) =====================
// O WhatsApp usa fonte proporcional fora dos blocos de código, por isso o
// centrado é aproximado: contamos a largura visual de cada caractere
// (emojis ocupam ~2 colunas; marcadores * _ ` não ocupam espaço).

const LARGURA_CAIXA = 25; // nº de traços "─" das caixas (pedido do dono)

function larguraVisual(texto) {
    let largura = 0;
    let ultimosRegionais = 0; // bandeiras (pares de Regional Indicator) = 2 colunas
    for (const ch of String(texto)) {
        const code = ch.codePointAt(0);
        if (code === 0xFE0F || code === 0x200D || (code >= 0x0300 && code <= 0x036F)) continue; // variação/ZWJ/acentos
        if (ch === '*' || ch === '_' || ch === '`' || ch === '~') continue; // marcadores markdown
        if (code >= 0x1F1E6 && code <= 0x1F1FF) { // bandeira: par de indicadores
            ultimosRegionais += 1;
            if (ultimosRegionais === 2) { largura += 2; ultimosRegionais = 0; }
            continue;
        }
        ultimosRegionais = 0;
        // Emojis e símbolos "largos" (astrais + dingbats/símbolos clássicos)
        if (code >= 0x1F000 || (code >= 0x2600 && code <= 0x27BF) || (code >= 0x2190 && code <= 0x21FF)) {
            largura += 2;
            continue;
        }
        largura += 1;
    }
    return largura;
}

// Linha de texto centrada — SEM "│" nas pontas (caixas abertas, como pediu o dono)
function centro(texto, largura = LARGURA_CAIXA) {
    const pad = Math.max(0, Math.floor((largura - larguraVisual(texto)) / 2));
    return ' '.repeat(pad) + texto;
}

// Cabeçalho de caixa aberta:
//   ╭─────────────────────────╮
//        💡 *DICAS RÁPIDAS*
//   ╰─────────────────────────╯
function caixa(texto, largura = LARGURA_CAIXA) {
    return ['╭' + '─'.repeat(largura) + '╮', centro(texto, largura), '╰' + '─'.repeat(largura) + '╯'].join('\n');
}

// Caixa multi-linha (mesma forma, várias linhas centradas).
// A largura auto-ajusta-se ao texto mais largo — a caixa nunca "fura":
//   ╭─────────────────────────╮
//          🤖 *CARSAIBOT*
//        Bot Multi-Funcional
//   ╰─────────────────────────╯
function caixaMulti(linhas, larguraMin = LARGURA_CAIXA) {
    const conteudo = (Array.isArray(linhas) ? linhas : [linhas])
        .filter(l => l !== undefined && l !== null && String(l) !== '');
    const largura = Math.max(larguraMin, ...conteudo.map(l => larguraVisual(l)));
    const topo = '╭' + '─'.repeat(largura) + '╮';
    const meio = conteudo.map(l => centro(l, largura)).join('\n');
    return `${topo}\n${meio}\n${'╰' + '─'.repeat(largura) + '╯'}`;
}

// Divisor horizontal aberto (separa secções sem fechar a caixa)
function divisor(largura = LARGURA_CAIXA) {
    return '─'.repeat(largura);
}

// ===================== HELPERS DE CRÉDITOS E APOIO =====================

// Rodapé de créditos de desenvolvimento padrão do bot
function footer(extra) {
    let text = `\n\n🔧 *Desenvolvido por CarsaiDev* • ${config.botName} v${version}\n🌐 ${config.siteOficial || 'https://carsaimz.vercel.app'} • ${config.siteSecundario || 'https://carsaidev.vercel.app'}`;
    if (extra) text += `\n${extra}`;
    return text;
}

// Lista formatada dos números de apoio/e-Mola/M-Pesa/m-Kesh (caixa centrada)
function pagamentosText() {
    const p = config.pagamentos || {};
    const linhas = [`💸 *FORMAS DE APOIO*`];
    let text = caixaMulti(linhas) + `\n\n`;
    text += `📱 *e-Mola:* ${p.emola?.numero || '-'} (${p.emola?.nome || ''})\n`;
    text += `📱 *M-Pesa:* ${p.mpesa?.numero || '-'} (${p.mpesa?.nome || ''})\n`;
    text += `📱 *m-Kesh:* ${p.mkesh?.numero || '-'} (${p.mkesh?.nome || ''})\n`;
    text += `\n🤝 O seu apoio mantém o bot online! Obrigado!`;
    return text + footer();
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { colors, verticalLog, showBanner, footer, pagamentosText, sleep, larguraVisual, centro, caixa, caixaMulti, divisor, LARGURA_CAIXA };
/* CarsaiBot - cbot - carsai - CarsaiDev */
