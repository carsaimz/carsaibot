/**
 * commands/cor.js - Informações de cores (API pública: TheColorAPI)
 *
 * Uso: !cor <hex|nome>   ex: !cor #25D366 | !cor verde | !cor FF5733
 *
 * Devolve nome, RGB, HSL e cor complementar. Sem chave de API.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const axios = require('axios');
const { footer } = require('../lib/utils');

const NOMES_PT = {
    red: 'Vermelho', green: 'Verde', blue: 'Azul', yellow: 'Amarelo', orange: 'Laranja',
    purple: 'Roxo', pink: 'Rosa', black: 'Preto', white: 'Branco', gray: 'Cinzento',
    grey: 'Cinzento', brown: 'Castanho', teal: 'Turquesa', navy: 'Azul-marinho',
    gold: 'Dourado', silver: 'Prateado', maroon: 'Bordô', cyan: 'Ciano', magenta: 'Magenta',
    turquoise: 'Turquesa', lavender: 'Lavanda', olive: 'Verde-oliva', coral: 'Coral',
    salmon: 'Salmão', beige: 'Bege', ivory: 'Marfim', cream: 'Creme', lime: 'Lima',
    indigo: 'Índigo', violet: 'Violeta', amber: 'Âmbar', chocolate: 'Chocolate',
    khaki: 'Caqui', plum: 'Ameixa', orchid: 'Orquídea', crimson: 'Carmesim', azure: 'Azul-celeste'
};

function traduzNome(nomeEn) {
    const base = String(nomeEn).toLowerCase().split(/[\s(]/)[0];
    return NOMES_PT[base] || nomeEn;
}

module.exports = {
    nome: "cor",
    descricao: "Informações de uma cor (hex ou nome, em inglês)",
    categoria: "utilidades",
    aliases: ["color", "cores", "hex"],
    exemplo: "!cor #25D366",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;

        const busca = (args[0] || '').replace('#', '').trim();
        if (!busca) {
            return sock.sendMessage(from, {
                text: `🎨 *Info de Cores*\n\n*Uso:* !cor <hex ou nome>\n\n*Exemplos:*\n• !cor #25D366\n• !cor FF5733\n• !cor teal\n• !cor crimson\n\n💡 Nome em inglês para melhores resultados.${footer()}`
            }, { quoted: msg });
        }

        try {
            const ehHex = /^[0-9a-fA-F]{6}$/.test(busca) || /^[0-9a-fA-F]{3}$/.test(busca);
            const url = ehHex
                ? `https://www.thecolorapi.com/id?hex=${busca}`
                : `https://www.thecolorapi.com/id?named=${encodeURIComponent(busca)}`;

            const resp = await axios.get(url, { timeout: 15000 });
            const d = resp.data;
            if (!d?.hex) throw new Error('cor não encontrada');

            const nome = traduzNome(d.name?.value || busca);
            const rgb = d.rgb?.value || '-';
            const hsl = d.hsl?.value || '-';
            const complementar = d.complement?.hex?.value || '-';
            const complementarNome = traduzNome(d.complement?.name?.value || '');
            const hex = d.hex?.value || `#${busca}`;

            const texto = `🎨 *COR: ${nome}*\n\n` +
                `🔣 *HEX:* ${hex}\n` +
                `🌈 *RGB:* ${rgb}\n` +
                `🔆 *HSL:* ${hsl}\n` +
                `↔️ *Complementar:* ${complementar} (${complementarNome})\n\n` +
                `🛰️ Fonte: TheColorAPI${footer()}`;

            await sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            const notFound = error.response?.status === 404;
            await sock.sendMessage(from, {
                text: notFound
                    ? `❌ Cor *"${args[0]}"* não reconhecida.\n💡 Use um HEX (ex: 25D366) ou nome em inglês (ex: teal).${footer()}`
                    : `❌ Erro ao consultar a cor: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
