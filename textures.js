// Materialien: zeichnet Stein, Holz, Papier und Co. auf ein Dreieck. Welches Design was benutzt, steht in designs.js bei "surface".

function mixPoints(from, to, amount) { return { x: from.x + (to.x - from.x) * amount, y: from.y + (to.y - from.y) * amount }; }

// Zufallszahlen, die bei gleichem Startwert immer gleich sind. Sonst würde die Maserung in jedem Bild flackern.
function createSeededRandom(seed) {
    let state = Math.floor(seed * 997) | 0;
    return () => {
        state = (state + 0x6D2B79F5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function fillPolygon(context, points, color) {
    context.beginPath(); points.forEach(point => context.lineTo(point.x, point.y)); context.closePath(); context.fillStyle = color; context.fill();
}

function strokeCurve(context, from, control, to, color, width) {
    context.beginPath(); context.moveTo(from.x, from.y); context.quadraticCurveTo(control.x, control.y, to.x, to.y);
    context.strokeStyle = color; context.lineWidth = width; context.stroke();
}

// Das Licht kommt von links oben: Kanten dorthin werden heller, die anderen dunkler
function shadeEdges(context, corners, inner, strength) {
    const center = getCenter(corners);
    corners.forEach((corner, i) => {
        const next = corners[(i + 1) % 3]; const middle = mixPoints(corner, next, 0.5);
        const dx = middle.x - center.x, dy = middle.y - center.y; const light = (dx * -0.5 + dy * -0.86) / Math.hypot(dx, dy);
        const color = light > 0 ? `rgba(255, 255, 255, ${light * strength})` : `rgba(0, 0, 0, ${-light * strength * 0.85})`;
        fillPolygon(context, [corner, next, inner[(i + 1) % 3], inner[i]], color);
    });
}

function getCenter(corners) { return { x: (corners[0].x + corners[1].x + corners[2].x) / 3, y: (corners[0].y + corners[1].y + corners[2].y) / 3 }; }

// Kleineres Dreieck im Dreieck. amount: 0 = am Rand, 1 = im Mittelpunkt
function strokeInside(context, corners, amount, color, width, alpha) {
    const center = getCenter(corners); context.beginPath(); corners.forEach(corner => { const point = mixPoints(corner, center, amount); context.lineTo(point.x, point.y); }); context.closePath();
    context.globalAlpha = alpha; context.strokeStyle = color; context.lineWidth = width; context.stroke(); context.globalAlpha = 1;
}

function randomPoint(corners, random) { let a = random(), b = random(); if (a + b > 1) { a = 1 - a; b = 1 - b; } return mixPoints(mixPoints(corners[0], corners[1], a), { x: corners[2].x + (corners[1].x - corners[0].x) * a, y: corners[2].y + (corners[1].y - corners[0].y) * a }, b); }

// Langsames Auf- und Abblenden zwischen 0 und 1. start verschiebt den Takt, damit nicht alles gleichzeitig blinkt.
function twinkle(start) { return (Math.sin(Date.now() / 900 + start * Math.PI * 2) + 1) / 2; }

// corners: Spitze, rechte Ecke, linke Ecke. random: feste Zufallszahlen für dieses Dreieck. stroke: Randfarbe des Designs.
const surfaces = {
    // Fliese mit abgeschrägtem Rand
    bevel(context, corners) { const center = getCenter(corners); shadeEdges(context, corners, corners.map(corner => mixPoints(corner, center, 0.3)), 0.42); },
    // Geschliffen wie ein Edelstein
    facets(context, corners) { const center = getCenter(corners); shadeEdges(context, corners, [center, center, center], 0.5); },
    // Gefaltetes Papier
    fold(context, [tip, right, left]) {
        const middle = mixPoints(left, right, 0.5);
        fillPolygon(context, [tip, middle, left], 'rgba(255, 255, 255, 0.2)'); fillPolygon(context, [tip, right, middle], 'rgba(0, 0, 0, 0.14)');
    },
    // Körnung wie bei Ton oder Stein
    speckle(context, corners, random) {
        for (let i = 0; i < 14; i++) {
            let a = random(), b = random(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
            const point = { x: corners[0].x + (corners[1].x - corners[0].x) * a + (corners[2].x - corners[0].x) * b, y: corners[0].y + (corners[1].y - corners[0].y) * a + (corners[2].y - corners[0].y) * b };
            const size = 1 + random() * 1.6; context.fillStyle = i % 2 ? 'rgba(0, 0, 0, 0.22)' : 'rgba(255, 255, 255, 0.26)'; context.fillRect(point.x - size / 2, point.y - size / 2, size, size);
        }
    },
    // Adern wie bei Marmor
    veins(context, corners, random, design) {
        for (let i = 0; i < 2; i++) {
            const shared = Math.floor(random() * 3); const corner = corners[shared], first = corners[(shared + 1) % 3], second = corners[(shared + 2) % 3];
            const from = mixPoints(corner, first, 0.25 + random() * 0.6), to = mixPoints(corner, second, 0.25 + random() * 0.6);
            strokeCurve(context, from, mixPoints(getCenter(corners), corner, random() * 0.5 - 0.2), to, design.veinColor || 'rgba(0, 0, 0, 0.25)', i === 0 ? 1.8 : 0.9);
        }
    },
    // Holzmaserung
    grain(context, [tip, right, left], random) {
        for (let i = 1; i <= 6; i++) {
            const amount = (i - 0.5 + random() * 0.5) / 6.5; const from = mixPoints(tip, left, amount), to = mixPoints(tip, right, amount); const middle = mixPoints(from, to, 0.3 + random() * 0.4);
            strokeCurve(context, from, { x: middle.x, y: middle.y + (random() - 0.5) * 7 }, to, i % 3 ? 'rgba(0, 0, 0, 0.24)' : 'rgba(255, 225, 180, 0.2)', 0.8 + random() * 1.4);
        }
    },
    // Breite Schichten, z. B. Malachit oder Dünen
    bands(context, corners, random) {
        const start = Math.floor(random() * 3); const tip = corners[start], first = corners[(start + 1) % 3], second = corners[(start + 2) % 3];
        for (let i = 1; i <= 5; i++) {
            const from = mixPoints(tip, first, i / 5.6), to = mixPoints(tip, second, i / 5.6);
            strokeCurve(context, from, mixPoints(mixPoints(from, to, 0.5), tip, -0.12), to, i % 2 ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.22)', 3.2);
        }
    },
    // Gewebter Stoff
    weave(context, corners) {
        for (let i = 1; i < 8; i++) [0, 1].forEach(side => {
            const tip = corners[side], first = corners[(side + 1) % 3], second = corners[(side + 2) % 3]; const from = mixPoints(tip, first, i / 8), to = mixPoints(tip, second, i / 8);
            strokeCurve(context, from, mixPoints(from, to, 0.5), to, side ? 'rgba(0, 0, 0, 0.25)' : 'rgba(255, 255, 255, 0.17)', 1.5);
        });
    },
    // Nieten in den Ecken
    rivets(context, corners) {
        const center = getCenter(corners);
        corners.forEach(corner => { const point = mixPoints(corner, center, 0.5); [['rgba(0, 0, 0, 0.45)', 3.4, 0.7], ['rgba(255, 224, 160, 0.9)', 2.5, 0]].forEach(([color, radius, shift]) => { context.beginPath(); context.arc(point.x + shift, point.y + shift, radius, 0, Math.PI * 2); context.fillStyle = color; context.fill(); }); });
    },

    // --- Leucht-Materialien für Neon ---
    // Glas: oben ein Lichtschein, unten dunkler
    glass(context, corners) {
        const ys = corners.map(corner => corner.y); const gradient = context.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.24)'); gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)'); gradient.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
        fillPolygon(context, corners, gradient);
    },
    // Zweite, dünne Leuchtröhre innen
    tube(context, corners, random, design, stroke) { strokeInside(context, corners, 0.36, stroke, 1.3, 0.55); },
    // Ineinanderliegende Linien wie auf einem Bauplan
    nested(context, corners, random, design, stroke) { strokeInside(context, corners, 0.34, stroke, 1, 0.7); strokeInside(context, corners, 0.68, stroke, 1, 0.45); },
    // Leiterbahnen mit Lötpunkten
    circuit(context, corners, random, design, stroke) {
        const center = getCenter(corners); const skipped = Math.floor(random() * 4); context.globalAlpha = 0.8;
        corners.forEach((corner, i) => {
            if (i === skipped) return; const end = mixPoints(center, mixPoints(corner, corners[(i + 1) % 3], 0.35 + random() * 0.3), 0.98);
            strokeCurve(context, center, mixPoints(center, end, 0.5), end, stroke, 1.4);
        });
        context.beginPath(); context.arc(center.x, center.y, 3.2, 0, Math.PI * 2); context.fillStyle = stroke; context.fill(); context.globalAlpha = 1;
    },
    // Zeichen, die langsam auf- und abblenden
    codeRain(context, corners, random, design, stroke) {
        const center = getCenter(corners); context.fillStyle = stroke; context.font = 'bold 10px Consolas, monospace'; context.textAlign = 'center'; context.textBaseline = 'middle';
        [[0, -8], [-8, 1], [8, 1], [0, 7]].forEach(([dx, dy]) => {
            const character = '01<>+=#7'[Math.floor(random() * 8)]; context.globalAlpha = 0.3 + 0.6 * twinkle(random());
            context.fillText(character, center.x + dx, center.y + dy);
        });
        context.globalAlpha = 1;
    },
    // Sonnenuntergang mit Streifen
    sunset(context, corners) {
        const ys = corners.map(corner => corner.y), xs = corners.map(corner => corner.x); const top = Math.min(...ys), height = Math.max(...ys) - top;
        const gradient = context.createLinearGradient(0, top, 0, top + height); gradient.addColorStop(0, '#ff9d4d'); gradient.addColorStop(0.5, '#f2397f'); gradient.addColorStop(1, '#5a1a9c');
        fillPolygon(context, corners, gradient); const isUp = corners[0].y < corners[1].y;
        [0.52, 0.66, 0.8].forEach((amount, i) => { // Die Streifen werden nach unten dicker und enden genau an den Kanten
            const getEnds = share => { const across = isUp ? share : 1 - share; return [mixPoints(corners[0], corners[2], across), mixPoints(corners[0], corners[1], across)]; };
            const [a, b] = getEnds(amount), [c, d] = getEnds(amount + 0.035 + i * 0.015); fillPolygon(context, [a, b, d, c], 'rgba(22, 4, 36, 0.6)');
        });
    },
    // Sternenhimmel mit Nebel
    stars(context, corners, random) {
        const spot = randomPoint(corners, random); const nebula = context.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, 34);
        nebula.addColorStop(0, random() > 0.5 ? 'rgba(150, 90, 255, 0.55)' : 'rgba(60, 130, 255, 0.5)'); nebula.addColorStop(1, 'rgba(0, 0, 0, 0)'); fillPolygon(context, corners, nebula);
        for (let i = 0; i < 8; i++) {
            const star = mixPoints(randomPoint(corners, random), getCenter(corners), 0.12); context.globalAlpha = 0.35 + 0.65 * twinkle(random());
            context.beginPath(); context.arc(star.x, star.y, 0.5 + random() * 1.1, 0, Math.PI * 2); context.fillStyle = '#ffffff'; context.fill();
        }
        context.globalAlpha = 1;
    },
    // Auf manchen Steinen blitzt ab und zu ein Lichtpunkt
    sparkle(context, corners, random) {
        if (random() > 0.4) return; const point = mixPoints(corners[Math.floor(random() * 3)], getCenter(corners), 0.55); const size = 7 * Math.max(0, twinkle(random()) * 1.6 - 0.6); if (size < 0.5) return;
        context.beginPath(); for (let i = 0; i < 8; i++) { const radius = i % 2 ? size * 0.16 : size; context.lineTo(point.x + Math.sin(i * Math.PI / 4) * radius * (i % 4 === 2 ? 0.7 : 1), point.y - Math.cos(i * Math.PI / 4) * radius); }
        context.closePath(); context.fillStyle = 'rgba(255, 255, 255, 0.9)'; context.fill();
    },
    // Krallenspuren
    claws(context, corners, random, design, stroke) {
        if (random() > 0.6) return; const center = getCenter(corners);
        [-6, 0, 6].forEach((shift, i) => {
            const length = i === 1 ? 11 : 7.5; const x = center.x + shift, y = center.y + (i === 1 ? 0 : 1);
            fillPolygon(context, [{ x: x + length * 0.35, y: y - length }, { x: x + 1.5, y }, { x: x - length * 0.35, y: y + length }, { x: x - 1.2, y: y - 1 }], stroke);
        });
    },
    // Verrutschte Farbstreifen wie bei einer Bildstörung
    glitch(context, [tip, right, left], random) {
        for (let i = 0; i < 4; i++) {
            const start = 0.15 + random() * 0.7, end = Math.min(1, start + 0.05 + random() * 0.1); let from = random() * 0.5, to = from + 0.3 + random() * 0.2;
            const getPoint = (down, across) => mixPoints(mixPoints(tip, left, down), mixPoints(tip, right, down), across);
            fillPolygon(context, [getPoint(start, from), getPoint(start, to), getPoint(end, to), getPoint(end, from)], i % 2 ? 'rgba(0, 240, 255, 0.75)' : 'rgba(255, 45, 150, 0.75)');
        }
    },
    // Eingravierte Krone auf manchen Steinen
    crown(context, corners, random) {
        if (random() > 0.45) return; const { x, y } = getCenter(corners);
        fillPolygon(context, [[-9, 6], [-10, -5], [-4.5, 0], [0, -8], [4.5, 0], [10, -5], [9, 6]].map(([dx, dy]) => ({ x: x + dx, y: y + dy })), '#f0bd5a');
        fillPolygon(context, [[-9, 3.2], [9, 3.2], [9, 4.4], [-9, 4.4]].map(([dx, dy]) => ({ x: x + dx, y: y + dy })), 'rgba(80, 20, 10, 0.7)');
    },
    // Schriftzug auf manchen Steinen
    label(context, corners, random, design, stroke) {
        if (random() > 0.45) return; const center = getCenter(corners);
        context.fillStyle = stroke; context.font = '900 17px Segoe UI, Arial'; context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillText(design.label, center.x, center.y + 1);
    }
};
