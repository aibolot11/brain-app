// Original "matrix reasoning" items: a 3×3 grid of figures that follow row rules; the last cell is
// missing and the player picks it from 6 options. Items are generated from a seed, easiest first.
// Rules: constant, progression (+1 per column), "three of each" (every row a permutation of three
// values), and for the hardest items count arithmetic (third = first + second).

export type Shape = 'circle' | 'square' | 'triangle' | 'diamond' | 'hexagon' | 'star';
export type Fill = 'empty' | 'dot' | 'solid';
export type Figure = { shape: Shape; count: number; size: number; fill: Fill; rot: number; inner: Shape | null };
export type Item = { cells: Figure[]; options: Figure[]; answer: number; level: number };

const SHAPES: Shape[] = ['circle', 'square', 'triangle', 'diamond', 'hexagon', 'star'];
const FILLS: Fill[] = ['empty', 'dot', 'solid'];
const ROTS = [0, 45, 90, 135];

/** Small seeded random generator (mulberry32) */
export function rng(seed: number) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    r,
    int: (n: number) => Math.floor(r() * n),
    pick: <T,>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)],
    shuffle: <T,>(xs: T[]): T[] => {
      const a2 = xs.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
  };
}
type R = ReturnType<typeof rng>;

type Attr = 'shape' | 'count' | 'size' | 'fill' | 'rot' | 'inner';
type Rule = 'const' | 'prog' | 'three' | 'sum';

/** values of one attribute for the 9 cells (row-major) */
function values(attr: Attr, rule: Rule, g: R): any[] {
  const pool: any[] =
    attr === 'shape' || attr === 'inner' ? SHAPES : attr === 'count' ? [1, 2, 3, 4] : attr === 'size' ? [0.55, 0.75, 0.95] : attr === 'fill' ? FILLS : ROTS;
  const out: any[] = [];
  if (rule === 'const') {
    // the same in a row, rows differ
    const vs = g.shuffle(pool).slice(0, 3);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push(vs[r]);
  } else if (rule === 'prog') {
    // +1 step along the row (counts 1-2-3 / 2-3-4, sizes small→large, rotation +45°)
    const max = pool.length - 3;
    for (let r = 0; r < 3; r++) {
      const start = g.int(max + 1);
      for (let c = 0; c < 3; c++) out.push(pool[start + c]);
    }
  } else if (rule === 'three') {
    // each row holds the same three values in another order (a Latin square)
    const vs = g.shuffle(pool).slice(0, 3);
    const shift = g.r() < 0.5 ? 1 : 2;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push(vs[(c + r * shift) % 3]);
  } else {
    // count: third = first + second
    for (let r = 0; r < 3; r++) {
      const a = 1 + g.int(2);
      const b = 1 + g.int(4 - a);
      out.push(a, b, a + b);
    }
  }
  return out;
}

/** What varies at each level (0 = easiest). Harder levels change more attributes with harder rules. */
const PLANS: [Attr, Rule][][] = [
  [['shape', 'const']],
  [['count', 'prog']],
  [['shape', 'three'], ['fill', 'const']],
  [['count', 'prog'], ['fill', 'three']],
  [['shape', 'three'], ['size', 'prog'], ['fill', 'const']],
  [['rot', 'prog'], ['fill', 'three'], ['size', 'const']],
  [['count', 'sum'], ['shape', 'three']],
  [['shape', 'three'], ['fill', 'three'], ['count', 'prog']],
  [['inner', 'three'], ['shape', 'three'], ['fill', 'const'], ['count', 'const']],
  [['count', 'sum'], ['fill', 'three'], ['rot', 'prog']],
  [['shape', 'three'], ['inner', 'three'], ['fill', 'three'], ['size', 'prog']],
  [['count', 'sum'], ['shape', 'three'], ['fill', 'three'], ['inner', 'three']],
];
export const LEVELS = PLANS.length;

const same = (a: Figure, b: Figure) => a.shape === b.shape && a.count === b.count && a.size === b.size && a.fill === b.fill && a.rot === b.rot && a.inner === b.inner;

/** A wrong answer: the right figure with one attribute changed (so it cannot be guessed by elimination) */
function distractor(f: Figure, attrs: Attr[], g: R): Figure {
  const a = g.pick(attrs);
  const d = { ...f };
  if (a === 'shape') d.shape = g.pick(SHAPES.filter((s) => s !== f.shape));
  if (a === 'inner') d.inner = g.pick([null, ...SHAPES].filter((s) => s !== f.inner));
  if (a === 'count') d.count = g.pick([1, 2, 3, 4].filter((n) => n !== f.count));
  if (a === 'size') d.size = g.pick([0.55, 0.75, 0.95].filter((n) => n !== f.size));
  if (a === 'fill') d.fill = g.pick(FILLS.filter((x) => x !== f.fill));
  if (a === 'rot') d.rot = g.pick(ROTS.filter((x) => x !== f.rot));
  return d;
}

export function makeItem(level: number, seed: number): Item {
  const g = rng(seed);
  const plan = PLANS[Math.min(level, PLANS.length - 1)];
  const base: Figure = { shape: g.pick(SHAPES), count: 1, size: 0.75, fill: g.pick(FILLS), rot: 0, inner: null };
  const cells: Figure[] = Array.from({ length: 9 }, () => ({ ...base }));
  for (const [attr, rule] of plan) {
    const vs = values(attr, rule, g);
    cells.forEach((c, i) => ((c as any)[attr] = vs[i]));
  }
  // only a triangle shows every turn clearly (a turned square or circle can look unchanged)
  const turns = plan.some(([a]) => a === 'rot');
  if (turns) cells.forEach((c) => (c.shape = 'triangle'));
  if (plan.some(([a]) => a === 'inner')) cells.forEach((c) => c.fill === 'solid' && (c.fill = 'empty')); // keep the inner figure visible

  const right = cells[8];
  // distractors mostly change an attribute the rules use, sometimes another one
  const used = plan.map(([a]) => a);
  const other: Attr[] = (['shape', 'count', 'fill', 'size'] as Attr[]).filter((a) => !used.includes(a));
  const opts: Figure[] = [right];
  let guard = 0;
  while (opts.length < 6 && guard++ < 200) {
    const d = distractor(right, g.r() < 0.8 || !other.length ? used : other, g);
    if (turns && d.shape !== 'triangle') continue;
    if (plan.some(([a]) => a === 'inner') && d.fill === 'solid') continue;
    if (!opts.some((o) => same(o, d))) opts.push(d);
  }
  const options = g.shuffle(opts);
  return { cells, options, answer: options.findIndex((o) => same(o, right)), level };
}

/** A full test: `n` items from easiest to hardest. A different seed gives a different (equal) form. */
export function makeTest(seed: number, n = 24): Item[] {
  return Array.from({ length: n }, (_, i) => makeItem(Math.floor((i * PLANS.length) / n), seed * 1000 + i));
}

/**
 * IQ estimate from the answers (Rasch model): each level has a difficulty on the IQ scale; we find
 * the ability that best explains which items were right. Mean 100, SD 15, kept within 55..145.
 */
export const LEVEL_IQ = [62, 70, 78, 86, 93, 100, 106, 112, 118, 124, 131, 138];
export function estimateIQ(items: Item[], right: boolean[]): number {
  const k = 1.7 / 15; // slope per IQ point
  let best = 100;
  let bestLL = -Infinity;
  for (let iq = 55; iq <= 145; iq++) {
    let ll = -((iq - 100) ** 2) / (2 * 30 ** 2); // gentle pull towards the middle for very short tests
    items.forEach((it, i) => {
      const p = 1 / (1 + Math.exp(-k * (iq - LEVEL_IQ[it.level])));
      const pp = 1 / 6 + (5 / 6) * p; // guessing: 1 of 6 options
      ll += Math.log(right[i] ? pp : 1 - pp);
    });
    if (ll > bestLL) {
      bestLL = ll;
      best = iq;
    }
  }
  return best;
}

/** Share of people with a lower IQ (normal distribution), in percent */
export function percentile(iq: number): number {
  const z = (iq - 100) / 15;
  // Abramowitz–Stegun approximation of the normal CDF
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return Math.round((z > 0 ? 1 - p : p) * 1000) / 10;
}
