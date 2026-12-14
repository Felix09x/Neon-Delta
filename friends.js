// Profil und Freunde: eigener Name und Avatar, Freundescodes und der Vergleich.
// Es gibt keinen Server. Ein Freundescode ist ein Schnappschuss der eigenen Werte, den man z. B. per Messenger verschickt.

// Was verglichen wird. key ist der Name des Werts bei einem Spieler (siehe cleanPlayer in storage.js).
const COMPARE_STATS = [
    { key: 'currentElo', label: 'Ranked Elo' },
    { key: 'classic', label: 'Classic Best' },
    { key: 'career', label: 'Career Best' },
    { key: 'time', label: 'Time Attack', format: value => value.toFixed(1) + 's' },
    { key: 'streak', label: 'Best Streak', format: value => `${value} ${value === 1 ? 'day' : 'days'}` },
    { key: 'triangles', label: 'Triangles' }
];
const MAX_FRIENDS = 50;
let rankingKey = 'currentElo'; // Wonach die Rangliste gerade sortiert ist
let comparedFriendId = null;

function formatStat(stat, value) { return stat.format ? stat.format(value) : value.toLocaleString(); }

// Die eigenen Werte im selben Format wie bei Freunden
function getOwnPlayer() {
    return {
        id: profile.id, name: profile.name || 'You', avatar: profile.avatar, currentElo, bestElo, classic: classicHighscore, career: careerHighscore,
        time: Math.round(bestTimeAttack * 10) / 10, triangles: totalTrianglesPlaced, streak: bestStreak, updated: Math.floor(Date.now() / 60000)
    };
}

// --- CODES ZUM VERSCHICKEN ---
// Macht aus Daten einen Code zum Kopieren: <Art>-<Daten als Base64>-<Prüfzeichen>
function packCode(prefix, value) {
    const text = btoa(Array.from(new TextEncoder().encode(JSON.stringify(value)), byte => String.fromCharCode(byte)).join('')).replace(/=+$/, '');
    return `${prefix}-${text}-${hashCode(text).slice(0, 4)}`;
}

// Findet den Code auch mitten in einer Nachricht. Gibt null zurück, wenn er fehlt oder beschädigt ist.
function unpackCode(prefix, message) {
    const match = message.match(new RegExp(`${prefix}-([A-Za-z0-9+/]+)-([0-9a-f]{4})`));
    if (!match || hashCode(match[1]).slice(0, 4) !== match[2]) return null;
    try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(match[1]), char => char.charCodeAt(0)))); } catch (error) { return null; }
}

// Öffnet am Handy das Teilen-Menü, sonst wird kopiert. Ergebnis: 'shared', 'cancelled', 'copied' oder 'failed'
async function shareText(text) {
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { // Am PC ist Kopieren praktischer
        try { await navigator.share({ text }); return 'shared'; }
        catch (error) { if (error.name === 'AbortError') return 'cancelled'; } // Bei anderen Fehlern wird kopiert
    }
    return await copyText(text) ? 'copied' : 'failed';
}

// --- FREUNDESCODE ---
// Aufbau: DELTA1-<Werte als Base64>-<Prüfzeichen>. Die 1 ist die Version, falls sich das Format später ändert.
// Die Prüfzeichen erkennen unvollständig kopierte Codes. Gegen Schummeln helfen sie nicht, dafür bräuchte man einen Server.
const CODE_FIELDS = ['id', 'name', 'avatar', 'currentElo', 'bestElo', 'classic', 'career', 'time', 'triangles', 'streak', 'updated'];

function createFriendCode() { const player = getOwnPlayer(); return packCode('DELTA1', CODE_FIELDS.map(field => player[field])); }

function readFriendCode(message) {
    const values = unpackCode('DELTA1', message);
    return Array.isArray(values) ? cleanPlayer(Object.fromEntries(CODE_FIELDS.map((field, i) => [field, values[i]]))) : null;
}

function copyText(text) {
    // Älterer Weg für Browser, die navigator.clipboard nicht erlauben (z. B. wenn die Datei direkt geöffnet wurde)
    const copyWithField = () => {
        const field = document.createElement('textarea'); field.value = text; field.style.position = 'fixed'; field.style.opacity = '0';
        document.body.append(field); field.select(); const worked = document.execCommand('copy'); field.remove(); return worked;
    };
    if (!navigator.clipboard) return Promise.resolve(copyWithField());
    return navigator.clipboard.writeText(text).then(() => true, copyWithField);
}

async function shareFriendCode() {
    if (!profile.name) { showToast("CHOOSE A NAME FIRST!", 'error'); switchSettingsView('profile'); document.getElementById('profile-name').focus(); return; }
    const code = createFriendCode(); const result = await shareText(`Add me in ${getWorld().title}! My friend code: ${code}`);
    if (result === 'copied') showToast("CODE COPIED! SEND IT TO A FRIEND.", 'success');
    if (result === 'failed') { switchSettingsView('friends'); document.getElementById('friend-code-input').value = code; showToast("COPY THE CODE FROM THE FIELD!", 'info', 4000); }
}

function addFriend() {
    const input = document.getElementById('friend-code-input'); const friend = readFriendCode(input.value);
    if (!friend) { showToast("THAT CODE DOESN'T WORK. COPY THE WHOLE MESSAGE!", 'error', 3000); return; }
    if (friend.id === profile.id) { showToast("THAT'S YOUR OWN CODE!", 'error'); return; }
    const index = friends.findIndex(other => other.id === friend.id);
    if (index === -1 && friends.length >= MAX_FRIENDS) { showToast("YOUR FRIENDS LIST IS FULL!", 'error'); return; }
    if (index !== -1 && friends[index].updated > friend.updated) { showToast("YOU ALREADY HAVE A NEWER CODE!", 'info'); return; }
    if (index === -1) friends.push(friend); else friends[index] = friend;
    save('friends', friends); input.value = ''; renderFriends();
    showToast(index === -1 ? `${friend.name} ADDED!` : `${friend.name} UPDATED!`, 'success');
}

// Erst beim zweiten Tippen wird wirklich entfernt
function removeFriend(button) {
    if (button.dataset.confirm !== 'true') { button.dataset.confirm = 'true'; button.innerText = 'TAP AGAIN TO REMOVE'; return; }
    friends = friends.filter(friend => friend.id !== comparedFriendId); save('friends', friends); switchSettingsView('friends');
}

// --- PROFIL ---
// Avatar = ein Design als Kachel. Namen immer mit textContent einsetzen, nie mit innerHTML: Sie kommen von anderen Spielern.
function createAvatar(designId) {
    const design = designs.find(entry => entry.id === designId) || designs[0]; const avatar = document.createElement('canvas');
    avatar.className = 'avatar'; avatar.style.background = design.background; avatar.dataset.design = design.id; return avatar;
}

// Malen geht erst, wenn die Avatare auf der Seite sind und ihre Größe feststeht
function drawAvatars(container) {
    container.querySelectorAll('.avatar').forEach(avatar => drawPreview(avatar, designs.find(design => design.id === Number(avatar.dataset.design)), 12, avatar.clientWidth * 0.36));
}

function renderProfile() {
    document.getElementById('profile-name').value = profile.name;
    document.getElementById('profile-avatar').replaceChildren(createAvatar(profile.avatar));
    document.getElementById('avatar-choices').replaceChildren(...designs.filter(checkUnlock).map(design => {
        const button = document.createElement('button'); button.setAttribute('aria-label', design.name); button.setAttribute('aria-pressed', design.id === profile.avatar);
        button.append(createAvatar(design.id)); button.onclick = () => chooseAvatar(design.id); return button;
    }));
    drawAvatars(document.getElementById('settings-profile-view')); renderStatsMenu();
}

function chooseAvatar(designId) {
    profile.avatar = designId; save('profile', profile);
    document.getElementById('profile-avatar').replaceChildren(createAvatar(designId)); drawAvatars(document.getElementById('profile-avatar'));
    document.querySelectorAll('#avatar-choices button').forEach(button => button.setAttribute('aria-pressed', Number(button.firstChild.dataset.design) === designId));
}

function changeName(value) { profile.name = cleanName(value); save('profile', profile); document.getElementById('profile-row-name').textContent = profile.name; }

// --- RANGLISTE UND VERGLEICH ---
function createText(tag, className, text) { const element = document.createElement(tag); element.className = className; element.textContent = text; return element; }

function renderFriends() {
    document.getElementById('ranking-tabs').replaceChildren(...COMPARE_STATS.slice(0, 4).map(stat => {
        const button = createText('button', 'mode-btn' + (stat.key === rankingKey ? ' active' : ''), stat.label);
        button.onclick = () => { rankingKey = stat.key; renderFriends(); }; return button;
    }));
    const stat = COMPARE_STATS.find(entry => entry.key === rankingKey); const players = [getOwnPlayer(), ...friends].sort((a, b) => b[rankingKey] - a[rankingKey]);
    const list = document.getElementById('friends-list');
    list.replaceChildren(...players.map(player => {
        const isMe = player.id === profile.id; const row = document.createElement(isMe ? 'div' : 'button'); row.className = 'friend-row' + (isMe ? ' me' : '');
        const rank = 1 + players.filter(other => other[rankingKey] > player[rankingKey]).length; // Gleiche Werte teilen sich den Platz
        row.append(createText('span', 'friend-rank', rank), createAvatar(player.avatar), createText('span', 'friend-name', isMe && profile.name ? `${player.name} (you)` : player.name), createText('strong', '', formatStat(stat, player[rankingKey])));
        if (!isMe) row.onclick = () => { comparedFriendId = player.id; switchSettingsView('compare'); };
        return row;
    }));
    drawAvatars(list); document.getElementById('friends-empty').style.display = friends.length === 0 ? 'block' : 'none';
}

function renderCompare() {
    const friend = friends.find(entry => entry.id === comparedFriendId); if (!friend) { switchSettingsView('friends'); return; }
    const me = getOwnPlayer(); const head = document.getElementById('compare-head');
    const createPerson = player => { const person = document.createElement('div'); person.append(createAvatar(player.avatar), createText('strong', '', player.name)); return person; };
    const wins = COMPARE_STATS.filter(stat => me[stat.key] > friend[stat.key]).length, losses = COMPARE_STATS.filter(stat => me[stat.key] < friend[stat.key]).length;
    head.replaceChildren(createPerson(me), createText('span', 'compare-result', `${wins} : ${losses}`), createPerson(friend)); drawAvatars(head);

    document.getElementById('compare-list').replaceChildren(...COMPARE_STATS.map(stat => {
        const mine = me[stat.key], theirs = friend[stat.key]; const row = document.createElement('div'); row.className = 'compare-row';
        const values = document.createElement('div'); values.className = 'compare-values';
        values.append(createText('strong', mine > theirs ? 'better' : '', formatStat(stat, mine)), createText('span', '', stat.label), createText('strong', theirs > mine ? 'better' : '', formatStat(stat, theirs)));
        const bar = document.createElement('div'); bar.className = 'compare-bar'; const share = document.createElement('div');
        share.style.width = `${mine + theirs > 0 ? mine / (mine + theirs) * 100 : 50}%`; bar.append(share); row.append(values, bar); return row;
    }));
    document.getElementById('compare-date').textContent = `${friend.name}'s stats from ${new Date(friend.updated * 60000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. Ask for a new code to update them.`;
    const button = document.getElementById('remove-friend-btn'); button.dataset.confirm = 'false'; button.innerText = 'REMOVE FRIEND';
}
