/**
 * commands/exemplo.js - Envia um modelo de comando para desenvolvedores
 *
 * Envia como DOCUMENTO (download) um arquivo .js pronto com a estrutura
 * oficial de um comando CarsaiBot. O dev pode editar e criar o seu
 * comando com !novocmd ou enviando o arquivo editado.
 *
 * Uso: !exemplo          -> baixa o modelo básico
 *      !exemplo avancado -> baixa modelo com validações extras
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');

const MODELO_BASICO = `/**
 * commands/MEUCOMANDO.js - Modelo básico de comando CarsaiBot
 *
 * Estrutura obrigatória:
 *   - nome:      nome do comando (sem prefixo)
 *   - descricao: texto curto que aparece no menu
 *   - categoria: categoria no menu (download, utilidades, voz, dev, ...)
 *   - executar:  função async (sock, msg, args, extra)
 *
 * Renomeie "meucomando" para o nome do seu comando e edite o resto!
 * Depois envie este arquivo por WhatsApp ao bot ou use !novocmd.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { footer } = require('../lib/utils');

module.exports = {
    nome: "meucomando",
    descricao: "Descrição do meu comando",
    categoria: "utilidades",
    aliases: ["mc"], // opcional: apelidos
    exemplo: "!meucomando <argumento>",

    executar: async (sock, msg, args, extra) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const userName = msg.pushName || 'Usuário';

        // extra = { readDB, saveDB, config, state, isOwner, isBotGroupAdmin }

        if (!args.length) {
            return sock.sendMessage(from, {
                text: "❓ *Como usar:* !meucomando <algum texto>" + footer()
            }, { quoted: msg });
        }

        const texto = args.join(' ');
        await sock.sendMessage(from, {
            text: \`✅ Olá \${userName}! Você escreveu: "\${texto}"\` + footer()
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
`;

const MODELO_AVANCADO = `/**
 * commands/MEUCOMANDO.js - Modelo avançado de comando CarsaiBot
 *
 * Demonstra: resposta a mídia, dono-only, verificação de grupo,
 * downloads de mídia e boas práticas de tratamento de erro.
 *
 * 🔧 CarsaiDev - CarsaiBot (cbot)
 */
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { footer } = require('../lib/utils');
const config = require('../configuration');

module.exports = {
    nome: "meucomando",
    descricao: "Comando avançado de exemplo",
    categoria: "dev",
    aliases: ["mc"],
    exemplo: "!meucomando [opção]",

    executar: async (sock, msg, args, extra) => {
        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const senderNumber = sender.split('@')[0];
        const isGroup = from.endsWith('@g.us');
        const ehDono = senderNumber === String(config.ownerNumber).replace(/[^0-9]/g, '');

        try {
            // Exemplo 1: restrito ao dono
            if (args[0] === 'admin') {
                if (!ehDono) {
                    return sock.sendMessage(from, {
                        text: "❌ Só o dono pode usar esta opção." + footer()
                    }, { quoted: msg });
                }
                return sock.sendMessage(from, {
                    text: "👑 Você é o dono! Tudo liberado." + footer()
                }, { quoted: msg });
            }

            // Exemplo 2: baixar mídia marcada na mensagem
            if (msg.message.imageMessage) {
                const buffer = await downloadMediaMessage(msg, 'buffer', {});
                // ... processe o buffer (ex: API, filtro, conversão)
                await sock.sendMessage(from, {
                    image: buffer,
                    caption: "🖼️ Imagem processada!" + footer()
                }, { quoted: msg });
                return;
            }

            // Exemplo 3: banco de dados simples (database/groups.json)
            const db = extra.readDB();
            const registros = db['dados-meucomando'] || { usos: 0 };
            registros.usos += 1;
            db['dados-meucomando'] = registros;
            extra.saveDB(db);

            await sock.sendMessage(from, {
                text: \`📊 Este comando foi usado \${registros.usos} vez(es).\` + footer()
            }, { quoted: msg });
        } catch (error) {
            await sock.sendMessage(from, {
                text: \`❌ Erro: \${error.message}\` + footer()
            }, { quoted: msg });
        }
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
`;

module.exports = {
    nome: "exemplo",
    descricao: "Baixa modelo de comando para devs (exemplo)",
    categoria: "dev",
    aliases: ["excmd", "modelocmd", "template"],
    exemplo: "!exemplo [basico|avancado]",
    executar: async (sock, msg, args) => {
        const from = msg.key.remoteJid;
        const tipo = (args[0] || 'basico').toLowerCase();

        const modelos = {
            basico: { codigo: MODELO_BASICO, nome: 'exemplo-comando-basico.js', desc: 'Modelo básico (estrutura mínima)' },
            avancado: { codigo: MODELO_AVANCADO, nome: 'exemplo-comando-avancado.js', desc: 'Modelo avançado (mídia, dono, DB)' }
        };

        const modelo = modelos[tipo] || modelos.basico;

        await sock.sendMessage(from, {
            document: Buffer.from(modelo.codigo, 'utf-8'),
            fileName: modelo.nome,
            mimetype: 'application/javascript',
            caption: `🧑‍💻 *Modelo de Comando CarsaiBot*\n\n📦 *Tipo:* ${modelo.desc}\n📄 *Arquivo:* ${modelo.nome}\n\n*Como usar:*\n1. Baixe este arquivo\n2. Renomeie MEUCOMANDO/meucomando para o nome desejado\n3. Edite a lógica do comando\n4. Envie de volta ao dono ou use !novocmd <nome> <código>\n\n📖 Documentação completa: github.com/carsaimz/carsaibot${footer()}`
        }, { quoted: msg });
    }
};
/* CarsaiBot - cbot - carsai - CarsaiDev */
