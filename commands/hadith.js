/**
 * commands/hadith.js - Hadiths autênticos do Profeta ﷺ (colecção curada offline)
 *
 * Uso:
 *   !hadith            — hadith aleatório (árabe + português)
 *   !hadith <número>   — hadith pelo número da colecção
 *   !hadith lista      — mostra os temas disponíveis
 *
 * Cada hadith traz texto árabe, tradução portuguesa e fonte (Bukhari,
 * Muslim, etc.). A colecção vive no próprio comando — funciona sempre,
 * mesmo sem internet, e NÃO depende de APIs que podem ficar fora do ar.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const { footer, caixaMulti } = require('../lib/utils');

// Colecção curada de hadiths célebres e autênticos (árabe + tradução PT)
const HADITHS = [
    {
        tema: 'intenção',
        ar: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ',
        pt: 'As ações são julgadas pelas intenções.',
        fonte: 'Bukhari 1 / Muslim 1907',
        nota: 'Dito pelo Profeta ﷺ na primeira aya de Sahih al-Bukhari.',
    },
    {
        tema: 'religião',
        ar: 'الدِّينُ النَّصِيحَةُ',
        pt: 'A religião é sinceridade (bom conselho).',
        fonte: 'Muslim 55',
        nota: 'Perguntado a quem, respondeu: a Deus, ao Seu Livro, ao Seu Mensageiro e aos líderes e muçulmanos em geral.',
    },
    {
        tema: 'perdão',
        ar: 'لَا يُدْخِلُ الْجَنَّةَ مَنْ كَانَ فِي قَلْبِهِ مِثْقَالُ ذَرَّةٍ مِنْ كِبْرٍ',
        pt: 'Não entrará no Paraíso quem tiver no coração um átomo de orgulho.',
        fonte: 'Muslim 91',
        nota: 'O orgulho é recusar a verdade e desprezar as pessoas.',
    },
    {
        tema: 'irmãos',
        ar: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ',
        pt: 'Nenhum de vós crê de verdade enquanto não amar para o seu irmão o que ama para si mesmo.',
        fonte: 'Bukhari 13 / Muslim 45',
    },
    {
        tema: 'fala',
        ar: 'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ',
        pt: 'Quem crê em Deus e no Dia Final, que fale o bem ou que fique em silêncio.',
        fonte: 'Bukhari 6018 / Muslim 47',
    },
    {
        tema: 'caridade',
        ar: 'خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ',
        pt: 'A melhor das pessoas é a que mais beneficia as outras.',
        fonte: 'Mustadrak al-Hakim 246 (sahih)',
    },
    {
        tema: 'ciência',
        ar: 'مَنْ سَلَكَ طَرِيقًا يَطْلُبُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ طَرِيقًا إِلَى الْجَنَّةِ',
        pt: 'Quem trilha um caminho em busca de conhecimento, Deus facilita-lhe o caminho para o Paraíso.',
        fonte: 'Muslim 2699',
    },
    {
        tema: 'ódio',
        ar: 'الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ',
        pt: 'O muçulmano é aquele de cuja língua e mãos os outros muçulmanos estão seguros.',
        fonte: 'Bukhari 10 / Muslim 41',
    },
    {
        tema: 'paciência',
        ar: 'عَجَبًا لِأَمْرِ الْمُؤْمِنِ، إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ',
        pt: 'Maravilhosa é a situação do crente: tudo o que lhe acontece é para o seu bem.',
        fonte: 'Muslim 2999',
        nota: 'Se recebe um bem agradece; se é provado, tem paciência — e as duas são para o seu bem.',
    },
    {
        tema: 'pais',
        ar: 'رَضَا الرَّبِّ فِي رَضَا الْوَالِدِ، وَسَخَطُ الرَّبِّ فِي سَخَطِ الْوَالِدِ',
        pt: 'A satisfação do Senhor está na satisfação dos pais, e a ira do Senhor na ira dos pais.',
        fonte: 'Tirmidhi 1899 (sahih)',
    },
    {
        tema: 'limpeza',
        ar: 'الطُّهُورُ شَطْرُ الْإِيمَانِ',
        pt: 'A pureza é metade da fé.',
        fonte: 'Muslim 223',
    },
    {
        tema: 'sorria',
        ar: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ صَدَقَةٌ',
        pt: 'O teu sorriso na cara do teu irmão é caridade.',
        fonte: 'Tirmidhi 1956 (sahih)',
    },
    {
        tema: 'vizinhos',
        ar: 'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيُحْسِنْ إِلَى جَارِهِ',
        pt: 'Quem crê em Deus e no Dia Final, que seja bom com o seu vizinho.',
        fonte: 'Bukhari 6017 / Muslim 47',
    },
    {
        tema: 'orfanato',
        ar: 'أَنَا وَكَافِلُ الْيَتِيمِ فِي الْجَنَّةِ هَكَذَا',
        pt: 'Eu e quem cuida de um órfão estaremos assim no Paraíso (juntos).',
        fonte: 'Bukhari 6005',
    },
    {
        tema: 'palavra boa',
        ar: 'كَلِمَةٌ طَيِّبَةٌ صَدَقَةٌ',
        pt: 'Uma palavra boa é caridade.',
        fonte: 'Bukhari 2989',
    },
    {
        tema: 'oração',
        ar: 'أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ الصَّلَاةُ لِوَقْتِهَا',
        pt: 'A ação mais amada por Deus é a oração feita no seu tempo.',
        fonte: 'Bukhari 527 / Muslim 85',
    },
    {
        tema: 'confiança',
        ar: 'لَا إِيمَانَ لِمَنْ لَا أَمَانَةَ لَهُ، وَلَا دِينَ لِمَنْ لَا عَهْدَ لَهُ',
        pt: 'Não tem fé quem não tem confiança (honestidade), nem religião quem não cumpre o compromisso.',
        fonte: 'Ahmad 12574 (sahih)',
    },
    {
        tema: ' arrependimento',
        ar: 'كُلُّ ابْنِ آدَمَ خَطَّاءٌ، وَخَيْرُ الْخَطَّائِينَ التَّوَّابُونَ',
        pt: 'Todo filho de Adão erra; os melhores dos que erram são os que se arrependem.',
        fonte: 'Tirmidhi 2499 (sahih)',
    },
    {
        tema: 'trabalho',
        ar: 'مَا أَكَلَ أَحَدٌ طَعَامًا خَيْرًا مِنْ أَنْ يَأْكُلَ مِنْ عَمَلِ يَدِهِ',
        pt: 'Ninguém come alimento melhor do que o do trabalho das suas próprias mãos.',
        fonte: 'Bukhari 2072',
    },
    {
        tema: 'favor',
        ar: 'لَا يَشْكُرُ اللَّهَ مَنْ لَا يَشْكُرُ النَّاسَ',
        pt: 'Não agradece a Deus quem não agradece às pessoas.',
        fonte: 'Abu Dawud 4811 (sahih)',
    },
];

module.exports = {
    nome: "hadith",
    descricao: "Hadiths autênticos do Profeta ﷺ em árabe + português",
    categoria: "religiao",
    aliases: ["hadis", "hadiths", "hadithdoprofeta", "sunna", "sunnah"],
    exemplo: "!hadith",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const arg = (args[0] || '').toLowerCase();

        // ===== Lista de temas =====
        if (arg === 'lista' || arg === 'temas') {
            const linhas = HADITHS.map((h, i) => `${i + 1}. ${h.tema.trim()}`).join('\n');
            return sock.sendMessage(from, {
                text: `${caixaMulti(['📜 *COLECÇÃO DE HADITHS*', `(${HADITHS.length} hadiths)`])}\n\n${linhas}\n\n💡 Use !hadith <número> para ver um específico.${footer()}`
            }, { quoted: msg });
        }

        // ===== Hadith por número =====
        const num = parseInt(arg, 10);
        let h;
        if (Number.isFinite(num) && num >= 1 && num <= HADITHS.length) {
            h = HADITHS[num - 1];
        } else {
            h = HADITHS[Math.floor(Math.random() * HADITHS.length)];
        }

        const texto = `📜 *Hadith${h.tema ? ` — ${h.tema.trim()}` : ''}*\n\n` +
            `🕋 *Árabe:*\n${h.ar.trim()}\n\n` +
            `🇵🇹 *Português:*\n"${h.pt.trim()}"\n\n` +
            `📚 *Fonte:* ${h.fonte}${h.nota ? `\n💬 ${h.nota}` : ''}\n\n` +
            `ﷺ — que Deus o abençoe e conceda paz${footer()}`;
        return sock.sendMessage(from, { text: texto }, { quoted: msg });
    }
};
/* CarsaiBot - CarsaiDev */
