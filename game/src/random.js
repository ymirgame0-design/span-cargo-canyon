// Deterministic randomness so a seed always rebuilds the same terrain and challenge, which is what
// makes the staged screenshots repeatable.
export function createRandom(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    // xorshift32: fast, good enough for level layout, never zero.
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
