// Designs: Namen, Freischaltung und Farben
// Für ein neues Design reicht eine neue Zeile in dieser Tabelle.

/* Was die Felder bedeuten (alles ohne * kann man weglassen):
   id*, name*, type*    Nummer, Anzeigename und Art der Freischaltung: 'elo', 'shop', 'streak' oder 'secret'
   req / price          nötige Elo bzw. Streak-Tage / Preis in Chips
   world*               'neon' oder 'terra', siehe worlds weiter unten
   theme*               Thema in der Design-Auswahl, siehe worlds
   background*          Hintergrund der Seite
   fill*, stroke*       Füllung und Rand der Dreiecke
   particle             Farbe der Funken beim Abräumen (sonst Regenbogen)
   glow                 true = Dreiecke leuchten (nur im Dark Mode)
   glowSize             Wie weit das Leuchten reicht (sonst 15)
   lineWidth            Dicke des Randes (sonst 3)
   border               Rahmen um das Spielfeld: eine Farbe oder 'neon' = Regenbogen (sonst die Farbe der Welt)
   particleStyle        besondere Form der Funken, siehe particleStyles
   particleGlow         true = Funken leuchten
   whiteFill            andere Füllung im White Mode
   emptyFill, emptyStroke   Farben der leeren Felder
   gridLines            Farbe des bewegten Netzes im Hintergrund
   label                Text für das Material 'label'
   usesPieceColors      true = jedes Teil behält seine eigene Farbe
   surface, veinColor   Materialien auf den Dreiecken (siehe textures.js) und Farbe der Adern
   lightPage            true = heller Hintergrund auch ohne White Mode
   backgroundQuotes     true = wechselnde Sprüche unter dem Spielfeld
   Farben sind entweder ein fester Text oder eine Funktion, die die Farbe z. B. aus der Position berechnet. */
const designs = [
    { id: 1, name: "Neon Original", world: 'neon', theme: 'Pure Light', type: 'elo', req: 0, background: '#080911', fill: '#0f1123', stroke: ({ x, y }) => getNeonColor(x + y), glow: true, border: 'neon', particleGlow: true, whiteFill: '#ffffff', gridLines: 'rgba(0, 242, 254, 0.04)', surface: ['glass', 'tube'] },
    { id: 2, name: "Hot Pink", world: 'neon', theme: 'Pure Light', type: 'elo', req: 250, background: '#14050f', fill: '#3a0a2c', stroke: '#ff4da6', particle: '#ff4da6', glow: true, border: '#ff4da6', particleGlow: true, surface: ['glass', 'tube'] },
    { id: 3, name: "Grandmaster", world: 'terra', theme: 'Craft', type: 'elo', req: 1000, background: '#2b1810', fill: ({ seedX, seedY }) => (Math.abs(Math.floor(seedX / 20) + Math.floor(seedY / 20)) % 2 === 0) ? '#3e2715' : '#d7ccc8', stroke: '#271204', particle: '#b09b86', lineWidth: 2, particleStyle: 'dust', surface: ['bevel'] },
    { id: 4, name: "Walnut", world: 'terra', theme: 'Nature', type: 'elo', req: 2000, background: '#24140a', fill: ({ seedX, seedY }) => Math.abs(Math.sin(seedX * 0.05 + seedY * 0.02)) > 0.5 ? '#5d4037' : '#4e342e', stroke: '#271204', particle: '#5d4037', lineWidth: 2, particleStyle: 'dust', surface: ['grain'] },
    { id: 5, name: "Moss", world: 'terra', theme: 'Nature', type: 'elo', req: 3000, background: '#021a05', fill: ({ seedX, seedY }) => Math.abs(Math.cos(seedX * 0.04 - seedY * 0.03)) > 0.6 ? '#2e7d32' : '#4caf50', stroke: '#1b5e20', particle: '#4caf50', lineWidth: 2, particleStyle: 'leaf', surface: ['speckle', 'bevel'] },
    { id: 6, name: "Circuit", world: 'neon', theme: 'Tech', type: 'elo', req: 4000, background: '#03101a', fill: '#114259', stroke: '#22c3e0', particle: '#22c3e0', glow: true, glowSize: 8, lineWidth: 2, border: '#1b8fa8', surface: ['circuit'] },
    { id: 7, name: "Deep Space", world: 'neon', theme: 'Pure Light', type: 'elo', req: 5000, background: '#06051a', fill: '#1f1a5c', stroke: '#7d74e8', particle: '#b9b3ff', glow: true, glowSize: 9, lineWidth: 2, border: '#5b52c4', particleStyle: 'star', surface: ['stars'] },
    { id: 8, name: "Crown Jewels", world: 'neon', theme: 'Gems', type: 'elo', req: 6000, background: '#14110b', fill: ({ seedX }) => (Math.floor(seedX) % 2 === 0) ? '#e0a92e' : '#c3cad6', stroke: '#4b3a12', particle: '#ffd45e', border: '#c9962a', particleStyle: 'star', particleGlow: true, surface: ['facets', 'sparkle'] },
    { id: 9, name: "Carbon", world: 'neon', theme: 'Tech', type: 'elo', req: 8000, background: '#0c0d10', fill: '#2d323c', stroke: '#f04438', particle: '#f04438', glow: true, glowSize: 7, lineWidth: 2, border: '#8f2a22', surface: ['weave', 'glass'] },
    { id: 10, name: "Apex", world: 'neon', theme: 'Legends', type: 'elo', req: 10000, background: '#170607', fill: '#330c0e', stroke: '#ff5a3c', particle: '#ff5a3c', glow: true, glowSize: 10, border: '#c23a25', particleStyle: 'flame', surface: ['bevel', 'claws'] },
    { id: 11, name: "Parchment", world: 'terra', theme: 'Craft', type: 'shop', price: 400, background: '#2a2319', fill: '#e7e5e4', stroke: '#78716c', particle: '#a8a29e', particleStyle: 'dust', surface: ['fold', 'speckle'] },
    { id: 12, name: "Code Rain", world: 'neon', theme: 'Tech', type: 'shop', price: 600, background: '#030d07', fill: '#0f3a1e', stroke: '#35d873', particle: '#35d873', glow: true, glowSize: 8, lineWidth: 2, border: '#1f8a48', particleStyle: 'matrix', surface: ['codeRain'] },
    { id: 13, name: "Porcelain", world: 'terra', theme: 'Clay & Stone', type: 'shop', price: 1000, background: '#e2e8f0', fill: '#f8fafc', stroke: '#3b82f6', particle: '#3b82f6', surface: ['bevel', 'veins'], veinColor: 'rgba(59, 130, 246, 0.6)', lightPage: true },
    { id: 14, name: "Sunset Drive", world: 'neon', theme: 'Pure Light', type: 'shop', price: 1200, background: '#15052a', fill: '#f2397f', stroke: '#43d9ff', particle: '#ff7ab0', glow: true, glowSize: 9, lineWidth: 2, border: '#43d9ff', surface: ['sunset'] },
    { id: 15, name: "Obsidian", world: 'neon', theme: 'Gems', type: 'shop', price: 1500, background: '#050507', fill: '#1b1e2a', stroke: '#8c97b8', particle: '#c9d2ee', lineWidth: 1.5, border: '#59617a', emptyFill: '#020203', emptyStroke: 'rgba(255,255,255,0.08)', surface: ['facets', 'sparkle'] },
    { id: 16, name: "Linen", world: 'terra', theme: 'Craft', type: 'shop', price: 2000, background: '#1e1e24', fill: '#3f3f46', stroke: '#a1a1aa', particle: '#71717a', surface: ['weave'] },
    { id: 17, name: "Brassworks", world: 'terra', theme: 'Metal', type: 'shop', price: 2500, background: '#291305', fill: '#78350f', stroke: '#d97706', particle: '#d97706', surface: ['bevel', 'rivets'] },
    { id: 18, name: "Dunes", world: 'terra', theme: 'Nature', type: 'shop', price: 3000, background: '#2e1d0f', fill: '#b45309', stroke: '#fcd34d', particle: '#f59e0b', surface: ['bands'] },
    { id: 19, name: "Amethyst", world: 'neon', theme: 'Gems', type: 'shop', price: 5000, background: '#12061d', fill: '#8437c4', stroke: '#d3a6ff', particle: '#c084fc', glow: true, glowSize: 9, lineWidth: 2, border: '#8e4fd0', surface: ['facets', 'sparkle'] },
    { id: 20, name: "Overdrive", world: 'neon', theme: 'Pure Light', type: 'shop', price: 7500, background: '#071019', fill: ({ pieceColor }) => pieceColor || '#ff0055', stroke: '#0a0f1c', particle: ({ pieceColor }) => pieceColor || '#ff0055', border: 'neon', particleGlow: true, usesPieceColors: true, surface: ['glass', 'bevel'] },
    { id: 21, name: "Bronze", world: 'terra', theme: 'Metal', type: 'streak', req: 3, background: '#1c150c', fill: '#713f12', stroke: '#a16207', particle: '#a16207', surface: ['bevel', 'speckle'] },
    { id: 22, name: "Silver", world: 'terra', theme: 'Metal', type: 'streak', req: 7, background: '#181a1f', fill: '#9ca3af', stroke: '#e5e7eb', particle: '#d1d5db', surface: ['facets'] },
    { id: 23, name: "Gold Wire", world: 'neon', theme: 'Pure Light', type: 'streak', req: 14, background: '#0a0804', fill: '#3a2b0c', stroke: '#f0b93a', particle: '#f0b93a', glow: true, glowSize: 10, border: '#f0b93a', particleStyle: 'star', surface: ['nested'] },
    { id: 24, name: "Sapphire", world: 'neon', theme: 'Gems', type: 'streak', req: 21, background: '#040b1f', fill: '#2458cc', stroke: '#8fb8ff', particle: '#7aa8ff', glow: true, glowSize: 9, lineWidth: 2, border: '#3a6fd8', surface: ['facets', 'sparkle'] },
    { id: 25, name: "Emerald", world: 'neon', theme: 'Gems', type: 'streak', req: 30, background: '#03130d', fill: '#0d8a5c', stroke: '#6ff0bb', particle: '#4fe3a8', glow: true, glowSize: 9, lineWidth: 2, border: '#1fa873', surface: ['facets', 'sparkle'] },
    { id: 26, name: "Ruby", world: 'neon', theme: 'Gems', type: 'streak', req: 50, background: '#170409', fill: '#bf1f3f', stroke: '#ff95a5', particle: '#ff6f86', glow: true, glowSize: 9, lineWidth: 2, border: '#c9364f', surface: ['facets', 'sparkle'] },
    { id: 27, name: "Blueprint", world: 'neon', theme: 'Tech', type: 'streak', req: 75, background: '#071a33', fill: '#1d5191', stroke: '#a9d2ff', particle: '#a9d2ff', lineWidth: 1.5, border: '#a9d2ff', emptyFill: '#08203f', emptyStroke: 'rgba(169,210,255,0.18)', surface: ['nested'] },
    { id: 28, name: "Platinum", world: 'terra', theme: 'Metal', type: 'streak', req: 100, background: '#161a21', fill: '#d4d4d8', stroke: '#f4f4f5', particle: '#f4f4f5', surface: ['facets'] },
    { id: 29, name: "Glitch", world: 'neon', theme: 'Tech', type: 'streak', req: 150, background: '#0c0a18', fill: '#221d3d', stroke: '#c9bcff', particle: '#00f0ff', glow: true, glowSize: 8, lineWidth: 2, border: '#8a78e0', particleStyle: 'glitch', surface: ['glitch', 'glass'] },
    { id: 30, name: "True Delta", world: 'neon', theme: 'Legends', type: 'streak', req: 365, background: '#050b12', fill: ({ x, y }) => getAuroraColor(x, y, 0, 34), stroke: ({ x, y }) => getAuroraColor(x, y, 12, 78), particle: ({ x, y }) => getAuroraColor(x, y, 0, 70), glow: true, glowSize: 12, lineWidth: 2, border: 'neon', particleGlow: true, particleStyle: 'star', surface: ['facets', 'glass', 'sparkle'] },
    { id: 31, name: "Six Seven", world: 'neon', theme: 'Legends', type: 'secret', background: '#0b0818', fill: ({ x, y }) => `hsl(${getSlowWave(x, y, 238, 282)}, 52%, 25%)`, stroke: ({ x, y }) => `hsl(${getSlowWave(x, y, 225, 290)}, 88%, 76%)`, particle: '#b9a5ff', glow: true, glowSize: 8, lineWidth: 2, border: '#8f7be8', particleGlow: true, label: '67', surface: ['glass', 'label'] },
    { id: 32, name: "Red Prince", world: 'neon', theme: 'Legends', type: 'secret', background: '#1a0509', fill: '#7a1022', stroke: '#e0a545', particle: '#f0bd5a', glow: true, glowSize: 6, lineWidth: 2, border: '#e0a545', particleStyle: 'star', backgroundQuotes: true, surface: ['bevel', 'crown'] },
    { id: 33, name: "Terracotta", world: 'terra', theme: 'Clay & Stone', type: 'elo', req: 0, background: '#241812', fill: '#c8643f', stroke: '#4a2114', particle: '#d98560', particleStyle: 'dust', surface: ['speckle', 'bevel'] },
    { id: 34, name: "River Stone", world: 'terra', theme: 'Clay & Stone', type: 'elo', req: 500, background: '#161d20', fill: ({ seedX, seedY }) => ['#8d99a0', '#74838b', '#a3adb0'][Math.abs(Math.floor(seedX * 3 + seedY)) % 3], stroke: '#283237', particle: '#a3adb0', particleStyle: 'dust', surface: ['speckle', 'bevel'] },
    { id: 35, name: "White Marble", world: 'terra', theme: 'Clay & Stone', type: 'elo', req: 1500, background: '#1f1e20', fill: '#e6e3de', stroke: '#77736f', particle: '#f4f1ec', lineWidth: 2, particleStyle: 'dust', surface: ['veins', 'bevel'], veinColor: 'rgba(90, 92, 104, 0.5)' },
    { id: 36, name: "Kintsugi", world: 'terra', theme: 'Clay & Stone', type: 'elo', req: 3500, background: '#12161b', fill: '#2c3a46', stroke: '#0e1318', particle: '#e2b04a', particleStyle: 'star', surface: ['bevel', 'veins'], veinColor: '#e2b04a' },
    { id: 37, name: "Origami", world: 'terra', theme: 'Craft', type: 'shop', price: 800, background: '#222b33', fill: ({ pieceColor }) => pickFromPalette(pieceColor, ['#e2604a', '#efb549', '#4a9a94', '#f1e3c9', '#7d6ba8']), stroke: '#182027', particle: ({ pieceColor }) => pickFromPalette(pieceColor, ['#e2604a', '#efb549', '#4a9a94', '#f1e3c9', '#7d6ba8']), lineWidth: 2, particleStyle: 'leaf', usesPieceColors: true, surface: ['fold'] },
    { id: 38, name: "Malachite", world: 'terra', theme: 'Clay & Stone', type: 'shop', price: 2200, background: '#0b1a15', fill: '#1f7f5f', stroke: '#0a3326', particle: '#4db892', surface: ['bands'] },
    { id: 39, name: "Sakura", world: 'terra', theme: 'Nature', type: 'streak', req: 5, background: '#26181e', fill: ({ seedX, seedY }) => Math.abs(Math.floor(seedX + seedY * 2)) % 2 ? '#f0b3c0' : '#e899ac', stroke: '#6d3546', particle: '#f7cdd6', particleStyle: 'leaf', surface: ['fold'] },
    { id: 40, name: "Glacier", world: 'terra', theme: 'Nature', type: 'streak', req: 10, background: '#101f27', fill: '#9fcfdf', stroke: '#2c5566', particle: '#d5eef5', particleStyle: 'star', surface: ['facets'] }
];

// --- WELTEN ---
// Das Spiel gibt es in zwei Marken. Jedes Design gehört zu einer Welt, und die Welt bestimmt Name, Menüfarben (style.css) und Spielfeld.
// Werte mit "Light" am Ende gelten im White Mode. Farben für ghost und hint sind Rot, Grün, Blau, damit man sie durchsichtig machen kann.
const worlds = {
    neon: {
        title: 'NEON DELTA', themes: ['Pure Light', 'Tech', 'Gems', 'Legends'], tagline: 'Light it up.', defaultDesign: 1, font: 'Segoe UI, Arial', glow: true, soundPitch: 1, lightBackground: '#f3f4f6',
        emptyFill: '#0b0d19', emptyStroke: 'rgba(255, 255, 255, 0.06)', border: '#333333', gridLines: 'rgba(255, 255, 255, 0.03)',
        ghost: '0, 242, 254', hint: '255, 234, 0', highlight: '#ffffff', highlightLight: '#ff007f',
        handFill: 'rgba(20, 24, 45, 0.55)', handFillLight: 'rgba(255, 255, 255, 0.7)', handStroke: 'rgba(0, 242, 254, 0.2)', handStrokeLight: 'rgba(0, 0, 0, 0.12)',
        flash: '#00f2fe', flashLight: '#ffffff', perfectText: '#ff007f', perfectTextLight: '#b00056', quote: '#f3d9b0', quoteLight: '#7a1022', comboText: '#ffea00', pointsText: '#00ffcc'
    },
    terra: {
        title: 'TERRA DELTA', themes: ['Clay & Stone', 'Nature', 'Craft', 'Metal'], tagline: 'Shaped by hand.', defaultDesign: 33, font: 'Georgia, serif', glow: false, soundPitch: 0.75, lightBackground: '#f1e8da',
        emptyFill: '#1b1512', emptyFillLight: '#e2d5c1', emptyStroke: 'rgba(255, 232, 205, 0.11)', emptyStrokeLight: 'rgba(90, 62, 38, 0.22)',
        border: '#7a604b', borderLight: '#a3876a', gridLines: 'rgba(255, 232, 205, 0.035)', gridLinesLight: 'rgba(90, 62, 38, 0.08)',
        ghost: '255, 214, 150', ghostLight: '168, 69, 42', hint: '255, 196, 61', hintLight: '196, 124, 0', highlight: '#fff1d6', highlightLight: '#a8452a',
        handFill: 'rgba(255, 232, 205, 0.06)', handFillLight: 'rgba(255, 255, 255, 0.55)', handStroke: 'rgba(255, 232, 205, 0.16)', handStrokeLight: 'rgba(90, 62, 38, 0.2)',
        flash: '#ffe9c7', perfectText: '#ffcf87', perfectTextLight: '#8f3a20', comboText: '#ffc45c', pointsText: '#ffe2b0'
    }
};


// Besondere Funken: Jede Funktion passt Tempo, Größe und Form eines neuen Funkens an
const particleStyles = {
    matrix: particle => { particle.speedX = (Math.random() - 0.5) * 2; particle.speedY = Math.random() * 6 + 2; particle.size = Math.random() * 2 + 1; particle.shape = 'square'; },
    dust: particle => { particle.speedX *= 0.3; particle.speedY *= 0.3; particle.decay = Math.random() * 0.04 + 0.02; particle.shape = 'square'; },
    star: particle => { particle.size = Math.random() * 6 + 4; particle.decay = 0.009; particle.shape = 'star'; },
    glitch: particle => { particle.speedX *= 3.0; particle.speedY *= 0.1; particle.shape = 'square'; },
    flame: particle => { particle.speedX *= 2.2; particle.speedY *= 2.2; particle.size = Math.random() * 5 + 3; particle.shape = 'flame'; },
    leaf: particle => { particle.speedX *= 0.5; particle.speedY -= 1; particle.shape = 'leaf'; }
};

// Farbton, der ganz langsam zwischen zwei Werten wandert und über das Feld verläuft
function getSlowWave(x, y, from, to) { return from + (to - from) * (Math.sin(Date.now() / 3000 + (x + y) / 110) + 1) / 2; }

// Polarlicht: Grün, Türkis und Violett
function getAuroraColor(x, y, shift, lightness) { return `hsl(${getSlowWave(x, y, 145, 285) + shift}, 72%, ${lightness}%)`; }

// Origami: Jede zufällige Teilefarbe gehört fest zu einer Papierfarbe
function pickFromPalette(pieceColor, palette) { return palette[Math.max(0, colorfulPool.indexOf(pieceColor)) % palette.length]; }

// Das gerade ausgewählte Design
function getDesign() { return designs.find(design => design.id === selectedDesign); }

// Eine Farbe aus der Tabelle ist ein fester Text oder eine Funktion
function resolveColor(color, info) { return typeof color === 'function' ? color(info) : color; }

// Die Welt, zu der das ausgewählte Design gehört
function getWorld() { return worlds[getDesign().world]; }

// Porcelain hat auch ohne White Mode einen hellen Hintergrund
function isLightTheme() { return whiteMode || Boolean(getDesign().lightPage); }

function getWorldColor(name) { const world = getWorld(); return (isLightTheme() && world[name + 'Light']) || world[name]; }

const colorfulPool = ['#ff0055', '#00ffcc', '#ffcc00', '#ff00ff', '#0066ff', '#9900ff', '#ff5500', '#00ff33', '#ff33aa', '#33aaff', '#99ff00', '#ff00aa', '#00eeff', '#ffdd00', '#aa00ff', '#00ffaa'];
const memeQuotes = ["I AM STUPID", "NOOOOOOOOO!!!", "MUST BE THE WATER", "BANANA LECLERC", "COMING ON YOUR CAMERA MATE", "BREAK!!!", "NOTHING JUST AN INCIDENCE"];

function checkUnlock(d) {
    if (devModeUnlocked) return true;
    if (d.type === 'elo') return bestElo >= d.req;
    if (d.type === 'shop') return boughtDesigns.includes(d.id);
    if (d.type === 'streak') return bestStreak >= d.req;
    if (d.type === 'secret') {
        if (d.id === 31 && tiktokUnlocked) return true;
        if (d.id === 32 && redPrinceUnlocked) return true;
        return false;
    }
    return false;
}
