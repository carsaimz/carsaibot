/**
 * commands/cao.js - Fotos de cães (API pública: Dog CEO - dog.ceo)
 *
 * Uso: !cao [raça]   ex: !cao | !cao labrador | !cao husky
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

// Nomes em PT -> raças do dog.ceo (mapeamento básico)
const RACAS = {
    labrador: 'labrador', pastor: 'germanshepherd', 'pastor-alemao': 'germanshepherd',
    husky: 'husky', bulldog: 'bulldog/english', beagle: 'beagle', poodle: 'poodle/standard',
    rottweiler: 'rottweiler', dalmata: 'dalmatian', boxer: 'boxer', doberman: 'doberman',
    chihuahua: 'chihuahua', golden: 'retriever/golden', 'golden-retriever': 'retriever/golden',
    shiba: 'shiba', akita: 'akita', corgi: 'corgi/cardigan', pinscher: 'pinscher'
};

module.exports = {
    nome: "cao",
    descricao: "Recebe uma foto de cão (opcional: raça)",
    categoria: "diversao",
    aliases: ["dog", "cachorro", "cão", "auau"],
    exemplo: "!cao labrador",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        try {
            let url;
            if (args.length) {
                const raca = args.join('-').toLowerCase();
                const codigo = RACAS[raca] || raca;
                const resp = await axios.get(`https://dog.ceo/api/breed/${codigo}/images/random`, { timeout: 15000 });
                if (!resp.data?.message || resp.data.status !== 'success') {
                    return sock.sendMessage(from, {
                        text: `❌ Raça *"${args.join(' ')}"* não encontrada.\n💡 Tente: ${Object.keys(RACAS).slice(0, 10).join(', ')}...${footer()}`
                    }, { quoted: msg });
                }
                url = resp.data.message;
            } else {
                const resp = await axios.get('https://dog.ceo/api/breeds/image/random', { timeout: 15000 });
                url = resp.data?.message;
            }
            if (!url) throw new Error('sem resposta da API');

            const img = await axios.get(url, { responseType: 'arraybuffer', timeout: 20000 });
            await sock.sendMessage(from, {
                image: Buffer.from(img.data),
                caption: `🐕 *Au au!*${args.length ? ` (${args.join(' ')})` : ''}\n\n🛰️ Fonte: Dog CEO API${footer()}`
            }, { quoted: msg });
        } catch (error) {
            console.error('[CAO] Erro:', error.message);
            await sock.sendMessage(from, {
                text: `❌ Não consegui buscar um cãozinho agora: ${error.message}\n💡 Tente de novo em alguns segundos.${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
