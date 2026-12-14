// Spiellogik: Spielfeld, Teile, Ziehen, Punkte und das Zeichnen auf dem Canvas

let mode = 'classic';
let score = 0;

// In-game mechanics
let eloChangeDuringGame = 0; let timeOffset = 0; let gameActive = false; // gameActive = eine Runde läuft (auch wenn gerade ein Menü offen ist)
let hintTargetKeys = []; let isStrikeActive = false; let isBoosterActive = false;

let timeRemaining = 45; // Etwas verschärft für Time Attack
let lastTime = Date.now();
let timeAttackSurvival = 0;
let questSaveTimer = 0; // Sekunden seit dem letzten Speichern der Quests in Time Attack
let isCareerRecord = false; // Wurde in dieser Runde der Career-Rekord gebrochen?

// Solange ein Menü offen ist, steht die Uhr in Time Attack
function isMenuOpen() { return settingsScreen.style.display !== 'none' || document.getElementById('shop-menu').style.display !== 'none'; }

function saveTimeAttackProgress() {
    saveQuests();
    if (timeAttackSurvival > bestTimeAttack) { bestTimeAttack = timeAttackSurvival; save('bestTimeAttack', bestTimeAttack); }
}

// --- 50 QUEST KETTEN SYSTEM ---
const questDefinitions = {
    triangles: [], score: [], time: [], elo: []
};
for(let i = 1; i <= 15; i++) questDefinitions.triangles.push({ target: i * 200, reward: 100 + (i*20), title: `Architect ${i}`, desc: `Place a total of ${i*200} triangles.` });
for(let i = 1; i <= 15; i++) questDefinitions.score.push({ target: i * 1500, reward: 150 + (i*25), title: `Highroller ${i}`, desc: `Reach ${i*1500} points (Classic).` });
for(let i = 1; i <= 10; i++) questDefinitions.time.push({ target: 20 + (i*10), reward: 200 + (i*30), title: `Speed-Demon ${i}`, desc: `Survive ${20+(i*10)}s in Time Attack.` });
for(let i = 1; i <= 10; i++) questDefinitions.elo.push({ target: i * 3, reward: 120 + (i*i*10), title: `Climber ${i}`, desc: `Play ${i*3} Ranked Matches.` });

// --- 2. CORE GAME ENGINE ---
const canvas = document.getElementById('gameCanvas'); const ctx = canvas.getContext('2d'); const gameOverScreen = document.getElementById('game-over-screen'); const startScreen = document.getElementById('start-screen'); const settingsScreen = document.getElementById('settings-screen');
const SIZE = 8; const TRI_SIDE = 58; const TRI_HEIGHT = TRI_SIDE * Math.sqrt(3) / 2; const CANVAS_WIDTH = canvas.width; const START_Y = 85; const START_X = CANVAS_WIDTH / 2;

let grid = {}; let ALL_LINES = []; let hand = []; let activeDrag = null; let particles = []; let flashAlpha = 0; let perfectClearTextTimer = 0; let perfectClearPoints = 0;
let bgGrid = []; const BG_SPACING_X = 64; const BG_SPACING_Y = 55; let bgCols = Math.ceil(canvas.width / BG_SPACING_X) + 2; let bgRows = Math.ceil(canvas.height / BG_SPACING_Y) + 2;

for (let r = 0; r < bgRows; r++) { bgGrid[r] = []; for (let c = 0; c < bgCols; c++) { let x0 = (c - 1) * BG_SPACING_X + (r % 2 === 0 ? 0 : BG_SPACING_X / 2); let y0 = (r - 1) * BG_SPACING_Y; bgGrid[r][c] = { x0: x0, y0: y0, angle: Math.random() * Math.PI * 2, speed: 0.01 + Math.random() * 0.015, radius: 8 + Math.random() * 10, x: x0, y: y0 }; } }

function getNeonColor(offsetVal) { if (whiteMode) return `hsl(${(Date.now() / 30 + offsetVal) % 360}, 90%, 45%)`; return `hsl(${(Date.now() / 30 + offsetVal) % 360}, 100%, 60%)`; }

// --- COMBO & SCHWEBENDE TEXTE ---
let comboCount = 0; // Wie viele Züge hintereinander etwas abgeräumt haben
let floatingTexts = [];

function addFloatingText(text, x, y, { size = 34, color = '#ffffff', rise = 50, duration = 1000 } = {}) {
    floatingTexts.push({ text, x, y, size, color, rise, duration, startTime: performance.now() });
}

// Texte springen auf, steigen nach oben und verblassen. Gerechnet wird mit der Uhrzeit, damit es auf jedem Handy gleich schnell ist.
function drawFloatingTexts() {
    const now = performance.now();
    floatingTexts = floatingTexts.filter(item => now - item.startTime < item.duration);
    floatingTexts.forEach(item => {
        const progress = Math.max(0, (now - item.startTime) / item.duration); // 0 = Anfang, 1 = Ende
        let scale = 1;
        if (progress < 0.12) scale = 0.4 + (progress / 0.12) * 0.85; // Aufspringen bis 1.25
        else if (progress < 0.25) scale = 1.25 - ((progress - 0.12) / 0.13) * 0.25; // Zurückfedern auf 1
        ctx.save();
        ctx.globalAlpha = progress < 0.6 ? 1 : (1 - progress) / 0.4;
        ctx.translate(item.x, item.y - item.rise * progress); ctx.scale(scale, scale);
        ctx.font = `900 ${item.size}px ${getWorld().font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        // Dunkler Rand, damit der Text auf jedem Design lesbar ist
        ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(8, 9, 17, 0.85)'; ctx.strokeText(item.text, 0, 0);
        ctx.fillStyle = item.color; ctx.fillText(item.text, 0, 0);
        ctx.restore();
    });
}

// Zeigt ab der zweiten Combo-Stufe "COMBO x2" und die Punkte dort, wo abgeräumt wurde
function showClearTexts(points, cells, isPerfectClear) {
    if (comboCount >= 2) addFloatingText(`COMBO x${comboCount}`, CANVAS_WIDTH / 2, START_Y + 130, { size: Math.min(48 + comboCount * 4, 72), color: getWorld().comboText, rise: 20, duration: 1300 });
    if (isPerfectClear) return; // Dort steht schon "PERFECT CLEAR!" mit den Punkten
    const coords = cells.map(key => getTriangleCoords(...key.split(',').map(Number)));
    const x = coords.reduce((sum, c) => sum + c.x, 0) / coords.length; let y = coords.reduce((sum, c) => sum + c.y, 0) / coords.length;
    if (comboCount >= 2) y = Math.max(y, START_Y + 240); // Nicht über den Combo-Text schreiben
    addFloatingText(`+${points.toLocaleString()}`, x, y, { color: getWorld().pointsText });
}

class Particle {
    constructor(x, y, color) {
        this.x = x; this.y = y; this.color = color;
        this.size = Math.random() * 4 + 2;
        this.speedX = (Math.random() - 0.5) * 9; this.speedY = (Math.random() - 0.5) * 9;
        this.alpha = 1; this.decay = Math.random() * 0.015 + 0.012;
        this.shape = 'circle';

        const adjustStyle = particleStyles[getDesign().particleStyle]; if (adjustStyle) adjustStyle(this);
    }
    update(frameScale) { this.x += this.speedX * frameScale; this.y += this.speedY * frameScale; this.alpha = Math.max(0, this.alpha - this.decay * frameScale); }
    draw() {
        ctx.save(); ctx.globalAlpha = this.alpha;
        if (getDesign().particleGlow) { ctx.shadowBlur = 10; ctx.shadowColor = this.color; }
        ctx.fillStyle = this.color;

        if (this.shape === 'square') {
            ctx.fillRect(this.x - this.size, this.y - this.size, this.size * 2, this.size * 2);
        } else if (this.shape === 'star') {
            // Stern mit vier Zacken
            const inner = this.size * 0.4, outer = this.size * 1.7; ctx.beginPath();
            for (let i = 0; i < 8; i++) { const radius = i % 2 ? inner : outer; ctx.lineTo(this.x + Math.sin(i * Math.PI / 4) * radius, this.y - Math.cos(i * Math.PI / 4) * radius); }
            ctx.closePath(); ctx.fill();
        } else if (this.shape === 'leaf' || this.shape === 'flame') {
            ctx.beginPath(); ctx.ellipse(this.x, this.y, this.size, this.size * 1.5, Math.PI / 4, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }
}

// Ein Spruch nach dem anderen blendet unter dem Spielfeld ein und wieder aus
function drawQuote() {
    const seconds = Date.now() / 1000, duration = 7; const progress = (seconds % duration) / duration;
    ctx.save(); ctx.globalAlpha = Math.sin(progress * Math.PI) * 0.6; ctx.fillStyle = getWorldColor('quote'); ctx.font = '600 17px Segoe UI, Arial'; ctx.textAlign = 'center';
    ctx.fillText(memeQuotes[Math.floor(seconds / duration) % memeQuotes.length], CANVAS_WIDTH / 2, START_Y + SIZE * TRI_HEIGHT + 46); ctx.restore();
}

function getTriangleCoords(r, c) {
    const isUp = (c % 2 === 0); let x = START_X - (r * TRI_SIDE / 2) + (c * TRI_SIDE / 2); let y = START_Y + r * TRI_HEIGHT + TRI_HEIGHT / 2;
    const seedX = x, seedY = y; // Feste Position für Farbmuster, damit sie im Wobbly Mode nicht flackern
    if (wobblyMode && gameActive) { x += Math.sin(timeOffset + r * 0.6 + c * 0.4) * 5; y += Math.cos(timeOffset + r * 0.4 + c * 0.6) * 5; }
    return { x, y, isUp, seedX, seedY };
}

// Das Riesenteil (Nummer 99) füllt alle freien Plätze auf einmal
let megaOffsets = []; for (let r = 0; r < SIZE; r++) { for (let c = 0; c <= 2 * r; c++) { megaOffsets.push([r, c]); } } PIECES_DATA[99] = { parity: 'UP', offsets: megaOffsets };

function initGrid() {
    grid = {}; ALL_LINES = []; for (let r = 0; r < SIZE; r++) { for (let c = 0; c <= 2 * r; c++) { grid[`${r},${c}`] = false; } }
    let linesU = Array.from({length: SIZE}, () => []); let linesV = Array.from({length: SIZE}, () => []); let linesW = Array.from({length: SIZE}, () => []);
    for (let r = 0; r < SIZE; r++) { for (let c = 0; c <= 2 * r; c++) { let key = `${r},${c}`; let w = Math.floor(c / 2); let v = (c % 2 !== 0) ? (r - w - 1) : (r - w); linesU[r].push(key); if (linesV[v]) linesV[v].push(key); if (linesW[w]) linesW[w].push(key); } }
    ALL_LINES = [...linesU, ...linesV, ...linesW].filter(line => line.length >= 4);
}

function canPieceFitAnywhere(pieceData) {
    if (pieceData.id === 99) return true;
    for (let key in grid) { const [r, c] = key.split(',').map(Number); if (canPlacePiece(pieceData, r, c)) return true; } return false;
}

// Sucht freie Plätze, um die herum alles belegt ist. Dort passt nur noch ein Einzelstein.
function findLonelyGaps() {
    const gaps = { UP: false, DOWN: false };
    for (const key in grid) {
        if (grid[key]) continue;
        const [r, c] = key.split(',').map(Number); const isUp = c % 2 === 0;
        const neighbors = [`${r},${c - 1}`, `${r},${c + 1}`, isUp ? `${r + 1},${c + 1}` : `${r - 1},${c - 1}`];
        if (neighbors.every(neighbor => grid[neighbor] !== false)) gaps[isUp ? 'UP' : 'DOWN'] = true; // Außerhalb des Feldes zählt wie belegt
    }
    return gaps;
}

// Zieht eine zufällige Form. Formen mit höherem Gewicht kommen öfter.
function pickPieceId(candidates) {
    let ticket = Math.random() * candidates.reduce((sum, candidate) => sum + candidate.weight, 0);
    for (const candidate of candidates) { ticket -= candidate.weight; if (ticket < 0) return candidate.id; }
    return candidates[candidates.length - 1].id;
}

function refillHand() {
    hand = []; const gaps = findLonelyGaps();
    let candidates = PIECE_IDS.filter(id => canPieceFitAnywhere(PIECES_DATA[id])).map(id => {
        const { weight, offsets, parity } = PIECES_DATA[id];
        return { id, weight: offsets.length === 1 && gaps[parity] ? weight * GAP_HELP_FACTOR : weight };
    });
    if (candidates.length === 0) candidates = [{ id: 1, weight: 1 }, { id: 2, weight: 1 }];
    for (let i = 0; i < 3; i++) {
        const id = (Math.random() < 0.01) ? 99 : pickPieceId(candidates);
        hand.push({ id: id, ...PIECES_DATA[id], x: 110 + i * 190, y: 710, origX: 110 + i * 190, origY: 710, color: colorfulPool[Math.floor(Math.random() * colorfulPool.length)] });
    }
}

function updateScore(points) {
    if (isBoosterActive) points = Math.floor(points * 1.5); score += points;

    if (mode === 'classic') {
        if (score > classicHighscore) { classicHighscore = score; save('classicHighscore', classicHighscore); }
        questState.score.progress = Math.max(questState.score.progress, score); saveQuests();
    } else if (mode === 'career') {
        if (score > careerHighscore) { isCareerRecord = true; careerHighscore = score; save('careerHighscore', careerHighscore); }
        // 1 Chip pro 50 Punkte, gerechnet mit der ganzen Punktzahl: So verfällt kein Rest und es stimmt mit der Anzeige bei Game Over überein
        playerChips += Math.floor(score / 50) - Math.floor((score - points) / 50);
        save('chips', playerChips); // Sofort speichern, sonst gehen die Chips beim Schließen verloren
    }
    updateMainUI();
}

// Ecken eines Dreiecks: Spitze, rechts, links
function getCorners(x, y, isUp) {
    const direction = isUp ? 1 : -1;
    return [{ x, y: y - direction * TRI_HEIGHT / 2 }, { x: x + TRI_SIDE / 2, y: y + direction * TRI_HEIGHT / 2 }, { x: x - TRI_SIDE / 2, y: y + direction * TRI_HEIGHT / 2 }];
}

function traceTriangle(context, corners) {
    context.beginPath(); context.moveTo(corners[0].x, corners[0].y); context.lineTo(corners[1].x, corners[1].y); context.lineTo(corners[2].x, corners[2].y); context.closePath();
}

// Zeichnet ein gefülltes Dreieck im angegebenen Design. highlight ist eine Farbe, die das Design überdeckt (z. B. bei vollen Reihen).
function paintTile(context, design, { x, y, isUp, seedX = x, seedY = y, pieceColor = null, highlight = null }) {
    const corners = getCorners(x, y, isUp); const colorInfo = { x, y, seedX, seedY, pieceColor };
    const strokeColor = resolveColor(design.stroke, colorInfo); const useGlow = design.glow && !whiteMode;
    context.save(); traceTriangle(context, corners);
    if (useGlow) { context.shadowBlur = highlight ? 30 : (design.glowSize || 15); context.shadowColor = highlight || strokeColor; }
    context.fillStyle = highlight || (whiteMode && design.whiteFill) || resolveColor(design.fill, colorInfo); context.fill();
    if (design.surface && !highlight) {
        const shadowBlur = context.shadowBlur; context.shadowBlur = 0; // Nur der Rand soll leuchten, nicht das Muster
        const random = createSeededRandom(seedX * 31 + seedY * 17);
        design.surface.forEach(name => surfaces[name](context, corners, random, design, strokeColor)); traceTriangle(context, corners); context.shadowBlur = shadowBlur;
    }
    context.lineJoin = design.surface ? 'round' : 'miter'; context.lineWidth = design.lineWidth || 3; context.strokeStyle = strokeColor; context.stroke(); context.restore();
}

function drawTriangle(x, y, isUp, isFilled, isGhost = false, customColor = null, isGlowing = false, isHint = false, seedX = x, seedY = y) {
    const design = getDesign(); const ghost = getWorldColor('ghost'); const hint = getWorldColor('hint');
    if (isFilled) {
        const highlight = isHint ? `rgb(${hint})` : (isGlowing ? getWorldColor('highlight') : null);
        paintTile(ctx, design, { x, y, isUp, seedX, seedY, pieceColor: customColor, highlight }); return;
    }
    ctx.save(); traceTriangle(ctx, getCorners(x, y, isUp));
    if (isGhost) {
        const ghostAlpha = 0.25 + Math.sin(Date.now() / 80) * 0.08; ctx.fillStyle = `rgba(${ghost}, ${ghostAlpha})`; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = `rgb(${ghost})`; ctx.stroke();
    } else if (isGlowing || isHint) {
        const pulse = 0.4 + Math.sin(Date.now() / 60) * 0.15; ctx.fillStyle = `rgba(${isHint ? hint : ghost}, ${pulse})`; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = `rgb(${isHint ? hint : ghost})`; ctx.stroke();
    } else {
        ctx.fillStyle = design.emptyFill || getWorldColor('emptyFill'); ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = design.emptyStroke || getWorldColor('emptyStroke'); ctx.stroke();
    }
    ctx.restore();
}

// Zeichnet eine Form als kleines Vorschaubild, z. B. für die Design-Auswahl. side = Seitenlänge eines Dreiecks in Pixeln.
function drawPreview(previewCanvas, design, pieceId, side) {
    const context = previewCanvas.getContext('2d'); const piece = PIECES_DATA[pieceId]; const { cx, cy } = getPieceCenterOffsets(piece); const scale = side / TRI_SIDE;
    const density = Math.min(window.devicePixelRatio || 1, 3) < 2 ? 2 : Math.min(window.devicePixelRatio, 3); // Scharf auf Handy-Bildschirmen
    const width = previewCanvas.clientWidth || 90, height = previewCanvas.clientHeight || 70; previewCanvas.width = width * density; previewCanvas.height = height * density;
    context.scale(density, density); context.translate(width / 2, height / 2); context.scale(scale, scale); context.translate(-cx, -cy);
    piece.offsets.forEach(([row, place]) => paintTile(context, design, { x: (place - row) * TRI_SIDE / 2, y: row * TRI_HEIGHT, isUp: (place % 2 === 0) === (piece.parity === 'UP'), pieceColor: colorfulPool[1] }));
}

function drawGlassBox(x, y, w, h, r) {
    ctx.save(); ctx.fillStyle = getWorldColor('handFill'); ctx.strokeStyle = getWorldColor('handStroke');
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

function getPieceCenterOffsets(piece) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    piece.offsets.forEach(offset => {
        const dr = offset[0], dc = offset[1]; const lx = (dc - dr) * TRI_SIDE / 2, ly = dr * TRI_HEIGHT;
        if (lx < minX) minX = lx; if (lx > maxX) maxX = lx; if (ly < minY) minY = ly; if (ly > maxY) maxY = ly;
    });
    return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
}

function getLinesPreClearKeys(target) {
    let keys = new Set();
    if (target) {
        let tempGrid = { ...grid };
        if (activeDrag.piece.id === 99) { for (let k in tempGrid) tempGrid[k] = true; } else { activeDrag.piece.offsets.forEach(offset => { tempGrid[`${target.row + offset[0]},${target.col + offset[1]}`] = true; }); }
        ALL_LINES.forEach(line => { let complete = true; for (let key of line) { if (!tempGrid[key]) { complete = false; break; } } if (complete) { line.forEach(key => keys.add(key)); } });
    }
    return keys;
}

function render() {
    let now = Date.now(); let dt = (now - lastTime) / 1000; lastTime = now;
    // Im Hintergrund zeichnet der Browser keine Bilder. Die lange Lücke beim Zurückkommen darf nicht als Spielzeit zählen, deshalb höchstens 1 Sekunde pro Bild.
    dt = Math.min(Math.max(dt, 0), 1);
    // 1 = ein Bild bei 60 Hz. Handys mit 120 Hz zeichnen doppelt so oft, die Animationen sollen dort aber nicht doppelt so schnell sein.
    const frameScale = Math.min(dt * 60, 3);

    if (gameActive && mode === 'time' && !isMenuOpen()) {
        timeRemaining -= dt; timeAttackSurvival += dt;
        questState.time.progress = Math.max(questState.time.progress, timeAttackSurvival);
        // Speichern ist langsam: höchstens einmal pro Sekunde speichern statt in jedem Frame. Den Endstand speichert handleGameOver().
        questSaveTimer += dt;
        if (questSaveTimer >= 1) { questSaveTimer = 0; saveTimeAttackProgress(); }
        if (timeRemaining <= 0) { timeRemaining = 0; handleGameOver(); }
        document.getElementById('score').innerText = Math.ceil(timeRemaining) + "s";
    }

    timeOffset += 0.02 * frameScale; ctx.clearRect(0, 0, canvas.width, canvas.height);

    const design = getDesign(); const gridLines = getWorldColor('gridLines');
    for (let r = 0; r < bgRows - 1; r++) {
        for (let c = 0; c < bgCols - 1; c++) {
            let p1 = bgGrid[r][c]; let p2 = bgGrid[r][c+1]; let p3 = bgGrid[r+1][c]; let p4 = bgGrid[r+1][c+1];
            p1.angle += p1.speed * frameScale; p1.x = p1.x0 + Math.sin(p1.angle) * p1.radius; p1.y = p1.y0 + Math.cos(p1.angle) * p1.radius;
            ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = design.gridLines || gridLines;
            ctx.beginPath();
            if (r % 2 === 0) { ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p2.x, p2.y); ctx.lineTo(p4.x, p4.y); ctx.lineTo(p3.x, p3.y); ctx.closePath(); }
            else { ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p4.x, p4.y); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p4.x, p4.y); ctx.lineTo(p3.x, p3.y); ctx.closePath(); }
            ctx.stroke(); ctx.restore();
        }
    }

    if (design.backgroundQuotes) drawQuote();

    const dropTarget = (activeDrag && gameActive) ? findDropTarget() : null;
    const preClearKeys = getLinesPreClearKeys(dropTarget);

    for (let key in grid) {
        const [r, c] = key.split(',').map(Number); const coords = getTriangleCoords(r, c); let cellVal = grid[key]; let isGlowing = preClearKeys.has(key); let isHint = hintTargetKeys.includes(key);
        if (cellVal) { drawTriangle(coords.x, coords.y, coords.isUp, true, false, (design.usesPieceColors && typeof cellVal === 'string') ? cellVal : null, isGlowing, isHint, coords.seedX, coords.seedY); } else { drawTriangle(coords.x, coords.y, coords.isUp, false, false, null, isGlowing, isHint); }
    }

    ctx.save(); ctx.beginPath(); let pTop = getTriangleCoords(0, 0); let pLeft = getTriangleCoords(SIZE - 1, 0); let pRight = getTriangleCoords(SIZE - 1, (SIZE - 1) * 2);
    ctx.moveTo(pTop.x, pTop.y - TRI_HEIGHT/2 - 4); ctx.lineTo(pRight.x + TRI_SIDE/2 + 4, pRight.y + TRI_HEIGHT/2 + 2); ctx.lineTo(pLeft.x - TRI_SIDE/2 - 4, pLeft.y + TRI_HEIGHT/2 + 2);
    ctx.closePath(); ctx.lineWidth = 4.5; ctx.strokeStyle = design.border === 'neon' ? getNeonColor(0) : (design.border || getWorldColor('border'));
    ctx.stroke(); ctx.restore();

    if (dropTarget) activeDrag.piece.offsets.forEach(offset => { const coords = getTriangleCoords(dropTarget.row + offset[0], dropTarget.col + offset[1]); drawTriangle(coords.x, coords.y, coords.isUp, false, true); });

    hand.forEach((piece) => {
        if (activeDrag && activeDrag.piece === piece) return;
        drawGlassBox(piece.origX - 75, piece.origY - 75, 150, 150, 18);
        ctx.save(); const offsets = getPieceCenterOffsets(piece); let scaleFactor = (piece.id === 99) ? 0.13 : 0.45;
        ctx.translate(piece.x - offsets.cx * scaleFactor, piece.y - offsets.cy * scaleFactor); ctx.scale(scaleFactor, scaleFactor);
        piece.offsets.forEach(offset => { const lx = (offset[1] - offset[0]) * TRI_SIDE / 2, ly = offset[0] * TRI_HEIGHT; const isLocalUp = piece.parity === 'UP' ? (offset[1] % 2 === 0) : (offset[1] % 2 !== 0); drawTriangle(lx, ly, isLocalUp, true, false, design.usesPieceColors ? piece.color : null); });
        ctx.restore();
    });

    if (activeDrag && gameActive && !isStrikeActive) {
        ctx.save(); ctx.translate(activeDrag.x, activeDrag.y);
        activeDrag.piece.offsets.forEach(offset => { const lx = (offset[1] - offset[0]) * TRI_SIDE / 2, ly = offset[0] * TRI_HEIGHT; const isLocalUp = activeDrag.piece.parity === 'UP' ? (offset[1] % 2 === 0) : (offset[1] % 2 !== 0); drawTriangle(lx, ly, isLocalUp, true, false, design.usesPieceColors ? activeDrag.piece.color : null); });
        ctx.restore();
    }

    for (let i = particles.length - 1; i >= 0; i--) { particles[i].update(frameScale); particles[i].draw(); if (particles[i].alpha <= 0) particles.splice(i, 1); }
    if (flashAlpha > 0) { ctx.save(); ctx.globalAlpha = flashAlpha; ctx.fillStyle = getWorldColor('flash'); ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore(); flashAlpha -= 0.025 * frameScale; }
    if (perfectClearTextTimer > 0) { ctx.save(); ctx.font = `bold 36px ${getWorld().font}`; ctx.fillStyle = getWorldColor('perfectText'); ctx.textAlign = 'center'; if (getWorld().glow && !whiteMode) { ctx.shadowBlur = 20; ctx.shadowColor = getWorldColor('perfectText'); } ctx.fillText(`PERFECT CLEAR! +${perfectClearPoints.toLocaleString()}`, CANVAS_WIDTH / 2, START_Y + 200); ctx.restore(); perfectClearTextTimer -= frameScale; }
    drawFloatingTexts();

    requestAnimationFrame(render);
}

// Sucht das nächstgelegene Dreieck, das die Bedingung erfüllt (höchstens 45 Pixel entfernt)
function findNearestTriangle(mx, my, isAllowed) {
    let closest = null, minDist = 45;
    for (let key in grid) {
        const [r, c] = key.split(',').map(Number); const coords = getTriangleCoords(r, c); const dist = Math.hypot(mx - coords.x, my - coords.y);
        if (dist < minDist && isAllowed(r, c)) { minDist = dist; closest = { row: r, col: c }; }
    }
    return closest;
}

// Wo landet das gezogene Teil? Es rastet auf dem nächsten Platz ein, auf den es wirklich passt.
function findDropTarget() {
    const { piece, x, y } = activeDrag;
    if (piece.id === 99) {
        const isOverBoard = y > START_Y - 30 && y < START_Y + SIZE * TRI_HEIGHT + 50 && Math.abs(x - START_X) < (SIZE * TRI_SIDE) / 2 + 60;
        return isOverBoard ? { row: 0, col: 0 } : null;
    }
    return findNearestTriangle(x, y, (r, c) => canPlacePiece(piece, r, c));
}

function canPlacePiece(piece, startRow, startCol) {
    if (piece.id === 99) return startRow === 0 && startCol === 0;
    const targetIsUp = (startCol % 2 === 0), pieceIsUp = (piece.parity === 'UP'); if (targetIsUp !== pieceIsUp) return false;
    for (let offset of piece.offsets) { const key = `${startRow + offset[0]},${startCol + offset[1]}`; if (grid[key] === undefined || grid[key] !== false) return false; } return true;
}

function checkLinesAndClear() {
    let linesToClear = [], fullLinesCount = 0;
    ALL_LINES.forEach(line => { let complete = true; for (let key of line) { if (!grid[key]) { complete = false; break; } } if (complete) { fullLinesCount++; linesToClear.push(...line); } });

    if (linesToClear.length === 0) comboCount = 0; // Zug ohne Abräumen beendet die Combo
    else {
        comboCount++;
        const uniqueCells = [...new Set(linesToClear)];
        uniqueCells.forEach(key => {
            const [r, c] = key.split(',').map(Number); const coords = getTriangleCoords(r, c);
            const pieceColor = typeof grid[key] === 'string' ? grid[key] : null;
            const color = resolveColor(getDesign().particle, { ...coords, pieceColor }) || getNeonColor(coords.x + coords.y);
            for(let i = 0; i < 9; i++) particles.push(new Particle(coords.x, coords.y, color));
            grid[key] = false;
        });

        let comboPoints = 0;
        if (fullLinesCount === 1) { comboPoints = 100; }
        else if (fullLinesCount === 2) { comboPoints = 300; }
        else if (fullLinesCount === 3) { comboPoints = 600; }
        else if (fullLinesCount >= 4) { comboPoints = 1000; }
        const scoreBefore = score; updateScore(comboPoints); const pointsEarned = score - scoreBefore; // Mit Score Booster sind es mehr als comboPoints

        if (mode === 'time') { timeRemaining += fullLinesCount === 1 ? 3 : 5; } // Zeitmodus Clear Bonus

        let boardIsCompletelyEmpty = true;
        for (let key in grid) { if (grid[key] !== false) { boardIsCompletelyEmpty = false; break; } }

        if (boardIsCompletelyEmpty) { playPerfectClearSound(); vibrateForPerfectClear(); }
        else { playClearSound(fullLinesCount, comboCount); vibrateForClear(fullLinesCount); }
        showClearTexts(pointsEarned, uniqueCells, boardIsCompletelyEmpty);

        if (boardIsCompletelyEmpty) {
            const scoreBeforeBonus = score; updateScore(5000); perfectClearPoints = score - scoreBeforeBonus; flashAlpha = 0.8; perfectClearTextTimer = 120;
            if (mode === 'time') timeRemaining += 10; // Zeitmodus Perfect Clear Bonus
            document.getElementById('score-box-el').classList.add('pulse-celebrate'); setTimeout(() => document.getElementById('score-box-el').classList.remove('pulse-celebrate'), 1000);
        }
    }
}

function checkGameOver() {
    if (hand.length === 0) return false;
    for (let piece of hand) { if (piece.id === 99) return false; for (let key in grid) { const [r, c] = key.split(',').map(Number); if (canPlacePiece(piece, r, c)) return false; } } return true;
}

// Rechnet die Position von Maus oder Finger in Canvas-Koordinaten um
function getMousePos(point) { const rect = canvas.getBoundingClientRect(); return { x: (point.clientX - rect.left) * (canvas.width / rect.width), y: (point.clientY - rect.top) * (canvas.height / rect.height) }; }

// --- ZIEHEN ---
const TOUCH_GAP = 50; // Abstand zwischen Finger und Unterkante des Teils in Bildschirm-Pixeln

// Sucht in einer Touch-Liste den Finger, der gerade das Teil zieht
function findDragTouch(touchList) { return Array.from(touchList).find(touch => touch.identifier === activeDrag.touchId); }

function moveDragTo(pos) {
    const piece = activeDrag.piece; let x = pos.x; let y = pos.y - 75;
    if (activeDrag.touchId !== null && piece.id !== 99) {
        // Auf dem Handy das ganze Teil mittig über den Finger setzen, damit der Finger nichts verdeckt
        const lowestRow = Math.max(...piece.offsets.map(offset => offset[0]));
        const gap = TOUCH_GAP * (canvas.width / canvas.getBoundingClientRect().width);
        x = pos.x - getPieceCenterOffsets(piece).cx; y = pos.y - gap - (lowestRow + 0.5) * TRI_HEIGHT;
    }
    activeDrag.x = piece.x = x; activeDrag.y = piece.y = y;
}

// Legt das gezogene Teil zurück in die Hand
function cancelDrag() {
    if (!activeDrag) return;
    activeDrag.piece.x = activeDrag.piece.origX; activeDrag.piece.y = activeDrag.piece.origY; activeDrag = null;
}

function startDrag(e) {
    if (!gameActive || isMenuOpen() || isStrikeActive || e.button) return; // e.button: nur die linke Maustaste zieht
    if (activeDrag) {
        if (e.touches && activeDrag.touchId !== null && findDragTouch(e.touches)) return; // Ein zweiter Finger stört das Ziehen nicht
        cancelDrag();
    }
    const touch = e.changedTouches ? e.changedTouches[0] : null; const pos = getMousePos(touch || e);
    // Das ganze Kästchen (150 x 150) plus etwas Rand ist antippbar
    const index = hand.findIndex(piece => Math.abs(pos.x - piece.origX) < 95 && Math.abs(pos.y - piece.origY) < 90);
    if (index === -1) return;
    const piece = hand[index];
    activeDrag = { piece, index, x: piece.x, y: piece.y, touchId: touch ? touch.identifier : null };
    if (touch) moveDragTo(pos); // Teil sofort anheben, damit man sieht, dass man es hat
}

function doDrag(e) {
    if (!activeDrag || !gameActive) return;
    const point = e.touches ? findDragTouch(e.touches) : e;
    if (!point) return;
    e.preventDefault(); moveDragTo(getMousePos(point));
}

// Der Browser bricht die Berührung ab, z. B. bei einem Anruf
function handleTouchCancel(e) { if (activeDrag && findDragTouch(e.changedTouches)) cancelDrag(); }

function endDrag(e) {
    if (!activeDrag) return;
    if (e.changedTouches && !findDragTouch(e.changedTouches)) return; // Ein anderer Finger wurde losgelassen
    if (!gameActive) { cancelDrag(); return; }
    const target = findDropTarget();
    if (target) {
        let placedCount = activeDrag.piece.offsets.length;
        if (activeDrag.piece.id === 99) {
            placedCount = 0; // Das Riesenteil füllt nur die freien Plätze
            for (let key in grid) { if (grid[key] === false) placedCount++; grid[key] = getDesign().usesPieceColors ? activeDrag.piece.color : true; }
            updateScore(1000);
        } else {
            activeDrag.piece.offsets.forEach(offset => { grid[`${target.row + offset[0]},${target.col + offset[1]}`] = getDesign().usesPieceColors ? activeDrag.piece.color : true; });
            updateScore(placedCount * 10);
        }

        totalTrianglesPlaced += placedCount; questState.triangles.progress += placedCount;
        save('trianglesPlaced', totalTrianglesPlaced); saveQuests();

        if (mode === 'time') { timeRemaining += placedCount * 0.2; } // +0.2s pro Platziertes Dreieck

        hand.splice(activeDrag.index, 1); hintTargetKeys = [];
        playPlaceSound(); checkLinesAndClear(); if (hand.length === 0) refillHand();
        if (checkGameOver()) handleGameOver();
        activeDrag = null;
    } else cancelDrag();
}

canvas.addEventListener('click', (e) => {
    if (isStrikeActive && gameActive) {
        const pos = getMousePos(e); const target = findNearestTriangle(pos.x, pos.y, (r, c) => grid[`${r},${c}`]);
        if (target) {
            grid[`${target.row},${target.col}`] = false; isStrikeActive = false; hideToast(); // Die Statistik bleibt gleich: Das Dreieck wurde ja platziert
            for(let i=0; i<15; i++) particles.push(new Particle(pos.x, pos.y, '#ff0055'));
        }
    }
});

// Elo-Änderung für die aktuelle Punktzahl. Man kann nie mehr verlieren, als man hat.
function getEloChange() { return Math.max(Math.floor((score - 500) / 10), -currentElo) || 0; }

function calculateEloChange() {
    const delta = getEloChange(); eloChangeDuringGame = delta; currentElo += delta;
    if (currentElo > bestElo) { bestElo = currentElo; save('bestElo', bestElo); }
    save('currentElo', currentElo); updateMainUI(); return delta;
}

function handleGameOver() {
    playGameOverSound(); cancelDrag();
    gameActive = false; const msgEl = document.getElementById('game-over-stats'); const careerEl = document.getElementById('career-earned-msg'); careerEl.style.display = 'none';
    registerPlayDay(); // Falls das Spiel über Mitternacht lief, zählt auch der neue Tag

    if (mode === 'classic') { msgEl.innerText = `SCORE: ${score.toLocaleString()}`; }
    else if (mode === 'career') { msgEl.innerText = `SCORE: ${score.toLocaleString()}\nEARNED CHIPS: ${Math.floor(score / 50)}`; if (isCareerRecord) { careerEl.innerText = `NEW ALLTIME BEST: ${score.toLocaleString()}!`; careerEl.style.display = 'block'; } }
    else if (mode === 'elo') {
        let delta = calculateEloChange(); msgEl.innerText = `RATING CHANGE: ${delta > 0 ? '+' : ''}${delta}\nNEW ELO: ${currentElo}`;
        questState.elo.progress += 1; saveQuests();
    }
    else if (mode === 'training') { msgEl.innerText = `TRAINING COMPLETE!`; }
    else if (mode === 'time') {
        saveTimeAttackProgress();
        msgEl.innerText = `${timeRemaining <= 0 ? "TIME'S UP!" : 'NO MOVES LEFT!'}\nFINAL SCORE: ${score.toLocaleString()}\nSURVIVED: ${timeAttackSurvival.toFixed(1)}s`;
    }
    gameOverScreen.style.display = 'flex';
}

function useHint() {
    if (mode !== 'training' || !gameActive) return;
    hintTargetKeys = []; let bestMove = null; let maxVal = -1;
    hand.forEach((piece) => {
        if(piece.id === 99) return;
        for (let key in grid) {
            const [r, c] = key.split(',').map(Number);
            if (canPlacePiece(piece, r, c)) {
                let tempGrid = {...grid}; piece.offsets.forEach(off => tempGrid[`${r + off[0]},${c + off[1]}`] = true);
                let cleared = 0; ALL_LINES.forEach(line => { if (line.every(k => tempGrid[k])) cleared++; });
                let val = r + (cleared * 100); if (val > maxVal) { maxVal = val; bestMove = { piece, r, c }; }
            }
        }
    });
    if (bestMove) bestMove.piece.offsets.forEach(off => { hintTargetKeys.push(`${bestMove.r + off[0]},${bestMove.c + off[1]}`); });
    else if (hand.some(piece => piece.id === 99)) hintTargetKeys = Object.keys(grid).filter(key => !grid[key]); // Nur noch das Riesenteil passt
}

function resetGameFromMenu() { toggleSettings(); startGame(); }
function startGame() { startScreen.style.display = 'none'; resetGame(); }

function resetGame() {
    registerPlayDay(); // Jeder Spielstart zählt für die Streak
    score = 0; isCareerRecord = false;
    if (mode === 'time') { timeRemaining = 45; timeAttackSurvival = 0; questSaveTimer = 0; }
    lastTime = Date.now(); gameOverScreen.style.display = 'none';
    comboCount = 0; floatingTexts = []; activeDrag = null;
    particles = []; flashAlpha = 0; perfectClearTextTimer = 0; hintTargetKeys = []; isBoosterActive = false;
    if (isStrikeActive) { isStrikeActive = false; hideToast(); }
    initGrid(); refillHand(); gameActive = true; updateMainUI();
}

canvas.addEventListener('mousedown', startDrag); window.addEventListener('mousemove', doDrag); window.addEventListener('mouseup', endDrag);
canvas.addEventListener('touchstart', startDrag, {passive: false}); window.addEventListener('touchmove', doDrag, {passive: false}); window.addEventListener('touchend', endDrag); window.addEventListener('touchcancel', handleTouchCancel);
