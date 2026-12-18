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

// ===================== HELPERS DE CRÉDITOS E APOIO =====================

// Rodapé de créditos de desenvolvimento padrão do bot
function footer(extra) {
    let text = `\n\n🔧 *Desenvolvido por CarsaiDev* • ${config.botName} v${version}\n🌐 ${config.siteOficial || 'https://carsaimz.vercel.app'} • ${config.siteSecundario || 'https://carsaidev.vercel.app'}`;
    if (extra) text += `\n${extra}`;
    return text;
}

// Lista formatada dos números de apoio/e-Mola/M-Pesa/m-Kesh
function pagamentosText() {
    const p = config.pagamentos || {};
    let text = `💸 *Formas de Apoio & Pagamento*\n\n`;
    text += `📱 *e-Mola:* ${p.emola?.numero || '-'} (${p.emola?.nome || ''})\n`;
    text += `📱 *M-Pesa:* ${p.mpesa?.numero || '-'} (${p.mpesa?.nome || ''})\n`;
    text += `📱 *m-Kesh:* ${p.mkesh?.numero || '-'} (${p.mkesh?.nome || ''})\n`;
    text += `\n🤝 O seu apoio mantém o bot online! Obrigado!`;
    return text + footer();
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { colors, verticalLog, showBanner, footer, pagamentosText, sleep };
/* CarsaiBot - cbot - carsai - CarsaiDev */
