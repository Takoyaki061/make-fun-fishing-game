// Seeded PRNG so screenshot staging and play-tests are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function pickWeighted(rng, items, weightOf) {
  let total = 0;
  for (const it of items) total += weightOf(it);
  let roll = rng() * total;
  for (const it of items) { roll -= weightOf(it); if (roll <= 0) return it; }
  return items[items.length - 1];
}
