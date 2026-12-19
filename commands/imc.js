/**
 * commands/imc.js - Calculadora de IMC (Índice de Massa Corporal)
 *
 * Uso: !imc <peso kg> <altura m>   ex: !imc 70 1.75
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

function classificar(imc) {
    if (imc < 18.5) return ['Abaixo do peso', '💡 Coma mais proteína e consulte um profissional de saúde.'];
    if (imc < 25) return ['Peso normal', '✅ Continue — mantenha a alimentação e o movimento.'];
    if (imc < 30) return ['Sobrepeso', '💡 Caminhadas diárias de 30 min já fazem diferença.'];
    if (imc < 35) return ['Obesidade grau I', '💡 Procure acompanhamento de saúde para um plano.'];
    if (imc < 40) return ['Obesidade grau II', '💡 Importante ter acompanhamento médico.'];
    return ['Obesidade grau III', '💡 Priorize avaliação médica com urgência.'];
}

module.exports = {
    nome: 'imc',
    descricao: 'Calcula o seu IMC (peso em kg / altura em metros)',
    categoria: 'saude',
    aliases: ['bmi', 'massa corporal'],
    exemplo: '!imc 70 1.75',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const peso = Number(args[0]);
        const altura = Number(String(args[1] || '').replace(',', '.'));
        if (!peso || !altura || peso < 20 || peso > 400 || altura < 0.5 || altura > 2.5) {
            return sock.sendMessage(from, {
                text: `⚖️ *Calculadora de IMC*\n\nUso: *!imc <peso kg> <altura m>*\nEx: !imc 70 1.75\n\nTabela: <18.5 abaixo | 18.5-24.9 normal | 25-29.9 sobrepeso | ≥30 obesidade${footer()}`
            }, { quoted: msg });
        }
        const imc = peso / (altura * altura);
        const [classe, dica] = classificar(imc);
        await sock.sendMessage(from, {
            text: `⚖️ *Resultado do IMC*\n\n• Peso: ${peso} kg\n• Altura: ${altura} m\n• IMC: *${imc.toFixed(1)}*\n• Classificação: *${classe}*\n\n${dica}\n\n⚠️ O IMC é indicativo — não substitui avaliação médica.${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
