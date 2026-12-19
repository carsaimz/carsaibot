/**
 * commands/planeta.js - Dados dos planetas do Sistema Solar (dados locais)
 *
 * Uso: !planeta [nome]   (ex: !planeta marte)
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const PLANETAS = {
    mercurio: { nome: 'Mercúrio', dist: '57,9 M km do Sol', ano: '88 dias', lua: 0, dia: '59 dias terrestres', temp: '-173 a 427°C', fato: 'Um dia dura mais que um ano!' },
    venus: { nome: 'Vénus', dist: '108,2 M km do Sol', ano: '225 dias', lua: 0, dia: '243 dias (retrógrado)', temp: '~465°C', fato: 'O planeta mais quente — mais que Mercúrio!' },
    terra: { nome: 'Terra', dist: '149,6 M km do Sol', ano: '365 dias', lua: 1, dia: '24 horas', temp: '-89 a 58°C', fato: 'O único planeta conhecido com vida.' },
    marte: { nome: 'Marte', dist: '227,9 M km do Sol', ano: '687 dias', lua: 2, dia: '24,6 horas', temp: '-153 a 20°C', fato: 'Tem o monte Olimpo, 21 km de altura.' },
    jupiter: { nome: 'Júpiter', dist: '778,5 M km do Sol', ano: '12 anos', lua: 95, dia: '9,9 horas', temp: '-145°C (topo)', fato: 'A Grande Mancha Vermelha é uma tempestade maior que a Terra.' },
    saturno: { nome: 'Saturno', dist: '1,43 B km do Sol', ano: '29 anos', lua: 146, dia: '10,7 horas', temp: '-178°C', fato: 'Os anéis têm ~282.000 km de largura e ~10 m de espessura.' },
    urano: { nome: 'Urano', dist: '2,87 B km do Sol', ano: '84 anos', lua: 28, dia: '17,2 horas', temp: '-224°C', fato: 'Gira "deitado" — eixo inclinado 98°.' },
    neptuno: { nome: 'Neptuno', dist: '4,50 B km do Sol', ano: '165 anos', lua: 16, dia: '16,1 horas', temp: '-214°C', fato: 'Os ventos chegam a 2.100 km/h — os mais rápidos do Sistema Solar.' },
};

module.exports = {
    nome: 'planeta',
    descricao: 'Ficha de cada planeta do Sistema Solar',
    categoria: 'ciencia',
    aliases: ['planetas', 'sistemasolar'],
    exemplo: '!planeta marte',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const chave = (args[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const p = PLANETAS[chave] || PLANETAS[aleatorio(Object.keys(PLANETAS))];
        await sock.sendMessage(from, {
            text: `🪐 *${p.nome}*\n\n• Distância ao Sol: ${p.dist}\n• Ano (órbita): ${p.ano}\n• Dia (rotação): ${p.dia}\n• Luas: ${p.lua}\n• Temperatura: ${p.temp}\n\n⭐ Curiosidade: ${p.fato}\n\n💡 Veja todos: !planeta mercurio|venus|terra|marte|jupiter|saturno|urano|neptuno${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
