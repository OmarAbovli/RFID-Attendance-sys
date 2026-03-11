const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const path = require('path');
const { app } = require('electron');
const fs = require('fs');

let sock;
let qr;

async function connectToWhatsApp(mainWindow) {
    const authPath = path.join(app.getPath('userData'), 'wa_auth');
    const { state, saveCreds } = await useMultiFileAuthState(authPath);

    const { version, isLatest } = await fetchLatestBaileysVersion();
    console.log(`Using WA version v${version.join('.')}, isLatest: ${isLatest}`);

    sock = makeWASocket({
        auth: state,
        version,
        printQRInTerminal: false,
        syncFullHistory: false,
        generateHighQualityLinkPreview: false,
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
            console.log('WhatsApp connected successfully!');
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('whatsapp-status', 'connected');
            }
        } else if (connection === 'close') {
            const statusCode = lastDisconnect.error instanceof Boom
                ? lastDisconnect.error.output.statusCode
                : null;

            // 401: Logged Out, 403: Forbidden, 405: Not Allowed/Failed Registration, 500: Bad Session
            const fatalAuthCodes = [DisconnectReason.loggedOut, 403, 405, 500];
            const shouldReconnect = !fatalAuthCodes.includes(statusCode);

            console.log(`WhatsApp connection closed. Status code: ${statusCode}. Reconnecting: ${shouldReconnect}`);

            if (shouldReconnect) {
                // Add delay to prevent spin-loop on repeated network errors
                setTimeout(() => connectToWhatsApp(mainWindow), 5000);
            } else {
                console.log('User logged out or session invalid. Need to scan QR again.');

                // Clear the socket state to prevent memory leaks from old instances
                if (sock) {
                    sock.ev.removeAllListeners();
                    sock = null;
                }
                qr = null;

                // clear wa_auth folder contents to force a fresh session
                try {
                    if (fs.existsSync(authPath)) {
                        fs.rmSync(authPath, { recursive: true, force: true });
                    }
                } catch (e) {
                    console.error('Failed to clear wa_auth directory:', e);
                }

                // Restart connection logic to get a fresh QR code
                setTimeout(() => connectToWhatsApp(mainWindow), 2000);
            }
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
const logoutWhatsApp = async () => {
    if (sock) {
        try {
            await sock.logout('User logged out from desktop settings');
        } catch (e) { }
    }
};

module.exports = { connectToWhatsApp, sendMessage, getQR, isConnected, logoutWhatsApp };
