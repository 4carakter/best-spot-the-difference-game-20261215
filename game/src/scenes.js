// Level table and the pool of hidden differences. A difference names one
// painted element; the right-hand picture applies its change to that element.
// Coordinates live in scene space: x 0..580, y 0..520 (one panel).

export const SCENE_W = 580;
export const SCENE_H = 520;

export const LEVELS = [
  { name: 'First Light', diffs: 5, seconds: 130, hints: 3, theme: 0 },
  { name: 'Market Morning', diffs: 6, seconds: 120, hints: 3, theme: 1 },
  { name: 'Golden Hour', diffs: 7, seconds: 115, hints: 2, theme: 2 },
  { name: 'Lantern Dusk', diffs: 8, seconds: 110, hints: 2, theme: 3 },
  { name: 'Harbor Night', diffs: 10, seconds: 105, hints: 2, theme: 4 },
];

// x, y = centre of the changed element; r = generous click radius.
export const DIFFERENCES = [
  { id: 'sun',        x: 108, y: 92,  r: 44, label: 'the sun changed size' },
  { id: 'cloud',      x: 300, y: 66,  r: 46, label: 'a cloud vanished' },
  { id: 'birds',      x: 432, y: 96,  r: 42, label: 'one bird flew away' },
  { id: 'snowcap',    x: 196, y: 196, r: 40, label: 'the snow cap melted' },
  { id: 'lamp',       x: 502, y: 150, r: 36, label: 'the lighthouse lamp changed' },
  { id: 'stripes',    x: 502, y: 238, r: 38, label: 'the lighthouse stripes changed' },
  { id: 'flag',       x: 150, y: 252, r: 36, label: 'the harbour flag changed colour' },
  { id: 'window',     x: 84,  y: 302, r: 34, label: 'a cottage window went dark' },
  { id: 'smoke',      x: 132, y: 238, r: 36, label: 'the chimney smoke stopped' },
  { id: 'sail',       x: 250, y: 330, r: 48, label: 'the big sail changed colour' },
  { id: 'boatwindow', x: 392, y: 392, r: 36, label: 'the little boat lost its window light' },
  { id: 'buoy',       x: 470, y: 420, r: 34, label: 'the buoy changed colour' },
  { id: 'crates',     x: 92,  y: 452, r: 42, label: 'a crate went missing' },
  { id: 'lantern',    x: 330, y: 452, r: 36, label: 'a dock lantern went out' },
  { id: 'cat',        x: 212, y: 472, r: 36, label: 'the dock cat wandered off' },
  { id: 'sign',       x: 522, y: 462, r: 38, label: 'the sign arrow flipped' },
  { id: 'palm',       x: 42,  y: 210, r: 42, label: 'the palm lost a frond' },
  { id: 'bucket',     x: 428, y: 474, r: 32, label: 'the bucket changed colour' },
];

// Deterministic shuffle so a level always hides the same set, in a fair spread.
function seededOrder(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const idx = DIFFERENCES.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

export function differencesForLevel(levelIndex) {
  const level = LEVELS[levelIndex];
  const order = seededOrder(20261215 + levelIndex * 7919);
  const picked = [];
  for (const i of order) {
    const d = DIFFERENCES[i];
    // Keep markers from crowding each other.
    if (picked.some((p) => Math.hypot(p.x - d.x, p.y - d.y) < 78)) continue;
    picked.push(d);
    if (picked.length >= level.diffs) break;
  }
  // If spacing starved the level, top up with whatever remains.
  for (const i of order) {
    if (picked.length >= level.diffs) break;
    if (!picked.includes(DIFFERENCES[i])) picked.push(DIFFERENCES[i]);
  }
  return picked.map((d) => ({ ...d, found: false }));
}
