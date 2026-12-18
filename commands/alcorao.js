/**
 * commands/alcorao.js - Alcorão em árabe e português (API pública: alquran.cloud)
 *
 * Uso:
 *   !alcorao                  — ajuda
 *   !alcorao 2:255            — Aya 255 da Surah 2 (árabe + tradução PT)
 *   !alcorao 2:255-257        — intervalo de ayas (máx. 5)
 *   !alcorao aleatorio        — aya aleatória (1-6236)
 *   !alcorao suras            — lista das 114 suras
 *   !alcorao fatiha           — texto completo da Surah Al-Fatiha (por nome)
 *
 * Tradução portuguesa: El-Hayek (Samir El-Hayek) via alquran.cloud — sem chave.
 *
 * 🔧 CarsaiDev - CarsaiBot
 */
const axios = require('axios');
const { footer, caixaMulti } = require('../lib/utils');

const EDICAO_PT = 'pt.elhayek';
const EDICAO_AR = 'ar';

// Nomes comuns de suras -> número (normalizados sem acentos)
const SURAS = {
    fatiha: 1, alfatihah: 1, abertura: 1,
    baqarah: 2, bacara: 2, vaca: 2,
    imran: 3, alimran: 3,
    nisa: 4, anisa: 4, mulheres: 4,
    maidah: 5, maida: 5, mesa: 5,
    anam: 6, gado: 6,
    araf: 7, alturas: 7,
    anfal: 8, espolios: 8,
    taubah: 9, arrependimento: 9,
    yunus: 10, jonas: 10,
    hud: 11,
    yusuf: 12, jose: 12,
    rad: 13, trovao: 13,
    ibrahim: 14, abraao: 14,
    hijr: 15, hijr_1: 15, rochedo: 15,
    nahl: 16, abelha: 16,
    isra: 17, viagemnoturna: 17,
    kahf: 18, caverna: 18,
    maryam: 19, maria: 19,
    taha: 20,
    anbiya: 21, profetas: 21,
    hajj: 22, peregrinacao: 22,
    muminoon: 23, crentes: 23,
    nur: 24, luz: 24,
    furqan: 25, criterio: 25,
    shuara: 26, poetas: 26,
    naml: 27, formiga: 27,
    qasas: 28, historias: 28,
    ankabut: 29, aranha: 29,
    rum: 30, romanos: 30,
    luqman: 31,
    sajdah: 32, prostracao: 32,
    ahzab: 33, aliados: 33,
    saba: 34, saba_1: 34,
    fatir: 35, criador: 35,
    yasin: 36, ya_sin: 36,
    saffat: 37, posturados: 37,
    sad: 38,
    zumar: 39, grupos: 39,
    ghafir: 40, perdoador: 40,
    fussilat: 41, detalhada: 41,
    shura: 42, consulta: 42,
    zukhruf: 43, ornamentos: 43,
    dukhan: 44, fumaca: 44,
    jathiyah: 45, ajoelhados: 45,
    ahqaf: 46, dunas: 46,
    muhammad: 47, maomet: 47,
    fath: 48, vitoria: 48,
    hujurat: 49, quartos: 49,
    qaf: 50,
    dhariyat: 51, ventos: 51,
    tur: 52, montanha: 52,
    najm: 53, estrela: 53,
    qamar: 54, lua: 54,
    rahman: 55, clemente: 55,
    waqiah: 56, evento: 56,
    hadid: 57, ferro: 57,
    mujadilah: 58, discussao: 58,
    hashr: 59, exilio: 59,
    mumtahanah: 60, examinada: 60,
    saf: 61, fileira: 61,
    jumuah: 62, sexta: 62,
    munafiqun: 63, hipocritas: 63,
    taghabun: 64, ganancia: 64,
    talaq: 65, divorcio: 65,
    tahrim: 66, proibicao: 66,
    mulk: 67, dominio: 67,
    qalam: 68, pena: 68,
    haqqah: 69, realidade: 69,
    maarij: 70, caminhos: 70,
    nuh: 71, noe: 71,
    jinn: 72,
    muzzammil: 73, acolado: 73,
    muddaththir: 74, envolto: 74,
    qiyamah: 75, ressurreicao: 75,
    insan: 76, homem: 76, dahr: 76,
    mursalat: 77, enviados: 77,
    naba: 78, noticia: 78,
    naziat: 79, arrancadores: 79, naziates: 79,
    abasa: 80, franziu: 80,
    takwir: 81, enrolamento: 81,
    infitar: 82, fenda: 82,
    mutaffifin: 83, fraudadores: 83,
    inshiqaq: 84, rasgao: 84,
    buruj: 85, constelacoes: 85,
    tariq: 86, visitante: 86,
    ala: 87, altissimo: 87, alaalto: 87,
    ghashiyah: 88, avassaladora: 88,
    fajr: 89, alvorada: 89,
    balad: 90, cidade: 90,
    shams: 91, sol: 91,
    layl: 92, noite: 92,
    duha: 93, manha: 93,
    sharh: 94, consolo: 94, inshirah: 94,
    tin: 95, figo: 95,
    alaq: 96, coagulo: 96, coagulo2: 96,
    qadr: 97, destino: 97,
    bayyinah: 98, evidencia: 98,
    zalzalah: 99, terremoto: 99,
    adiyat: 100, corredores: 100, adiyaates: 100,
    qariah: 101, cataclismo: 101, qariates: 101,
    takathur: 102, acumulacao: 102,
    asr: 103, tempo: 103, asrr: 103,
    humazah: 104, difamador: 104,
    fil: 105, elefante: 105,
    quraysh: 106, coraix: 106,
    maun: 107, utensilios: 107, maunn: 107,
    kawthar: 108, abundancia: 108,
    kafirun: 109, incredulos: 109,
    nasr: 110, socorro: 110,
    masad: 111, fibra: 111, tabbat: 111,
    ikhlas: 112, sinceridade: 112,
    falaq: 113, alvorecer: 113,
    nas: 114, humanidade: 114,
};

function normalizar(t) {
    return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['`\u2019]/g, '').trim();
}

async function buscarAya(numero) {
    const [pt, ar] = await Promise.all([
        axios.get(`https://api.alquran.cloud/v1/ayah/${numero}/${EDICAO_PT}`, { timeout: 20000 }),
        axios.get(`https://api.alquran.cloud/v1/ayah/${numero}/${EDICAO_AR}`, { timeout: 20000 }),
    ]);
    return { pt: pt.data?.data, ar: ar.data?.data };
}

function formatarAya(a) {
    if (!a?.pt) return null;
    const suraNome = a.pt.surah?.englishName || '';
    return `🕌 *Alcorão — ${suraNome} ${a.pt.surah?.number}:${a.pt.numberInSurah}*\n\n` +
        `🕋 *Árabe:*\n${(a.ar?.text || '').trim()}\n\n` +
        `🇵🇹 *Português (El-Hayek):*\n${String(a.pt.text || '').trim()}\n\n` +
        `📖 Surah ${a.pt.surah?.number} • Aya ${a.pt.numberInSurah} de ${a.pt.surah?.numberOfAyahs || '?'} • Juz ${a.pt.juz || '?'}`;
}

module.exports = {
    nome: "alcorao",
    descricao: "Ayas do Alcorão em árabe + português (alquran.cloud)",
    categoria: "religiao",
    aliases: ["alcorão", "quran", "corao", "corão", "aya", "ayah"],
    exemplo: "!alcorao 2:255",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const ref = (args[0] || '').toLowerCase();

        if (!ref) {
            return sock.sendMessage(from, {
                text: `🕌 *Alcorão Sagrado*\n\n*Uso:*\n• !alcorao <sura>:<aya> — ex: !alcorao 2:255\n• !alcorao <sura>:<a1>-<a2> — ex: !alcorao 2:255-257\n• !alcorao aleatorio — aya aleatória\n• !alcorao suras — lista das 114 suras\n• !alcorao <nome> — sura completa (ex: !alcorao fatiha)\n\n📚 Tradução: El-Hayek (PT) via alquran.cloud${footer()}`
            }, { quoted: msg });
        }

        try {
            // ===== Lista de suras =====
            if (ref === 'suras' || ref === 'surahs') {
                const resp = await axios.get('https://api.alquran.cloud/v1/surah', { timeout: 20000 });
                const lista = resp.data?.data || [];
                const linhas = lista.map(s => `${s.number}. ${s.englishName} (${s.ayahsNumber ?? s.numberOfAyahs ?? ''} ayas)`);
                const texto = `${caixaMulti(['📚 *AS 114 SURAS*'])}\n\n` + linhas.join('\n') + footer();
                return sock.sendMessage(from, { text: texto }, { quoted: msg });
            }

            // ===== Aya aleatória =====
            if (ref === 'aleatorio' || ref === 'random') {
                const numero = 1 + Math.floor(Math.random() * 6236);
                const a = await buscarAya(numero);
                const texto = formatarAya(a);
                if (!texto) throw new Error('Resposta vazia da API');
                return sock.sendMessage(from, { text: texto + footer() }, { quoted: msg });
            }

            // ===== Sura:sura-aya / intervalo =====
            const m = ref.match(/^(\d+):(\d+)(?:-(\d+))?$/);
            if (m) {
                const sura = Number(m[1]);
                const a1 = Number(m[2]);
                const a2 = m[3] ? Number(m[3]) : a1;
                if (sura < 1 || sura > 114) {
                    return sock.sendMessage(from, { text: `❌ Sura inválida (1-114).${footer()}` }, { quoted: msg });
                }
                if (a2 < a1 || a2 - a1 > 4) {
                    return sock.sendMessage(from, { text: `❌ Intervalo inválido (máximo de 5 ayas por consulta).${footer()}` }, { quoted: msg });
                }
                const ayas = [];
                for (let n = a1; n <= a2; n++) {
                    // Número global do aya: soma dos tamanhos das suras anteriores + n
                    const resp = await axios.get(`https://api.alquran.cloud/v1/ayah/${sura}:${n}/editions/quran-uthmani,${EDICAO_PT}`, { timeout: 20000 });
                    const edicoes = resp.data?.data || [];
                    const ar = edicoes.find(e => e.edition?.identifier === 'quran-uthmani');
                    const pt = edicoes.find(e => e.edition?.identifier === EDICAO_PT);
                    if (!pt) throw new Error('Aya não encontrada');
                    ayas.push({ pt, ar });
                }
                const primeira = ayas[0];
                const cab = `🕌 *Alcorão — ${primeira.pt.surah?.englishName} ${sura}:${a1}${m[3] ? `-${a2}` : ''}*\n\n`;
                const corpo = ayas.map(a =>
                    `🕋 ${String(a.ar?.text || '').trim()}\n\n🇵🇹 ${String(a.pt.text || '').trim()}\n`
                ).join('\n─────────────\n');
                return sock.sendMessage(from, { text: cab + corpo + footer() }, { quoted: msg });
            }

            // ===== Sura completa por nome =====
            const suraNum = SURAS[normalizar(ref)];
            if (!suraNum) {
                return sock.sendMessage(from, {
                    text: `❌ Referência não reconhecida.\n💡 Exemplos: !alcorao 2:255 • !alcorao aleatorio • !alcorao suras • !alcorao fatiha • !alcorao yasin${footer()}`
                }, { quoted: msg });
            }
            const resp = await axios.get(`https://api.alquran.cloud/v1/surah/${suraNum}/editions/quran-uthmani,${EDICAO_PT}`, { timeout: 25000 });
            const edicoes = resp.data?.data || [];
            const ptSura = edicoes.find(e => e.edition?.identifier === EDICAO_PT);
            const arSura = edicoes.find(e => e.edition?.identifier === 'quran-uthmani');
            if (!ptSura) throw new Error('Sura não encontrada');
            const total = ptSura.ayahs?.length || 0;
            if (total > 15) {
                return sock.sendMessage(from, {
                    text: `📖 *Surah ${ptSura.englishName}* (${ptSura.number}) tem ${total} ayas — muito grande para um único mensaje.\n\n💡 Pedaços:\n• !alcorao ${suraNum}:1-5\n• !alcorao ${suraNum}:6-10\n\n📚 ${ptSura.englishNameTranslation || ''}${footer()}`
                }, { quoted: msg });
            }
            const corpo = ptSura.ayahs.map((a, i) =>
                `*${a.numberInSurah}.* ${String(arSura?.ayahs?.[i]?.text || '').trim()}\n🇵🇹 ${String(a.text || '').trim()}\n`
            ).join('\n');
            const texto = `📖 *Surah ${ptSura.englishName}* — ${ptSura.englishNameTranslation || ''} (${ptSura.number})\n${ptSura.revelationType === 'Meccan' ? '🕌 Meca' : '🕌 Medina'} • ${total} ayas\n\n${corpo}${footer()}`;
            return sock.sendMessage(from, { text: texto }, { quoted: msg });
        } catch (error) {
            const nf = error.response?.status === 404;
            await sock.sendMessage(from, {
                text: nf
                    ? `❌ Aya/sura não encontrada. Verifique (1-114 suras; ayas até 6236 no total).${footer()}`
                    : `❌ Erro ao consultar o Alcorão: ${error.message}${footer()}`
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - CarsaiDev */
