const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const path = require('path');
const { app } = require('electron');

let sock;
let qr;

async function connectToWhatsApp(mainWindow) {
    const { state, saveCreds } = await useMultiFileAuthState(path.join(app.getPath('userData'), 'wa_auth'));

    sock = makeWASocket({
        auth: state,
        printQRInTerminal: false,
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr: newQr } = update;

        if (newQr) {
            qr = newQr;
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('whatsapp-qr', qr);
            }
        }

        if (connection === 'open') {
            qr = null;
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('whatsapp-status', 'connected');
            }
        } else if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error instanceof Boom)
                ? lastDisconnect.error.output.statusCode !== DisconnectReason.loggedOut
                : true;
            if (shouldReconnect) connectToWhatsApp(mainWindow);
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('whatsapp-status', 'disconnected');
            }
        }
    });

    sock.ev.on('creds.update', saveCreds);
}

const sendMessage = async (phone, message) => {
    if (!sock) return false;
    try {
        const jid = `${phone.replace('+', '')}@s.whatsapp.net`;
        await sock.sendMessage(jid, { text: message });
        return true;
    } catch (err) {
        console.error('WA Send Error:', err);
        return false;
    }
};

const getQR = () => qr;
const isConnected = () => sock && sock.user ? true : false;

module.exports = { connectToWhatsApp, sendMessage, getQR, isConnected };
