// Difference definitions per level. Each difference has a position + radius in panel coordinates
// and a short label. The `variant` key is what the altered panel reads to draw differently.
// A 'moved' difference also carries altX/altY — the altered-panel position — so the hit test
// (input.js) accepts a click near either the original spot or the moved spot.

export const LEVEL_DIFFERENCES = {
  level1: [
    { id: 'extraStar', x: 195, y: 55, r: 20, kind: 'extra', label: 'An extra star shines' },
    { id: 'lanternColor', x: 360, y: 120, r: 28, kind: 'colour', variant: { color: '#6ff0c9', glow: 'rgba(111,240,201,0.5)' }, label: 'A lantern glows teal instead of amber' },
    { id: 'awningStripe', x: 128, y: 186, r: 26, kind: 'colour', variant: { color: '#f0b64a' }, label: 'One awning stripe is golden not red' },
    { id: 'bowlMissing', x: 150, y: 236, r: 24, kind: 'missing', label: 'A bowl of noodles is gone' },
    { id: 'priceChanged', x: 43, y: 186, r: 30, kind: 'text', variant: { text: '8' }, label: 'The price board says 8 not 5' },
    { id: 'catMoved', x: 505, y: 250, altX: 180, altY: 200, r: 32, kind: 'moved', variant: { x: 180, y: 200 }, label: 'The cat moved to the left stall' },
    { id: 'balloonMissing', x: 590, y: 170, r: 28, kind: 'missing', label: 'A purple balloon has drifted away' },
    { id: 'arrowFlipped', x: 300, y: 110, r: 36, kind: 'flipped', label: 'The signpost arrow points left' },
  ],
  level2: [
    { id: 'extraStar', x: 195, y: 55, r: 18, kind: 'extra', label: 'An extra star shines' },
    { id: 'lanternColor', x: 360, y: 120, r: 26, kind: 'colour', variant: { color: '#6ff0c9', glow: 'rgba(111,240,201,0.5)' }, label: 'A lantern glows teal instead of amber' },
    { id: 'awningStripe', x: 128, y: 186, r: 24, kind: 'colour', variant: { color: '#f0b64a' }, label: 'One awning stripe is golden not red' },
    { id: 'bowlMissing', x: 150, y: 236, r: 22, kind: 'missing', label: 'A bowl of noodles is gone' },
    { id: 'priceChanged', x: 43, y: 186, r: 28, kind: 'text', variant: { text: '8' }, label: 'The price board says 8 not 5' },
    { id: 'catMoved', x: 505, y: 250, altX: 180, altY: 200, r: 30, kind: 'moved', variant: { x: 180, y: 200 }, label: 'The cat moved to the left stall' },
    { id: 'balloonMissing', x: 590, y: 170, r: 26, kind: 'missing', label: 'A purple balloon has drifted away' },
    { id: 'arrowFlipped', x: 300, y: 110, r: 34, kind: 'flipped', label: 'The signpost arrow points left' },
    { id: 'jarMissing', x: 452, y: 155, r: 22, kind: 'missing', label: 'A teal jar is missing from the shelf' },
    { id: 'extraCrate', x: 340, y: 240, r: 24, kind: 'extra', label: 'An extra crate is stacked' },
  ],
  level3: [
    { id: 'extraStar', x: 195, y: 55, r: 16, kind: 'extra', label: 'An extra star shines' },
    { id: 'lanternColor', x: 360, y: 120, r: 24, kind: 'colour', variant: { color: '#6ff0c9', glow: 'rgba(111,240,201,0.5)' }, label: 'A lantern glows teal instead of amber' },
    { id: 'awningStripe', x: 128, y: 186, r: 22, kind: 'colour', variant: { color: '#f0b64a' }, label: 'One awning stripe is golden not red' },
    { id: 'bowlMissing', x: 150, y: 236, r: 20, kind: 'missing', label: 'A bowl of noodles is gone' },
    { id: 'priceChanged', x: 43, y: 186, r: 26, kind: 'text', variant: { text: '8' }, label: 'The price board says 8 not 5' },
    { id: 'catMoved', x: 505, y: 250, altX: 180, altY: 200, r: 28, kind: 'moved', variant: { x: 180, y: 200 }, label: 'The cat moved to the left stall' },
    { id: 'balloonMissing', x: 590, y: 170, r: 24, kind: 'missing', label: 'A purple balloon has drifted away' },
    { id: 'arrowFlipped', x: 300, y: 110, r: 32, kind: 'flipped', label: 'The signpost arrow points left' },
    { id: 'jarMissing', x: 452, y: 155, r: 20, kind: 'missing', label: 'A teal jar is missing from the shelf' },
    { id: 'extraCrate', x: 340, y: 240, r: 22, kind: 'extra', label: 'An extra crate is stacked' },
    { id: 'starMissing', x: 285, y: 32, r: 18, kind: 'missing', label: 'A star has vanished from the sky' },
    { id: 'windowLit', x: 180, y: 150, r: 18, kind: 'colour', variant: { lit: true }, label: 'A window is lit that should be dark' },
    { id: 'umbrellaPattern', x: 440, y: 186, r: 30, kind: 'colour', variant: { pattern: 'teal' }, label: 'The umbrella stripes are teal not red' },
    { id: 'extraSteam', x: 445, y: 180, r: 22, kind: 'extra', label: 'Extra steam rises from the cart' },
    { id: 'moonFlip', x: 520, y: 50, r: 36, kind: 'flipped', label: 'The moon crescent faces the other way' },
    { id: 'lightBulbColor', x: 400, y: 55, r: 28, kind: 'colour', variant: { color: '#6ff0c9' }, label: 'A string-light bulb is teal not amber' },
    { id: 'hatColor', x: 240, y: 262, r: 24, kind: 'colour', variant: { color: '#59c8e8' }, label: 'A visitor wears a teal hat' },
  ],
};

/** Every difference of one level, in the order the game counts them. */
export function differencesFor(levelId) {
  return LEVEL_DIFFERENCES[levelId] ?? [];
}

/** One difference by level and id, for the scene painters that anchor art to its spot. */
export function differenceById(levelId, id) {
  return differencesFor(levelId).find((difference) => difference.id === id) ?? null;
}

/** The point a hint or a marker circles: the difference's own centre. */
export function centreOf(difference) {
  return { x: difference.x, y: difference.y };
}