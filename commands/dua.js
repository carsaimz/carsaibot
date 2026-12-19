/**
 * commands/dua.js - Duas (súplicas) islâmicas para o dia-a-dia (coleção local)
 *
 * Uso:
 *   !dua           — dua do dia (rotação)
 *   !dua <n>       — dua pelo número
 *   !dua lista     — lista de temas
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');

const DUAS = [
    { tema: 'Acordar', arabe: 'Alhamdulillahil-lathee ahyanaa ba\'da maa amaatanaa wa ilayhin-nushoor.', pt: 'Louvado seja Allah que nos deu vida depois de nos ter dado a morte, e para Ele seremos ressuscitados.' },
    { tema: 'Antes de comer', arabe: 'Bismillahi wa \'ala barakatillah.', pt: 'Em nome de Allah e com a bênção de Allah.' },
    { tema: 'Depois de comer', arabe: 'Alhamdulillahil-lathee at\'amanaa wa saqanaa wa ja\'alanaa muslimeen.', pt: 'Louvado seja Allah que nos deu de comer e beber e nos fez muçulmanos.' },
    { tema: 'Sair de casa', arabe: 'Bismillah, tawakkaltu \'ala Allah, wa laa hawla wa laa quwwata illaa billah.', pt: 'Em nome de Allah, confio em Allah; não há poder nem força excepto em Allah.' },
    { tema: 'Entrar em casa', arabe: 'Bismillahi walajnaa, wa bismillahi kharajnaa, wa \'ala Rabbinaa tawakkalnaa.', pt: 'Em nome de Allah entramos, em nome de Allah saímos, e no nosso Senhor confiamos.' },
    { tema: 'Viagem', arabe: 'Subhaanal-lathee sakhkhara lanaa haadhaa wa maa kunnaa lahu muqrineen.', pt: 'Glória a Aquele que subjugou isto para nós; não o conseguiríamos por nós mesmos.' },
    { tema: 'Antes de dormir', arabe: 'Bismika Allahumma amootu wa ahyaa.', pt: 'Com o Teu nome, ó Allah, morro e vivo.' },
    { tema: 'Ansiedade', arabe: 'Allahumma innee a\'oodhu bika minal-hammi wal-hazan.', pt: 'Ó Allah, refugio-me em Ti da preocupação e da tristeza.' },
    { tema: 'Perdão', arabe: 'Astaghfirullahal-lathee laa ilaaha illaa Huwal-Hayyul-Qayyoom.', pt: 'Peço perdão a Allah, não há divindade excepto Ele, o Vivo, o Sustentador.' },
    { tema: 'Chuva', arabe: 'Allahumma sayyiban naafi\'aa.', pt: 'Ó Allah, (pedimos) chuva benéfica.' },
    { tema: 'Saúde', arabe: 'Allahumma \'aafinee fee badanee, Allahumma \'aafinee fee sam\'ee, Allahumma \'aafinee fee basaree.', pt: 'Ó Allah, concede-me saúde no corpo, no ouvido e na vista.' },
    { tema: 'Conhecimento', arabe: 'Rabbi zidnee \'ilmaa.', pt: 'Senhor, aumenta o meu conhecimento.' },
    { tema: 'Família', arabe: 'Rabbanaa hab lanaa min azwaajinaa wa dhurriyyaatinaa qurrata a\'yunin.', pt: 'Senhor, concede-nos das nossas esposas e filhos a alegria dos olhos.' },
    { tema: 'Dificuldade', arabe: 'Laa ilaaha illaa Anta, Subhaanaka, innee kuntu minadh-dhaalimeen.', pt: 'Não há divindade excepto Tu; Glorificado sejas; eu fui dos injustos.' },
    { tema: 'Gratidão', arabe: 'Alhamdulillah \'alaa kulli haal.', pt: 'Louvado seja Allah em todas as situações.' },
];

module.exports = {
    nome: 'dua',
    descricao: 'Duas (súplicas) islâmicas com árabe + tradução',
    categoria: 'religiao',
    aliases: ['suplica', 'adhkar'],
    exemplo: '!dua 3',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const sub = (args[0] || '').toLowerCase();

        if (sub === 'lista') {
            const lista = DUAS.map((d, i) => `${i + 1}. ${d.tema}`).join('\n');
            return sock.sendMessage(from, {
                text: `🤲 *Duas disponíveis (${DUAS.length}):*\n\n${lista}\n\n💡 Use: !dua <número>${footer()}`
            }, { quoted: msg });
        }

        const n = Number(sub);
        const idx = n ? n - 1 : Math.floor(Date.now() / 86400000) % DUAS.length;
        if (n && (!DUAS[idx])) {
            return sock.sendMessage(from, {
                text: `❌ Use um número de 1 a ${DUAS.length} ou *!dua lista*.${footer()}`
            }, { quoted: msg });
        }

        const d = DUAS[idx];
        await sock.sendMessage(from, {
            text: `🤲 *Dua: ${d.tema}*\n\n🗣️ _${d.arabe}_\n\n📖 ${d.pt}${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
