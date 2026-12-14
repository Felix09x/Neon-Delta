// Spielstand: Nur diese Datei greift auf den localStorage zu. Alles andere benutzt save() und die Variablen hier.

// Alle Schlüssel im localStorage. Die 'neon_...'-Namen nie ändern, sonst verlieren Spieler ihren Spielstand!
const STORAGE_KEYS = {
    saveVersion: 'neon_save_version',
    classicHighscore: 'neon_delta_highscore',
    careerHighscore: 'neon_career_score',
    bestTimeAttack: 'neon_best_time_attack',
    currentElo: 'neon_delta_elo',
    bestElo: 'neon_best_elo',
    chips: 'neon_delta_chips',
    boughtDesigns: 'neon_bought_designs',
    trianglesPlaced: 'neon_delta_triangles_placed',
    quests: 'neon_quest_chains',
    streak: 'neon_delta_streak',
    bestStreak: 'neon_best_streak',
    lastPlayedDate: 'neon_last_played_date',
    tiktokUnlocked: 'neon_tiktok_unlocked',
    redPrinceUnlocked: 'neon_red_prince_unlocked',
    devModeUnlocked: 'neon_dev_unlocked',
    profile: 'neon_profile',
    friends: 'neon_friends',
    previousSave: 'neon_previous_save',
    selectedDesign: 'neon_selected_design',
    worldDesigns: 'neon_world_designs',
    whiteMode: 'neon_white_mode',
    wobblyMode: 'neon_wobbly_mode',
    soundEnabled: 'neon_sound_enabled',
    vibrationEnabled: 'neon_vibration_enabled'
};

// --- LESEN UND SPEICHERN ---
// Ein Tippfehler im Namen soll sofort auffallen, statt still etwas Falsches zu speichern
function getStorageKey(name) {
    if (!(name in STORAGE_KEYS)) throw new Error(`Unbekannter Speichername: ${name}`);
    return STORAGE_KEYS[name];
}

// Manche Browser sperren den localStorage (z. B. wenn Cookies blockiert sind). Dann läuft das Spiel ohne Speichern weiter.
function readText(name) {
    const key = getStorageKey(name);
    try { return localStorage.getItem(key); } catch (error) { return null; }
}

// Fehlende oder beschädigte Zahlen werden zu 0
function readNumber(name) { const value = parseFloat(readText(name)); return Number.isFinite(value) ? value : 0; }

// Schalter: defaultValue gilt, solange noch nichts gespeichert ist
function readFlag(name, defaultValue = false) { const text = readText(name); return text === null ? defaultValue : text === 'true'; }

// Listen und Objekte. Sind sie beschädigt, kommt null zurück, statt dass das Spiel abstürzt.
function readJson(name) { try { return JSON.parse(readText(name)); } catch (error) { return null; } }

// Speichert Zahlen, Texte, Schalter sowie Listen und Objekte
let savingLocked = false; // true, sobald ein Backup eingespielt wurde: Bis zum Neuladen darf nichts mehr überschrieben werden
function save(name, value) {
    if (savingLocked) return;
    const key = getStorageKey(name);
    const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
    try { localStorage.setItem(key, text); } catch (error) { console.warn(`Speichern nicht möglich: ${name}`, error); }
}

// --- VERSION DES SPIELSTANDS ---
// Ändert sich später das Format: SAVE_VERSION um 1 erhöhen und hier den passenden Umbau ergänzen, z. B.
//     2: () => save('chips', readNumber('chips') * 10)
// Jeder Umbau läuft bei jedem Spieler genau einmal, und zwar bevor der Spielstand geladen wird.
const SAVE_VERSION = 1;
const migrations = {
    // Version 1 ist das heutige Format. Ältere Spielstände ohne Versionsnummer passen schon dazu.
};

function migrateSave() {
    for (let version = readNumber('saveVersion') + 1; version <= SAVE_VERSION; version++) {
        if (migrations[version]) migrations[version]();
        save('saveVersion', version);
    }
}
migrateSave();

// --- BACKUP ---
// Alle gespeicherten Werte als Texte, so wie sie im localStorage stehen. previousSave bleibt draußen, sonst steckt ein Backup im Backup.
function exportSave() {
    const values = {};
    for (const name in STORAGE_KEYS) { const text = readText(name); if (name !== 'previousSave' && text !== null) values[name] = text; }
    return values;
}

// Ersetzt den ganzen Spielstand. Klappt das nicht komplett, bleibt der alte erhalten und es kommt false zurück.
// Unbekannte Namen werden ignoriert. Die Werte selbst prüft das Laden weiter unten, wie bei jedem Spielstart.
function importSave(values) {
    const names = Object.keys(STORAGE_KEYS).filter(name => name !== 'previousSave'); const current = exportSave();
    const write = entries => names.forEach(name => { if (typeof entries[name] === 'string') localStorage.setItem(STORAGE_KEYS[name], entries[name]); else localStorage.removeItem(STORAGE_KEYS[name]); });
    try { localStorage.setItem(STORAGE_KEYS.previousSave, JSON.stringify(current)); write(values); savingLocked = true; return true; }
    catch (error) { try { write(current); } catch (again) { console.warn('Spielstand konnte nicht zurückgesetzt werden', again); } return false; }
}

// --- SPIELSTAND LADEN ---
let classicHighscore = readNumber('classicHighscore');
let careerHighscore = readNumber('careerHighscore');
let currentElo = readNumber('currentElo');
let bestElo = readNumber('bestElo');
let playerChips = readNumber('chips');
let streakCount = readNumber('streak');
// Längste Streak aller Zeiten: Sie schaltet die Streak-Designs frei, damit diese nach einer Pause nicht wieder gesperrt sind.
// Bei alten Spielständen gibt es den Wert noch nicht, dann zählt die bisherige Streak.
let bestStreak = Math.max(streakCount, readNumber('bestStreak'));
let boughtDesigns = readJson('boughtDesigns'); if (!Array.isArray(boughtDesigns)) boughtDesigns = [];
let totalTrianglesPlaced = readNumber('trianglesPlaced');
let bestTimeAttack = readNumber('bestTimeAttack');

let questState = {
    triangles: { step: 0, progress: totalTrianglesPlaced },
    score: { step: 0, progress: 0 },
    time: { step: 0, progress: 0 },
    elo: { step: 0, progress: 0 }
};
const savedQuests = readJson('quests');
for (const chain in questState) {
    const saved = savedQuests && savedQuests[chain];
    if (saved && Number.isFinite(saved.step) && Number.isFinite(saved.progress)) questState[chain] = saved;
}

function saveQuests() { save('quests', questState); }

// --- TAGES-STREAK ---
// Datum als "2026-12-31", unabhängig von der Spracheinstellung des Geräts
function formatDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Alte Spielstände haben das Datum noch im Format des Geräts gespeichert (z. B. "31.12.2026"), deshalb beide Formate prüfen
function isSameDay(savedDate, date) {
    return savedDate === formatDateKey(date) || savedDate === date.toLocaleDateString();
}

// Zählt den heutigen Tag für die Streak. Mehrfaches Aufrufen am selben Tag ändert nichts.
function registerPlayDay() {
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    const lastPlayedDate = readText('lastPlayedDate');
    if (isSameDay(lastPlayedDate, today)) return;

    streakCount = isSameDay(lastPlayedDate, yesterday) ? streakCount + 1 : 1;
    bestStreak = Math.max(bestStreak, streakCount);
    save('streak', streakCount);
    save('bestStreak', bestStreak);
    save('lastPlayedDate', formatDateKey(today));
}

// Eine verpasste Streak wird erst beim nächsten Spielstart zurückgesetzt. Bis dahin hier schon 0 anzeigen.
function getCurrentStreak() {
    const today = new Date(); const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    const lastPlayedDate = readText('lastPlayedDate');
    return (isSameDay(lastPlayedDate, today) || isSameDay(lastPlayedDate, yesterday)) ? streakCount : 0;
}

// --- FREISCHALTUNGEN UND EINSTELLUNGEN ---
let tiktokUnlocked = readFlag('tiktokUnlocked');
let redPrinceUnlocked = readFlag('redPrinceUnlocked');
// Vom Admin-Code gesetzt (siehe secretCodes in ui.js)
let devModeUnlocked = readFlag('devModeUnlocked');

let whiteMode = readFlag('whiteMode');
let wobblyMode = readFlag('wobblyMode');
let soundEnabled = readFlag('soundEnabled', true); // Ohne gespeicherten Wert an
let vibrationEnabled = readFlag('vibrationEnabled', true);

// Zuletzt gewähltes Design wiederherstellen, aber nur wenn es (noch) freigeschaltet ist
const savedDesign = designs.find(design => design.id === readNumber('selectedDesign'));
let selectedDesign = savedDesign && checkUnlock(savedDesign) ? savedDesign.id : 1;

// Merkt sich für jede Welt das zuletzt gewählte Design, z. B. { neon: 1, terra: 33 }
let worldDesigns = readJson('worldDesigns');
if (!worldDesigns || typeof worldDesigns !== 'object' || Array.isArray(worldDesigns)) worldDesigns = {};
worldDesigns[getDesign().world] = selectedDesign;

function selectDesign(id) {
    selectedDesign = id; worldDesigns[getDesign().world] = id;
    save('selectedDesign', id); save('worldDesigns', worldDesigns);
}

// Wechselt zwischen Neon Delta und Terra Delta
function selectWorld(worldId) {
    const remembered = designs.find(design => design.id === worldDesigns[worldId] && design.world === worldId && checkUnlock(design));
    selectDesign(remembered ? remembered.id : worlds[worldId].defaultDesign);
}

// --- PROFIL UND FREUNDE ---
// Entfernt unsichtbare Zeichen und kürzt auf 14 Zeichen
function cleanName(value) { return [...String(value ?? '').replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, 14).join(''); }

// Freundescodes kommen von anderen Leuten. Deshalb wird jeder Wert geprüft, bevor das Spiel ihn benutzt. null = unbrauchbar.
function cleanPlayer(raw) {
    if (!raw || typeof raw.id !== 'string' || !/^[a-z0-9]{10}$/.test(raw.id) || typeof raw.name !== 'string' || !cleanName(raw.name)) return null;
    const player = { id: raw.id, name: cleanName(raw.name), avatar: designs.some(design => design.id === raw.avatar) ? raw.avatar : 1 };
    for (const field of ['currentElo', 'bestElo', 'classic', 'career', 'time', 'triangles', 'streak', 'updated']) {
        const value = raw[field]; if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1e9) return null;
        player[field] = field === 'time' ? value : Math.floor(value);
    }
    return player;
}

// Zufällige Kennung, damit ein neuer Code denselben Freund aktualisiert, statt ihn doppelt anzulegen
function createPlayerId() { return Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join(''); }

const savedProfile = readJson('profile') || {};
let profile = {
    id: /^[a-z0-9]{10}$/.test(savedProfile.id) ? savedProfile.id : createPlayerId(),
    name: cleanName(savedProfile.name), avatar: designs.some(design => design.id === savedProfile.avatar) ? savedProfile.avatar : selectedDesign
};
if (savedProfile.id !== profile.id) save('profile', profile);

const savedFriends = readJson('friends');
let friends = Array.isArray(savedFriends) ? savedFriends.map(cleanPlayer).filter(Boolean) : [];
