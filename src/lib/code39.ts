/**
 * Minimal Code 39 encoder. Produces real, scannable bars for short
 * uppercase strings such as the customer code "PQ-067054".
 * Pattern: 9 elements per character (bar, space, bar…), "w" = wide.
 */
const PATTERNS: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn",
  "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw",
  "8": "wnnwnnwnn", "9": "nnwwnnwnn", A: "wnnnnwnnw", B: "nnwnnwnnw",
  C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn", F: "nnwnwwnnn",
  G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn",
  K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww",
  O: "wnnnwnnwn", P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn",
  S: "nnwnnnwwn", T: "nnnnwnwwn", U: "wwnnnnnnw", V: "nwwnnnnnw",
  W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn", Z: "nwwnwnnnn",
  "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "*": "nwnnwnwnn",
};

export interface Bar {
  x: number;
  width: number;
}

/** Returns bars in module units plus the total width. */
export function encodeCode39(value: string, wide = 2.5): { bars: Bar[]; width: number } {
  const text = `*${value.toUpperCase()}*`;
  const bars: Bar[] = [];
  let x = 0;
  for (const char of text) {
    const pattern = PATTERNS[char];
    if (!pattern) continue;
    for (let i = 0; i < pattern.length; i++) {
      const w = pattern[i] === "w" ? wide : 1;
      if (i % 2 === 0) bars.push({ x, width: w });
      x += w;
    }
    x += 1; // inter-character gap
  }
  return { bars, width: x - 1 };
}
