// Formen: alle Teile, die im Spiel vorkommen. Zum Ansehen formen.html im Browser öffnen.

/* Regel für neue Formen: Die Außenkante ist glatt, also ohne Einbuchtungen.
   In eine Einbuchtung passt sonst oft nur noch ein einzelnes Dreieck, und das nervt beim Spielen.

   weight    Wie oft die Formen-Familie vorkommt (höher = öfter). Alle Drehungen teilen sich diesen Wert.
   parity    Zeigt das erste Dreieck nach oben ('UP') oder nach unten ('DOWN')?
   offsets   Alle Dreiecke der Form als [Reihe, Platz in der Reihe], gerechnet ab dem ersten Dreieck */
const PIECE_FAMILIES = [
    { name: 'Einzelstein', weight: 14, shapes: [
        { parity: 'UP',   offsets: [[0,0]] },
        { parity: 'DOWN', offsets: [[0,0]] }
    ] },
    { name: 'Raute', weight: 18, shapes: [
        { parity: 'UP',   offsets: [[0,0], [1,1]] },
        { parity: 'UP',   offsets: [[0,0], [0,1]] },
        { parity: 'DOWN', offsets: [[0,0], [0,1]] }
    ] },
    { name: 'Trapez', weight: 20, shapes: [
        { parity: 'UP',   offsets: [[0,0], [0,1], [0,2]] },
        { parity: 'DOWN', offsets: [[0,0], [0,1], [0,2]] },
        { parity: 'UP',   offsets: [[0,0], [1,1], [1,0]] },
        { parity: 'DOWN', offsets: [[0,0], [0,-1], [1,0]] },
        { parity: 'UP',   offsets: [[0,0], [1,1], [1,2]] },
        { parity: 'DOWN', offsets: [[0,0], [0,1], [1,2]] }
    ] },
    { name: 'Dreieck', weight: 14, shapes: [
        { parity: 'UP',   offsets: [[0,0], [1,0], [1,1], [1,2]] },
        { parity: 'DOWN', offsets: [[0,0], [0,1], [0,2], [1,2]] }
    ] },
    { name: 'Balken', weight: 16, shapes: [
        { parity: 'UP',   offsets: [[0,0], [0,1], [0,2], [0,3]] },
        { parity: 'DOWN', offsets: [[0,0], [0,1], [0,2], [0,3]] },
        { parity: 'UP',   offsets: [[0,0], [1,1], [1,0], [2,1]] },
        { parity: 'DOWN', offsets: [[0,0], [0,-1], [1,0], [1,-1]] },
        { parity: 'UP',   offsets: [[0,0], [1,1], [1,2], [2,3]] },
        { parity: 'DOWN', offsets: [[0,0], [0,1], [1,2], [1,3]] }
    ] },
    { name: 'Langer Balken', weight: 8, shapes: [
        { parity: 'UP',   offsets: [[0,0], [0,1], [0,2], [0,3], [0,4]] },
        { parity: 'DOWN', offsets: [[0,0], [0,1], [0,2], [0,3], [0,4]] },
        { parity: 'UP',   offsets: [[0,0], [1,1], [1,0], [2,1], [2,0]] },
        { parity: 'DOWN', offsets: [[0,0], [0,-1], [1,0], [1,-1], [2,0]] },
        { parity: 'UP',   offsets: [[0,0], [1,1], [1,2], [2,3], [2,4]] },
        { parity: 'DOWN', offsets: [[0,0], [0,1], [1,2], [1,3], [2,4]] }
    ] },
    { name: 'Sechseck', weight: 7, shapes: [
        { parity: 'UP',   offsets: [[0,0], [0,1], [0,2], [1,1], [1,2], [1,3]] }
    ] },
    { name: 'Großes Delta', weight: 3, shapes: [
        { parity: 'UP',   offsets: [[0,0], [1,0], [1,1], [1,2], [2,0], [2,1], [2,2], [2,3], [2,4]] }
    ] }
];

// Jede Drehung bekommt eine Nummer (ab 1) und ihren Anteil am Gewicht der Familie
const PIECES_DATA = {};
PIECE_FAMILIES.forEach(family => family.shapes.forEach(shape => {
    PIECES_DATA[Object.keys(PIECES_DATA).length + 1] = { ...shape, weight: family.weight / family.shapes.length };
}));
const PIECE_IDS = Object.keys(PIECES_DATA).map(Number);

// Liegt ein einzelnes Loch auf dem Feld, kommt der passende Einzelstein so viel öfter
const GAP_HELP_FACTOR = 4;
