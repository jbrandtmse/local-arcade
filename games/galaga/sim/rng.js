// Game-local deterministic generator (Story 3.9) — the mulberry32 family
// over a single uint32 of plain state, the moon-patrol rng.js pattern. The
// world builder uses it for dive scheduling (docs/game-authoring.md §2);
// the getState/setState pair keeps the world rng cursor plain so snapshot()
// can carry it (AD-4: every rng cursor is plain and cursor-carrying).

export function mulberry32(seed) {
  let a = seed >>> 0;
  const next = function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.getState = () => a;
  next.setState = (s) => {
    a = s >>> 0;
  };
  return next;
}

export function makeRng(seed) {
  const r = mulberry32(seed);
  return {
    next: r,
    range: (min, max) => min + r() * (max - min),
    int: (min, max) => Math.floor(min + r() * (max - min + 1)),
    chance: (p) => r() < p,
    pick: (arr) => arr[Math.floor(r() * arr.length)],
    getState: () => r.getState(),
    setState: (s) => r.setState(s),
  };
}
