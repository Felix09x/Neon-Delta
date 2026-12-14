// Oberfläche: Menüs, Shop, Meldungen, Sounds und Vibration. Wird als Letztes geladen und startet das Spiel.

function updateMainUI() {
    const leftBtn = document.getElementById('action-btn-left');
    const scoreLabel = document.getElementById('score-label');
    const bestLabel = document.getElementById('best-label');
    const modeBadge = document.getElementById('mode-badge');

    if (mode === 'classic') {
        leftBtn.style.display = 'none'; scoreLabel.innerText = "SCORE:"; bestLabel.innerText = "BEST:";
        document.getElementById('highscore').innerText = classicHighscore.toLocaleString(); modeBadge.innerText = 'CLASSIC';
        document.getElementById('score').innerText = score.toLocaleString();
    } else if (mode === 'career') {
        setLeftButton(leftBtn, 'gem', 'Shop'); scoreLabel.innerText = "CHIPS:"; bestLabel.innerText = "ALLTIME:";
        document.getElementById('highscore').innerText = careerHighscore.toLocaleString(); modeBadge.innerText = 'CAREER';
        document.getElementById('score').innerText = playerChips.toLocaleString();
    } else if (mode === 'elo') {
        if (gameActive) eloChangeDuringGame = getEloChange(); // Zeigt live, was die Runde gerade bringen würde
        leftBtn.style.display = 'none'; scoreLabel.innerText = "ELO:"; bestLabel.innerText = "GAME:";
        document.getElementById('highscore').innerText = (eloChangeDuringGame >= 0 ? "+" : "") + eloChangeDuringGame; modeBadge.innerText = 'RANKED';
        document.getElementById('score').innerText = currentElo.toLocaleString();
    } else if (mode === 'training') {
        setLeftButton(leftBtn, 'bulb', 'Hint'); scoreLabel.innerText = "SCORE:"; bestLabel.innerText = "BEST:";
        document.getElementById('highscore').innerText = "---"; modeBadge.innerText = 'TRAINING';
        document.getElementById('score').innerText = score.toLocaleString();
    } else if (mode === 'time') {
        leftBtn.style.display = 'none'; scoreLabel.innerText = "TIME:"; bestLabel.innerText = "SCORE:";
        document.getElementById('highscore').innerText = score.toLocaleString();
        document.getElementById('score').innerText = Math.max(0, Math.ceil(timeRemaining)) + "s"; modeBadge.innerText = 'TIME ATTACK';
    }
    updateThemeClasses();
}

function setLeftButton(button, iconName, label) {
    if (button.dataset.current !== iconName) { button.dataset.current = iconName; button.innerHTML = icon(iconName); button.setAttribute('aria-label', label); }
    button.style.display = 'inline-flex';
}

function handleLeftBtn() { if (mode === 'career') openShop(); else if (mode === 'training') useHint(); }

function renderQuests() {
    const container = document.getElementById('quests-container');
    container.innerHTML = '';

    ['triangles', 'score', 'time', 'elo'].forEach(chain => {
        let state = questState[chain];
        let currentQuest = questDefinitions[chain][state.step];

        const box = document.createElement('div');
        box.className = 'quest-box';

        if (currentQuest) {
            let isDone = state.progress >= currentQuest.target;
            let percent = Math.min(100, (state.progress / currentQuest.target) * 100);

            const progressHtml = isDone
                ? `<button class="claim-btn" onclick="claimQuest('${chain}')">CLAIM</button>`
                : `<span>${Math.floor(state.progress)} / ${currentQuest.target}</span>`;

            box.innerHTML = `
                <div class="quest-head"><span>${currentQuest.title}</span><span class="quest-reward">+${currentQuest.reward} ${icon('gem')}</span></div>
                <div class="quest-body"><span>${currentQuest.desc}</span>${progressHtml}</div>
                <div class="quest-progress-bg"><div class="quest-progress-fill" style="width: ${percent}%"></div></div>
            `;
        } else {
            box.innerHTML = `<div class="quest-head"><span>Chain completed!</span>${icon('check')}</div><div class="quest-body"><span>You have finished all quests in this category.</span></div>`;
        }
        container.appendChild(box);
    });
}

function claimQuest(chain) {
    let state = questState[chain];
    let currentQuest = questDefinitions[chain][state.step];
    if (currentQuest && state.progress >= currentQuest.target) {
        playerChips += currentQuest.reward;

        // Fortschritt anpassen für nächste Stufe
        if(chain === 'triangles' || chain === 'elo') {
            state.progress -= currentQuest.target; // Überschuss mitnehmen
        } else {
            state.progress = 0; // Score und Zeit fangen wieder bei 0 an für neue Bestleistung
        }

        state.step++;
        save('chips', playerChips);
        saveQuests(); updateMainUI(); openShop();
    }
}

function openShop() {
    cancelDrag(); settingsScreen.style.display = 'none';
    document.getElementById('shop-chip-count').innerText = playerChips.toLocaleString();
    document.getElementById('shop-streak-count').innerText = `${getCurrentStreak()} ${getCurrentStreak() === 1 ? 'DAY' : 'DAYS'}`;
    renderQuests();

    document.getElementById('shop-menu').style.display = 'flex';
    const shopList = document.getElementById('shop-designs-list'); shopList.innerHTML = '';
    const lockedDesigns = designs.filter(design => design.type === 'shop' && !checkUnlock(design));
    lockedDesigns.forEach(design => {
        const item = document.createElement('div'); item.className = 'shop-item';
        item.innerHTML = `<canvas style="background: ${design.background}"></canvas><div><strong>${design.name}</strong><span>${worlds[design.world].title}</span></div>
            <button class="price-btn" onclick="buyDesignInShop(${design.id}, ${design.price})">${design.price} ${icon('gem')}</button>`;
        shopList.append(item); drawPreview(item.querySelector('canvas'), design, 12, 17);
    });
    if (lockedDesigns.length === 0) shopList.innerHTML = '<p class="empty-note">You own every design in the shop!</p>';
}

function closeShop() { document.getElementById('shop-menu').style.display = 'none'; }

// --- MELDUNGEN ---
// Zeigt oben kurz eine Meldung, ohne das Spiel anzuhalten. type: 'success', 'error' oder 'info'. duration 0 = bleibt stehen.
let toastTimeout;
function showToast(text, type, duration = 2000) {
    const toastEl = document.getElementById('toast'); clearTimeout(toastTimeout);
    toastEl.innerText = text; toastEl.className = `toast ${type} visible`;
    if (duration > 0) toastTimeout = setTimeout(hideToast, duration);
}

function hideToast() {
    clearTimeout(toastTimeout);
    if (isStrikeActive) showStrikeHint(); // Der Strike-Hinweis kommt nach anderen Meldungen zurück
    else document.getElementById('toast').classList.remove('visible');
}

function showStrikeHint() { showToast("TAP ANY FILLED BLOCK TO REMOVE IT!", 'info', 0); }

// --- SOUNDS ---
// Alle Töne werden mit Web Audio berechnet, es gibt keine Audiodateien.
let audioContext = null; let masterGain = null;

// Browser erlauben Ton erst nach einem Antippen. Deshalb wird er bei jeder Berührung gestartet bzw. nach einer Pause geweckt.
function unlockAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!soundEnabled || !AudioContextClass) return;
    if (!audioContext) {
        audioContext = new AudioContextClass();
        masterGain = audioContext.createGain(); masterGain.gain.value = 0.5; masterGain.connect(audioContext.destination);
    }
    if (audioContext.state !== 'running') audioContext.resume().catch(() => {});
}
['click', 'touchend'].forEach(eventName => window.addEventListener(eventName, unlockAudio, true));

// Spielt einen Ton. Frequenz in Hertz (höher = heller), Zeiten in Sekunden. endFrequency lässt den Ton dorthin gleiten.
function playTone({ frequency, endFrequency = frequency, delay = 0, duration = 0.2, type = 'sine', volume = 0.3 }) {
    if (!soundEnabled || !audioContext) return;
    const startTime = audioContext.currentTime + delay; const endTime = startTime + duration;
    const oscillator = audioContext.createOscillator(); const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime); oscillator.frequency.exponentialRampToValueAtTime(endFrequency, endTime);
    // Lautstärke schnell hoch und weich ausklingen lassen, sonst knackt es
    gain.gain.setValueAtTime(0.0001, startTime); gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.01); gain.gain.exponentialRampToValueAtTime(0.0001, endTime);
    oscillator.connect(gain); gain.connect(masterGain);
    oscillator.start(startTime); oscillator.stop(endTime);
}

function playPlaceSound() { const pitch = getWorld().soundPitch; playTone({ frequency: 320 * pitch, endFrequency: 160 * pitch, duration: 0.1, volume: 0.4 }); } // Terra klingt tiefer als Neon

// Aufsteigende Töne. Mehr Reihen auf einmal klingen höher, länger und ab 2 Reihen mit zweiter Stimme. Jede Combo-Stufe klingt ebenfalls höher.
function playClearSound(lineCount, combo = 1) {
    const level = Math.min(lineCount, 4); const comboSteps = Math.min(combo - 1, 5);
    const base = 440 * getWorld().soundPitch * Math.pow(2, (level - 1 + comboSteps) * 2 / 12); // 2 Halbtöne höher pro Reihe und pro Combo-Stufe
    [0, 4, 7, 12, 16, 19].slice(0, 2 + level).forEach((semitones, i) => {
        const frequency = base * Math.pow(2, semitones / 12);
        playTone({ frequency, delay: 0.05 + i * 0.07, duration: 0.25, type: 'triangle', volume: 0.3 });
        if (level >= 2) playTone({ frequency: frequency / 2, delay: 0.05 + i * 0.07, duration: 0.3, volume: 0.2 });
    });
}

function playPerfectClearSound() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((frequency, i) => playTone({ frequency, delay: 0.05 + i * 0.11, duration: 0.35, type: 'triangle', volume: 0.3 }));
}

function playGameOverSound() {
    [392, 330, 262, 196].forEach((frequency, i) => playTone({ frequency, endFrequency: frequency * 0.94, delay: 0.15 + i * 0.18, duration: 0.35, type: 'triangle', volume: 0.35 }));
}

// Stellt einen Schalter in den Settings auf an oder aus
function setSwitch(id, isOn) { document.getElementById(id).setAttribute('aria-checked', isOn); }

function updateSoundButton() { setSwitch('sound-btn', soundEnabled); document.getElementById('sound-icon').innerHTML = icon(soundEnabled ? 'soundOn' : 'soundOff'); }

function toggleSound() {
    soundEnabled = !soundEnabled; save('soundEnabled', soundEnabled); updateSoundButton();
    if (soundEnabled) { unlockAudio(); playClearSound(1); } // Kurze Hörprobe beim Einschalten
}

// --- VIBRATION ---
const vibrationSupported = 'vibrate' in navigator; // Safari auf dem iPhone kann das nicht

// pattern in Millisekunden: abwechselnd vibrieren, Pause, vibrieren, ...
function vibrate(pattern) { if (vibrationEnabled && vibrationSupported) navigator.vibrate(pattern); }

// Mehr Reihen auf einmal fühlen sich kräftiger an
function vibrateForClear(lineCount) {
    if (lineCount === 1) vibrate([35]);
    else if (lineCount === 2) vibrate([40, 40, 60]);
    else vibrate([50, 40, 90]);
}

function vibrateForPerfectClear() { vibrate([60, 50, 60, 50, 160]); }

function updateVibrationButton() {
    setSwitch('vibration-btn', vibrationEnabled);
    if (!vibrationSupported) document.getElementById('vibration-btn').style.display = 'none'; // Kein Schalter, der nichts bewirkt
}

function toggleVibration() {
    vibrationEnabled = !vibrationEnabled; save('vibrationEnabled', vibrationEnabled); updateVibrationButton();
    vibrateForClear(1); // Kurze Probe beim Einschalten
}

function buyItem(type, price) {
    // Vor dem Bezahlen prüfen, ob der Kauf überhaupt etwas bringt
    if (!gameActive) { showToast("START A GAME FIRST!", 'error'); return; }
    if (type === 'booster' && isBoosterActive) { showToast("BOOSTER ALREADY ACTIVE!", 'error'); return; }
    if (type === 'strike') {
        if (isStrikeActive) { showToast("STRIKE ALREADY ACTIVE!", 'error'); return; }
        if (!Object.values(grid).some(Boolean)) { showToast("NO BLOCKS TO REMOVE YET!", 'error'); return; }
    }
    if (playerChips >= price) {
        playerChips -= price; save('chips', playerChips); updateMainUI();
        document.getElementById('shop-chip-count').innerText = playerChips.toLocaleString();
        if (type === 'shuffle') { refillHand(); closeShop(); }
        else if (type === 'strike') { isStrikeActive = true; closeShop(); showStrikeHint(); }
        else if (type === 'booster') { isBoosterActive = true; closeShop(); showToast("SCORE BOOSTER ACTIVE (1.5x)!", 'success'); }
    } else { showToast("NOT ENOUGH CHIPS!", 'error'); }
}

function buyDesignInShop(id, price) {
    if (playerChips >= price) {
        playerChips -= price; boughtDesigns.push(id);
        save('chips', playerChips); save('boughtDesigns', boughtDesigns);
        showToast("DESIGN PURCHASED!", 'success'); openShop(); updateMainUI();
    } else { showToast("NOT ENOUGH CHIPS!", 'error'); }
}

function switchSettingsView(view) {
    ['main', 'designs', 'profile', 'friends', 'compare', 'backup'].forEach(v => {
        document.getElementById(`settings-${v}-view`).style.display = (v === view) ? 'flex' : 'none';
    });
    settingsScreen.scrollTop = 0;
    if (view === 'main') renderSettingsMenu();
    if (view === 'designs') renderSettingsMenu();
    if (view === 'profile') renderProfile();
    if (view === 'friends') renderFriends();
    if (view === 'compare') renderCompare();
    if (view === 'backup') renderBackup();
}

function renderStatsMenu() {
    document.getElementById('stats-current-elo').innerText = currentElo.toLocaleString();
    document.getElementById('stats-best-elo').innerText = bestElo.toLocaleString();
    document.getElementById('stats-career-score').innerText = careerHighscore.toLocaleString();
    document.getElementById('stats-triangles-count').innerText = totalTrianglesPlaced.toLocaleString();
    document.getElementById('stats-time-best').innerText = bestTimeAttack.toFixed(1) + "s";
}

// Text unter dem Vorschaubild: gewählt, frei oder was man zum Freischalten braucht
function getDesignStatus(design) {
    if (design.id === selectedDesign) return 'Selected';
    if (checkUnlock(design)) return 'Unlocked';
    if (design.type === 'elo') return `${icon('lock')} ${design.req.toLocaleString()} Elo`;
    if (design.type === 'shop') return `${design.price.toLocaleString()} ${icon('gem')}`;
    if (design.type === 'streak') return `${icon('flame')} ${design.req} day streak`;
    return `${icon('lock')} Secret code`;
}

// Sortiert nach Freischaltung (Elo, Shop, Streak, Code) und darin vom leichtesten zum schwersten
function getDesignsOfWorld(worldId) {
    const order = ['elo', 'shop', 'streak', 'secret'];
    return designs.filter(design => design.world === worldId).sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || (a.req ?? a.price ?? 0) - (b.req ?? b.price ?? 0));
}

function chooseDesign(design) {
    if (checkUnlock(design)) { selectDesign(design.id); updateThemeClasses(); renderSettingsMenu(); }
    else if (design.type === 'shop' && playerChips >= design.price) {
        playerChips -= design.price; boughtDesigns.push(design.id); save('chips', playerChips); save('boughtDesigns', boughtDesigns);
        showToast("DESIGN UNLOCKED!", 'success'); updateMainUI(); renderSettingsMenu();
    } else if (design.type === 'shop') showToast("NOT ENOUGH CHIPS!", 'error');
}

function renderSettingsMenu() {
    document.getElementById('current-design-name').innerText = getDesign().name;
    document.getElementById('profile-row-name').textContent = profile.name; document.getElementById('friends-row-count').textContent = friends.length || '';
    document.getElementById('career-score').innerText = careerHighscore.toLocaleString(); document.getElementById('settings-career-score-p').style.display = (mode === 'career') ? 'block' : 'none';
    if (document.getElementById('settings-designs-view').style.display === 'none') return; // Vorschaubilder nur malen, wenn man sie sieht

    const container = document.getElementById('design-container'); container.innerHTML = '';
    const worldDesignList = getDesignsOfWorld(getDesign().world);
    getWorld().themes.forEach(theme => {
        const heading = document.createElement('h3'); heading.textContent = theme; container.append(heading);
        worldDesignList.filter(design => design.theme === theme).forEach(design => {
            const button = document.createElement('button'); button.className = `design-btn ${checkUnlock(design) ? '' : 'locked'} ${design.id === selectedDesign ? 'selected' : ''}`;
            button.innerHTML = `<canvas style="background: ${design.background}"></canvas><span>${design.name}</span><span class="design-status">${getDesignStatus(design)}</span>`;
            button.onclick = () => chooseDesign(design); container.append(button);
            drawPreview(button.querySelector('canvas'), design, 26, 30);
        });
    });
}

// --- WELTEN ---
// Baut die Umschalter zwischen Neon und Terra (Startbildschirm und Design-Auswahl)
function renderWorldSwitches() {
    document.querySelectorAll('.world-switch').forEach(container => {
        container.innerHTML = Object.keys(worlds).map(id => `<button aria-pressed="${id === getDesign().world}" onclick="switchWorld('${id}')">${id.toUpperCase()}</button>`).join('');
    });
}

function switchWorld(worldId) { if (worldId !== getDesign().world) { selectWorld(worldId); updateThemeClasses(); renderSettingsMenu(); } }

function setMode(m) {
    if (m === mode) return; // Der laufende Modus startet nicht aus Versehen neu, dafür gibt es RESTART GAME
    mode = m; document.querySelectorAll('.mode-btn').forEach(b => { if (b.id === 'btn-' + m) b.classList.add('active'); else b.classList.remove('active'); });
    // Vor dem ersten Start nur den Modus merken, das Spiel beginnt erst mit START GAME
    if (startScreen.style.display === 'none') resetGame(); else updateMainUI();
    renderSettingsMenu();
}

function toggleWobblyMode() { wobblyMode = !wobblyMode; save('wobblyMode', wobblyMode); updateWobblyButton(); }

function updateWobblyButton() {
    setSwitch('btn-wobbly', wobblyMode);
}

let codeMessageTimeout;
// Geheimcodes stehen nur als Hash hier, damit man sie nicht direkt im Quelltext ablesen kann.
// Das ist kein echter Schutz: So kurze Codes findet man durch Ausprobieren.
const secretCodes = {
    '4c63c3db': { message: "SIX SEVEN UNLOCKED!", color: '#00ffcc', unlock: () => { tiktokUnlocked = true; save('tiktokUnlocked', true); } },
    'bd6b3183': { message: "RED PRINCE UNLOCKED!", color: '#ff0000', unlock: () => { redPrinceUnlocked = true; save('redPrinceUnlocked', true); } }
};

// FNV-1a: macht aus einem Text eine feste Zahl (als Hex-Text), aus der man den Text nicht direkt zurückrechnen kann
function hashCode(text) {
    let hash = 2166136261;
    for (const char of 'neon-delta:' + text) { hash ^= char.codePointAt(0); hash = Math.imul(hash, 16777619); }
    return (hash >>> 0).toString(16).padStart(8, '0');
}

function handleCodeVerification(val) {
    const msgEl = document.getElementById('code-success-msg'); clearTimeout(codeMessageTimeout);
    const secret = secretCodes[hashCode(val.trim().toLowerCase())];
    if (secret) {
        secret.unlock(); msgEl.innerText = secret.message; msgEl.style.color = secret.color; msgEl.style.display = 'block';
        document.getElementById('code-input').value = ''; renderSettingsMenu(); codeMessageTimeout = setTimeout(() => { msgEl.style.display = 'none'; }, 3000);
    } else if (val.length > 0) msgEl.style.display = 'none';
}

// Stellt Seite und Menüs auf das gewählte Design und seine Welt um
function updateThemeClasses() {
    const body = document.body; const design = getDesign(); const world = getWorld();
    const look = `${design.id} ${whiteMode}`; if (body.dataset.look === look) return; // Wird bei jedem Punktestand aufgerufen, meist ändert sich nichts
    body.dataset.look = look; body.dataset.world = design.world; body.classList.toggle('light-mode', isLightTheme());
    const background = whiteMode ? world.lightBackground : design.background;
    body.style.setProperty('--design-background', background); document.querySelector('meta[name="theme-color"]').content = background;
    document.title = world.title; document.getElementById('world-tagline').innerText = world.tagline;
    document.querySelectorAll('.world-title').forEach(element => { element.innerText = world.title; });
    renderWorldSwitches(); drawPreview(document.getElementById('start-emblem'), design, 27, 52);
}

function toggleSettings() { if (settingsScreen.style.display === 'none') { cancelDrag(); closeShop(); switchSettingsView('main'); renderSettingsMenu(); settingsScreen.style.display = 'flex'; } else { settingsScreen.style.display = 'none'; } }
function toggleTheme() { whiteMode = !whiteMode; save('whiteMode', whiteMode); updateThemeClasses(); setSwitch('theme-btn', whiteMode); }

// --- INITIALLADUNG ---
fillIcons(); setSwitch('theme-btn', whiteMode);
updateWobblyButton(); updateSoundButton(); updateVibrationButton(); updateThemeClasses(); initGrid(); refillHand(); render(); updateMainUI();
