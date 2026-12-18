const config = require('../configuration');

module.exports = {
nome: "fechar",
aliases: ["fechargrupo", "close", "closegroup"],
descricao: "Fecha o grupo apenas para administradores",
categoria: "grupos",
executar: async (sock, msg, commandArgs) => {
const fromJid = msg.key.remoteJid;
if (!fromJid.endsWith('@g.us')) return;

const groupMetadata = await sock.groupMetadata(fromJid);
const participants = groupMetadata.participants;
const sender = msg.key.participant || fromJid;
        
const admins = participants.filter(p => p.admin !== null).map(p => p.id);
const isAdmin = admins.includes(sender);
const isOwner = require('../lib/owners').isOwner(sender);
if (!isAdmin && !isOwner) {
return sock.sendMessage(fromJid, { text: "❌ Apenas administradores podem usar este comando." });
}

try {
await sock.groupSettingUpdate(fromJid, 'announcement');
await sock.sendMessage(fromJid, { text: "🔒 *Grupo fechado!* Apenas administradores podem enviar mensagens." });
} catch (e) {
await sock.sendMessage(fromJid, { text: "❌ Erro ao fechar grupo." });
}}};
/* CarsaiBot - cbot - carsai */
