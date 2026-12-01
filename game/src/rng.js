/**
 * rng.js — a tiny seeded random-number generator for Sunpatch Garden.
 *
 * The game needs a little chance (rainy days, drifting clouds, the odd weed)
 * but the screenshots must come out the same every time they are staged, so
 * all randomness flows through this one generator, seeded per scene. It is a
 * mulberry32: small, fast, and good enough for weather, not for secrets.
 */

/**
 * Build a generator from an integer seed. Every call to the returned
 * function yields the next pseudo-random number in [0, 1), and the same seed
 * always yields the same sequence. A seed of 0 is treated as 1 so the
 * generator never sits stuck on zero.
 */
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pick an integer in [min, max] from `rng`, inclusive on both ends.
 */
export function pickInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/**
 * Chance helper: true with probability `p` (0 to 1) from `rng`.
 */
export function chance(rng, p) {
  return rng() < p;
}

/**
 * Pick one element of `items` at random from `rng`.
 */
export function pickOne(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
