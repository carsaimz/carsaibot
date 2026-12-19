/**
 * commands/charadas.js - Charadas e enigmas (coleção local, ~40)
 *
 * Uso:
 *   !charada            — charada aleatória
 *   !charada resposta   — resposta à última charada enviada no chat
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer } = require('../lib/utils');
const { aleatorio } = require('../lib/api');

const CHARADAS = [
    { q: 'O que é, o que é: quanto mais seca, mais molhada fica?', a: 'A toalha' },
    { q: 'O que tem pescoço mas não tem cabeça?', a: 'A garrafa' },
    { q: 'O que é que tem dentes mas não morde?', a: 'O pente' },
    { q: 'O que sobe quando a chuva desce?', a: 'O guarda-chuva' },
    { q: 'Tenho cidades, mas não casas; montanhas, mas não árvores. O que sou?', a: 'O mapa' },
    { q: 'O que é que anda com os pés e não tem pés?', a: 'O relógio' },
    { q: 'O que é, o que é: nasce grande e morre pequeno?', a: 'O lápis' },
    { q: 'O que tem boca mas não fala?', a: 'O rio' },
    { q: 'O que é que fica maior quanto mais se tira?', a: 'O buraco' },
    { q: 'O que tem asas mas não voa?', a: 'A cadeira' },
    { q: 'O que é, o que é: corre sem ter pernas e sussurra sem ter boca?', a: 'O vento' },
    { q: 'O que serve para tudo e não se pode segurar?', a: 'O ar' },
    { q: 'O que é que se quebra ao falar?', a: 'O silêncio' },
    { q: 'O que tem chaves mas não abre portas?', a: 'O piano' },
    { q: 'O que é que tem capa mas não é herói?', a: 'O livro' },
    { q: 'O que cresce sem raiz e morre sem idade?', a: 'A sombra' },
    { q: 'O que é, o que é: entra na água e não se molha?', a: 'A luz' },
    { q: 'O que tem pernas mas não anda?', a: 'A mesa' },
    { q: 'O que é que quanto mais quente, mais fresco é?', a: 'O pão' },
    { q: 'O que é que tem um olho mas não vê?', a: 'A agulha' },
    { q: 'O que é que se encontra no meio do mar e não é peixe?', a: 'A letra M' },
    { q: 'O que é, o que é: se disseres o meu nome, deixo de existir?', a: 'O silêncio' },
    { q: 'O que é que nunca está atrás nem à frente, mas sempre ao lado?', a: 'O vizinho' },
    { q: 'O que é que tem folhas mas não é árvore?', a: 'O caderno' },
    { q: 'O que é que sobe escada acima e nunca desce?', a: 'A idade' },
    { q: 'O que é que quanto mais estuda, mais atrás fica?', a: 'O ombro' },
    { q: 'O que é que atravessa o vidro sem partir?', a: 'A luz' },
    { q: 'O que é que se pinta mas nunca fica bonito?', a: 'A cerca' },
    { q: 'O que é que anda pela estrada e tem dentes na cabeça?', a: 'O alho (na carreta)' },
    { q: 'O que é que tem centro mas não tem borda?', a: 'O círculo… de fome: o centro do prato' },
    { q: 'O que é que fala todas as línguas?', a: 'O eco' },
    { q: 'O que é que quanto mais trabalho, mais largo fica?', a: 'O sorriso' },
    { q: 'O que é que todo o mundo precisa e poucos guardam?', a: 'A palavra' },
    { q: 'O que é que vive no passado, presente e futuro ao mesmo tempo?', a: 'O relógio' },
    { q: 'O que é que se faz de manhã e desaparece à tarde?', a: 'O orvalho' },
    { q: 'O que é que tem pontas mas não é armamento?', a: 'A estrela' },
    { q: 'O que é que se ouve mas nunca se vê?', a: 'A voz' },
    { q: 'O que é que quando te corteja, corta-te também o tempo?', a: 'A fila' },
    { q: 'O que é que é cheio de buracos e ainda assim segura água?', a: 'A esponja' },
    { q: 'O que é que tem ovos sem ser galinha e botas sem ser soldado?', a: 'O chinelo (ovo do sapo)' },
];

// Guarda a última charada por chat para "resposta"
const ultima = new Map();

module.exports = {
    nome: 'charada',
    descricao: 'Charadas e enigmas (responde com !charada resposta)',
    categoria: 'diversao',
    aliases: ['charadas', 'enigma', 'riddle'],
    exemplo: '!charada',
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        if ((args[0] || '').toLowerCase() === 'resposta') {
            const anterior = ultima.get(from);
            if (!anterior) {
                return sock.sendMessage(from, {
                    text: `❌ Não há charada aberta neste chat. Peça uma com *!charada*.${footer()}`
                }, { quoted: msg });
            }
            ultima.delete(from);
            return sock.sendMessage(from, {
                text: `✅ *Resposta:* ${anterior.a}${footer()}`
            }, { quoted: msg });
        }

        const c = aleatorio(CHARADAS);
        ultima.set(from, c);
        await sock.sendMessage(from, {
            text: `🧩 *Charada*\n\n${c.q}\n\n💡 Responde com *!charada resposta* (ou pensa bem… 😄)${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - carsai - CarsaiDev */
