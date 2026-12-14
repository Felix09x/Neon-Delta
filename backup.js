// Spielstand-Backup: Der ganze Spielstand wird zu einem Code, den man aufheben oder auf einem anderen Gerät einfügen kann.
// Gelesen und geschrieben wird in storage.js (exportSave, importSave), verpackt wird wie bei den Freundescodes (packCode, unpackCode).

async function shareBackup() {
    const code = packCode('DELTASAVE1', exportSave());
    const result = await shareText(`My ${getWorld().title} save: ${code}`);
    if (result === 'copied') showToast("BACKUP COPIED! KEEP IT SOMEWHERE SAFE.", 'success', 3000);
    if (result === 'failed') { document.getElementById('backup-input').value = code; resetRestoreButton(); showToast("COPY THE CODE FROM THE FIELD!", 'info', 4000); }
}

// Gibt den Inhalt eines Backups zurück oder null, wenn der Code fehlt oder beschädigt ist
function readBackup(message) {
    const values = unpackCode('DELTASAVE1', message);
    return values && typeof values === 'object' && !Array.isArray(values) && Object.values(values).every(value => typeof value === 'string') ? values : null;
}

// Das Einspielen ersetzt alles. Deshalb zeigt das erste Tippen nur, was im Backup steckt, erst das zweite spielt es ein.
function restoreBackup() {
    const button = document.getElementById('restore-btn'); const values = readBackup(document.getElementById('backup-input').value);
    if (!values) { resetRestoreButton(); showToast("THAT CODE DOESN'T WORK. COPY THE WHOLE MESSAGE!", 'error', 3000); return; }
    if (Number(values.saveVersion) > SAVE_VERSION) { showToast("THIS BACKUP NEEDS A NEWER VERSION OF THE GAME!", 'error', 3000); return; }
    if (button.dataset.confirm !== 'true') {
        const getNumber = name => (parseFloat(values[name]) || 0).toLocaleString(); const preview = document.getElementById('backup-preview');
        preview.textContent = `This backup has a Classic best of ${getNumber('classicHighscore')}, ${getNumber('currentElo')} Elo and ${getNumber('chips')} chips. It replaces your current save.`;
        preview.style.display = 'block'; button.dataset.confirm = 'true'; button.innerText = 'TAP AGAIN TO REPLACE'; return;
    }
    applySave(values, "SAVE RESTORED!");
}

// Holt den Spielstand zurück, der vor dem letzten Einspielen da war
function undoRestore() { const previous = readJson('previousSave'); if (previous) applySave(previous, "PREVIOUS SAVE IS BACK!"); }

// Danach wird neu geladen, damit alle Variablen und Menüs zum neuen Spielstand passen
function applySave(values, message) {
    if (!importSave(values)) { showToast("COULDN'T SAVE. YOUR CURRENT SAVE IS UNCHANGED.", 'error', 4000); return; }
    gameActive = false; document.body.inert = true; showToast(message, 'success'); setTimeout(() => location.reload(), 1000);
}

function resetRestoreButton() {
    const button = document.getElementById('restore-btn'); button.dataset.confirm = 'false'; button.innerText = 'RESTORE';
    document.getElementById('backup-preview').style.display = 'none';
}

function renderBackup() {
    document.getElementById('backup-input').value = ''; resetRestoreButton();
    document.getElementById('undo-restore-btn').style.display = readText('previousSave') ? 'block' : 'none';
}
