/**
 * commands/calendario.js - Calendário de um mês (cálculo local)
 *
 * Uso:
 *   !calendario          — mês atual
 *   !calendario 6 2026   — junho de 2026
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

module.exports = {
    nome: 'calendario',
    descricao: 'Mostra o calendário de um mês',
    categoria: 'utilidades',
    aliases: ['calendário', 'mes'],
    exemplo: '!calendario 6 2026',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const agora = new Date();
        let mes = agora.getMonth() + 1;
        let ano = agora.getFullYear();
        if (args.length >= 2) {
            const m = Number(args[0]), a = Number(args[1]);
            if (m >= 1 && m <= 12 && a >= 1900 && a <= 2200) { mes = m; ano = a; }
        } else if (args.length === 1) {
            const m = Number(args[0]);
            if (m >= 1 && m <= 12) mes = m;
        }

        const primeiro = new Date(ano, mes - 1, 1);
        const dias = new Date(ano, mes, 0).getDate();
        const inicioSemana = (primeiro.getDay() + 6) % 7; // semana começa segunda

        let grade = 'Se Tu Qu Th Se Sá Do\n';
        grade += '      '.repeat(inicioSemana);
        let col = inicioSemana;
        for (let d = 1; d <= dias; d++) {
            grade += String(d).padStart(2, ' ') + (d === new Date().getDate() && mes === agora.getMonth() + 1 && ano === agora.getFullYear() ? '*' : ' ');
            col++;
            if (col === 7) { grade += '\n'; col = 0; }
        }

        await sock.sendMessage(from, {
            text: `📅 *${MESES[mes - 1]} ${ano}*\n\n\`\`\`\n${grade.trimEnd()}\n\`\`\`\n(* = hoje)\n\n💡 Outro mês: !calendario 6 2026${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
