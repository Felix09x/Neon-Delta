// Icons: eigene, aus Dreiecken und Facetten gebaute Symbole statt Emojis. Sie übernehmen die Farben der Welt (siehe style.css).
// Klassen: a = helle Facette, b = mittlere, c = dunkle, l = Linie

// Zahnrad mit acht Zähnen und einem Delta als Loch
const GEAR_PATH = (() => {
    const points = [];
    for (let tooth = 0; tooth < 8; tooth++) [[-0.30, 7.6], [-0.19, 10.6], [0.19, 10.6], [0.30, 7.6]].forEach(([turn, radius]) => {
        const angle = tooth * Math.PI / 4 + turn; points.push(`${(12 + Math.sin(angle) * radius).toFixed(2)} ${(12 - Math.cos(angle) * radius).toFixed(2)}`);
    });
    return `M${points.join('L')}Z M12 7.6L8.2 14.2H15.8Z`;
})();

const ICONS = {
    gear: `<path class="a" fill-rule="evenodd" d="${GEAR_PATH}"/>`,
    gem: '<path class="a" d="M7 4h10l-5 5z"/><path class="b" d="M7 4L2 10h6.5L12 9z"/><path class="c" d="M17 4l5 6h-6.5L12 9z"/><path class="b" d="M8.500 10L12 9l3.500 1L12 21z"/><path class="c" d="M2 10h6.500L12 21z"/><path class="a" d="M22 10h-6.500L12 21z"/>',
    bulb: '<path class="a" d="M12 2L5 8l7 3z"/><path class="b" d="M12 2l7 6-7 3z"/><path class="b" d="M5 8l7 3v5H9z"/><path class="c" d="M19 8l-7 3v5h3z"/><path class="l" d="M9.500 19h5M10.500 22h3"/>',
    flame: '<path class="b" d="M12 2L6 11l-1 4 7 7z"/><path class="c" d="M12 2l3 6 3-1 1 8-7 7z"/><path class="a" d="M12 11l-3.500 6L12 22l3.500-5z"/>',
    soundOn: '<path class="b" d="M3 9h4v6H3z"/><path class="a" d="M7 9l6-5v16l-6-5z"/><path class="l" d="M16.500 9l2 3-2 3M19.500 6l3 6-3 6"/>',
    soundOff: '<path class="b" d="M3 9h4v6H3z"/><path class="a" d="M7 9l6-5v16l-6-5z"/><path class="l" d="M16.500 9l5 6M21.500 9l-5 6"/>',
    vibration: '<path class="a" d="M8 3h8L8 21z"/><path class="b" d="M16 3v18H8z"/><path class="l" d="M4.500 8L3 10.500 4.500 13 3 15.500M19.500 8l1.500 2.500-1.500 2.500 1.500 2.500"/>',
    sun: '<path class="a" d="M12 7l4.300 2.500v5L12 17z"/><path class="b" d="M12 7L7.700 9.500v5L12 17z"/><path class="l" d="M12 1.500v2.500M12 20v2.500M2.900 6.750L5 8M19 16l2.100 1.250M2.900 17.250L5 16M19 8l2.100-1.250"/>',
    wave: '<path class="l" d="M2 9l4-4 4 4 4-4 4 4 4-4"/><path class="l" d="M2 18l4-4 4 4 4-4 4 4 4-4"/>',
    clock: '<path class="b" d="M12 2l8.700 5v10L12 22z"/><path class="c" d="M12 2L3.300 7v10L12 22z"/><path class="l on-fill" d="M12 7v5l3.500 2"/>',
    designs: '<path class="a" d="M12 2l5 9H7z"/><path class="b" d="M6.500 12l5 9h-10z"/><path class="c" d="M17.500 12l5 9h-10z"/>',
    stats: '<path class="c" d="M3 13l5-2v10H3z"/><path class="b" d="M9.500 8l5-2v15h-5z"/><path class="a" d="M16 4l5-2v19h-5z"/>',
    profile: '<path class="a" d="M12 2l4.500 3v4.500L12 12.500 7.500 9.500V5z"/><path class="b" d="M12 14l-9 7.500h9z"/><path class="c" d="M12 14l9 7.500h-9z"/>',
    friends: '<path class="a" d="M8 4l3.500 2.300v3.400L8 12 4.500 9.700V6.300z"/><path class="b" d="M8 13.500L1 20h14z"/><path class="c" d="M17 6l2.800 1.800v2.800L17 12.400l-2.800-1.800V7.800zM16.500 14L23 20h-5.500l-3.700-3.700z"/>',
    install: '<path class="l" d="M6 2h12v20H6z"/><path class="a" d="M12 6.500l-3.500 6h3.500z"/><path class="b" d="M12 6.500l3.500 6H12z"/><path class="l" d="M10.500 18.500h3"/>',
    backup: '<path class="a" d="M12 1.500L8.500 5v7L12 15.500z"/><path class="b" d="M12 15.500L15.500 12V5L12 1.500z"/><path class="c" d="M5 9.500h14L12 17z"/><path class="l" d="M3 17v4.500h18V17"/>',
    back: '<path class="l" d="M14.500 5l-7 7 7 7"/>',
    next: '<path class="l" d="M9.500 5l7 7-7 7"/>',
    lock: '<path class="l" d="M8 11V7.500L12 4l4 3.500V11"/><path class="a" d="M5 11h14L5 21z"/><path class="b" d="M19 11v10H5z"/>',
    check: '<path class="l" d="M4.500 12.500l5 5 10-11"/>',
    shuffle: '<path class="l" d="M3 7h4l8 10h5M3 17h4l2.500-3M12.500 10L15 7h5M17.500 4l3 3-3 3M17.500 14l3 3-3 3"/>',
    strike: '<path class="l" d="M12 1.500V6M12 18v4.500M1.500 12H6M18 12h4.500"/><path class="a" d="M12 8l4 7H8z"/>',
    booster: '<path class="a" d="M12 2L4 12h8z"/><path class="b" d="M12 2l8 10h-8z"/><path class="b" d="M12 12l-8 9h8z"/><path class="c" d="M12 12l8 9h-8z"/>'
};

function icon(name) { return `<svg class="icon icon-${name}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`; }

// Im HTML steht nur <span data-icon="gear"></span>, hier kommt das Bild hinein
function fillIcons() { document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); }); }
