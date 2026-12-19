/**
 * commands/oracao.js - Orações para diferentes momentos (coleção local)
 *
 * Uso:
 *   !oracao            — oração do dia (rotação)
 *   !oracao <tema>     — oração por tema: manha, noite, familia, trabalho,
 *                        viagem, cura, gratidao, dificuldade, filhos, paz
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const ORACOES = {
    manha: `🕊️ *Oração da manhã*\n\nSenhor, obrigado por este novo dia.\nIlumina os meus passos, protege a minha família\ne que tudo o que eu fizer hoje sirva para o bem.\nAmém.`,
    noite: `🌙 *Oração da noite*\n\nAgradeço pelo dia que passou,\npelos cuidados que nem sempre vi.\nGuarda o meu sono e os que amo.\nAcorda-me com paz. Amém.`,
    familia: `👨‍👩‍👧‍👦 *Oração pela família*\n\nQue a nossa casa tenha paz,\nnossa mesa tenha pão e o nosso coração perdão.\nProtege os que estão longe\ne une os que estão perto. Amém.`,
    trabalho: `💼 *Oração pelo trabalho*\n\nAbençoa o trabalho das minhas mãos.\nQue eu faça com honestidade o que me cabe,\ne que a porta certa se abra a tempo. Amém.`,
    viagem: `🛣️ *Oração de viagem*\n\nGuarda todos os que vão na estrada,\ndá prudência ao condutor e serenidade aos passageiros.\nQue cheguemos bem e voltemos bem. Amém.`,
    cura: `💚 *Oração de cura*\n\nToca o corpo e a alma dos que sofrem.\nDá sabedoria aos que tratam,\nforça aos que cuidam e esperança a todos. Amém.`,
    gratidao: `🙏 *Oração de gratidão*\n\nObrigado pela vida, pelo alimento,\npela família e pelos amigos.\nObrigado até pelo que não entendo —\nsei que pode estar a trabalhar a meu favor. Amém.`,
    dificuldade: `🕯️ *Oração na dificuldade*\n\nEstou perante o que não consigo resolver sozinho.\nDá-me serenidade, sabedoria para agir\ne paciência para esperar.\nQue esta provação não me roube a fé. Amém.`,
    filhos: `🧒 *Oração pelos filhos*\n\nGuarda cada criança desta casa e desta comunidade.\nQue cresçam com saúde, estudo e bons caminhos.\nDá aos pais coragem e ternura. Amém.`,
    paz: `🤍 *Oração pela paz*\n\nOnde houver briga, que haja reconciliação.\nOnde houver medo, que haja coragem.\nOnde houver guerra, que haja paz. Amém.`,
    negócios: `📈 *Oração pelos negócios*\n\nAbençoa os meus clientes e parceiros.\nQue o meu lucro seja justo, o meu preço honesto\ne a minha palavra cumprida. Amém.`,
    estudo: `📚 *Oração pelo estudo*\n\nDá-me concentração, memória e discernimento.\nQue o que aprendo sirva para servir. Amém.`,
};

const TITULOS = Object.keys(ORACOES);

module.exports = {
    nome: 'oracao',
    descricao: 'Orações por tema (manhã, noite, família, cura…)',
    categoria: 'religiao',
    aliases: ['oração', 'prece', 'pray'],
    exemplo: '!oracao manha',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const tema = (args.join(' ') || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        if (!tema) {
            const dia = Math.floor(Date.now() / 86400000) % TITULOS.length;
            return sock.sendMessage(from, {
                text: `${ORACOES[TITULOS[dia]]}\n\n💡 Temas: ${TITULOS.join(', ')}${footer()}`
            }, { quoted: msg });
        }

        const chave = Object.keys(ORACOES).find(k => k === tema || k.includes(tema) || tema.includes(k));
        if (!chave) {
            return sock.sendMessage(from, {
                text: `❌ Tema não encontrado.\n💡 Temas disponíveis: ${TITULOS.join(', ')}${footer()}`
            }, { quoted: msg });
        }

        await sock.sendMessage(from, { text: `${ORACOES[chave]}${footer()}` }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
