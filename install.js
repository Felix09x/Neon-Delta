// Web-App: startet den Service Worker (sw.js) und zeigt in den Settings den Knopf zum Installieren.
// Beides geht nur über http(s), nicht wenn man die index.html direkt öffnet.

let installPrompt = null; // Installations-Fenster des Browsers, sobald er es anbietet (Chrome, Edge, Samsung Internet)
const isInstalled = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isAppleDevice = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPads geben sich als Mac aus

function updateInstallButton() {
    const canInstall = !isInstalled && (installPrompt || (isAppleDevice && location.protocol === 'https:'));
    document.getElementById('install-btn').style.display = canInstall ? 'flex' : 'none';
}

async function installApp() {
    if (!installPrompt) { showToast("TAP SHARE, THEN 'ADD TO HOME SCREEN'!", 'info', 5000); return; } // Auf dem iPhone geht es nur von Hand
    const prompt = installPrompt; installPrompt = null; // Jedes Fenster darf nur einmal geöffnet werden
    prompt.prompt(); await prompt.userChoice; updateInstallButton();
}

window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; updateInstallButton(); });
window.addEventListener('appinstalled', () => { installPrompt = null; updateInstallButton(); showToast("APP INSTALLED!", 'success'); });

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(error => console.warn('Offline-Modus nicht verfügbar', error));
    // Bittet den Browser, den Spielstand nicht zu löschen, wenn der Speicher knapp wird
    if (isInstalled && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
updateInstallButton();
