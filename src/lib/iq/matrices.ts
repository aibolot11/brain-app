// Original "matrix reasoning" items: a 3×3 grid of figures that follow row rules; the last cell is
// missing and the player picks it from 8 options. Items are generated from a seed; the test is adaptive.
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
  [['count', 'prog'], ['shape', 'three'], ['fill', 'three'], ['size', 'three']],
  [['rot', 'prog'], ['count', 'sum'], ['fill', 'three'], ['size', 'three']],
  [['shape', 'three'], ['inner', 'three'], ['fill', 'three'], ['size', 'three'], ['count', 'prog']],
  [['count', 'sum'], ['shape', 'three'], ['inner', 'three'], ['fill', 'three'], ['size', 'three']],
];
export const LEVELS = PLANS.length;
/** Number of answer options (8, as in the harder classic matrix tests: a blind guess is right 1 time in 8) */
export const OPTIONS = 8;

const same = (a: Figure, b: Figure) => a.shape === b.shape && a.count === b.count && a.size === b.size && a.fill === b.fill && a.rot === b.rot && a.inner === b.inner;

/** Another value of one attribute (never the current one) */
function alt(f: Figure, a: Attr, g: R, noSolid: boolean): Figure {
  const d = { ...f };
  if (a === 'shape') d.shape = g.pick(SHAPES.filter((s) => s !== f.shape));
  if (a === 'inner') d.inner = g.pick(SHAPES.filter((s) => s !== f.inner));
  if (a === 'count') d.count = g.pick([1, 2, 3, 4].filter((n) => n !== f.count));
  if (a === 'size') d.size = g.pick([0.55, 0.75, 0.95].filter((n) => n !== f.size));
  if (a === 'fill') d.fill = g.pick(FILLS.filter((x) => x !== f.fill && !(noSolid && x === 'solid')));
  if (a === 'rot') d.rot = g.pick(ROTS.filter((x) => x !== f.rot));
  return d;
}

export function makeItem(level: number, seed: number): Item {
  const g = rng(seed);
  const plan = PLANS[Math.max(0, Math.min(level, PLANS.length - 1))];
  const base: Figure = { shape: g.pick(SHAPES), count: 1, size: 0.75, fill: g.pick(FILLS), rot: 0, inner: null };
  const cells: Figure[] = Array.from({ length: 9 }, () => ({ ...base }));
  for (const [attr, rule] of plan) {
    const vs = values(attr, rule, g);
    cells.forEach((c, i) => ((c as any)[attr] = vs[i]));
  }
  // only a triangle shows every turn clearly (a turned square or circle can look unchanged)
  const turns = plan.some(([a]) => a === 'rot');
  const inner = plan.some(([a]) => a === 'inner');
  if (turns) cells.forEach((c) => (c.shape = 'triangle'));
  if (inner) cells.forEach((c) => c.fill === 'solid' && (c.fill = 'empty')); // keep the inner figure visible

  const right = cells[8];
  // Balanced distractors: pick 3 attributes (the rule ones first) and an other value for each, then
  // take all 2×2×2 combinations. Every value then shows in exactly 4 of the 8 options, so the answer
  // cannot be found by "pick the most common features" without solving the matrix.
  const used = g.shuffle(plan.map(([a]) => a));
  const spare = g.shuffle((['count', 'size', 'fill', 'shape'] as Attr[]).filter((a) => !used.includes(a) && !(turns && a === 'shape')));
  const axes = [...used, ...spare].slice(0, 3);
  const alts = axes.map((a) => alt(right, a, g, inner));
  const opts: Figure[] = [];
  for (let m = 0; m < 8; m++) {
    const f = { ...right };
    axes.forEach((a, i) => m & (1 << i) && ((f as any)[a] = (alts[i] as any)[a]));
    opts.push(f);
  }
  const options = g.shuffle(opts);
  return { cells, options, answer: options.findIndex((o) => same(o, right)), level };
}

/** A fixed form: `n` items from easiest to hardest (used for the practice items and tests) */
export function makeTest(seed: number, n = 24): Item[] {
  return Array.from({ length: n }, (_, i) => makeItem(Math.floor((i * PLANS.length) / n), seed * 1000 + i));
}

/*
 * Scoring: item response theory (3-parameter logistic model) on the IQ scale (mean 100, SD 15).
 * Each level has a difficulty b; the chance to solve it is c + (1 - c) / (1 + e^(-a(θ - b))),
 * with c = 1/8 for a blind guess. The ability θ is the mean of the posterior (EAP) with the
 * population as the prior, N(100, 15), and its SD gives the measurement error.
 */
export const LEVEL_IQ = [60, 66, 72, 78, 84, 90, 95, 100, 105, 110, 115, 120, 126, 132, 138, 145];
const A = 1.7 / 15;
const GUESS = 1 / OPTIONS;
/** Extra uncertainty because the difficulties are set by design, not measured on a large norm group */
const MODEL_SE = 4;
export type Resp = { level: number; right: boolean; ms?: number; skip?: boolean };

const pRight = (iq: number, level: number) => GUESS + (1 - GUESS) / (1 + Math.exp(-A * (iq - LEVEL_IQ[level])));

export function estimate(resp: Resp[]): { iq: number; se: number; lo: number; hi: number } {
  let sw = 0;
  let sm = 0;
  let s2 = 0;
  for (let iq = 40; iq <= 170; iq += 0.5) {
    let ll = -((iq - 100) ** 2) / (2 * 15 ** 2);
    for (const r of resp) {
      const p = pRight(iq, r.level);
      ll += Math.log(r.right ? p : 1 - p);
    }
    const w = Math.exp(ll);
    sw += w;
    sm += w * iq;
    s2 += w * iq * iq;
  }
  const mean = sm / sw;
  const se = Math.sqrt(Math.max(0, s2 / sw - mean * mean));
  const all = Math.sqrt(se * se + MODEL_SE * MODEL_SE);
  const iq = Math.round(Math.min(150, Math.max(50, mean)));
  // 90% range
  return { iq, se: all, lo: Math.round(Math.max(45, mean - 1.645 * all)), hi: Math.round(Math.min(160, mean + 1.645 * all)) };
}

/** Fisher information of a level at ability iq */
function info(iq: number, level: number) {
  const p = pRight(iq, level);
  return (A * A * (p - GUESS) ** 2 * (1 - p)) / ((1 - GUESS) ** 2 * p);
}

/**
 * Adaptive choice of the next item: the level that measures best at the current estimate (each
 * level at most 3 times; one of the two best at random so retakes differ). The first item is easy.
 */
export function nextLevel(resp: Resp[], g: R): number {
  if (!resp.length) return 3;
  const { iq } = estimate(resp);
  const uses = (l: number) => resp.filter((r) => r.level === l).length;
  const ranked = LEVEL_IQ.map((_, l) => l)
    .filter((l) => uses(l) < 3)
    .sort((x, y) => info(iq, y) - info(iq, x));
  return ranked.length > 1 && g.r() < 0.3 ? ranked[1] : ranked[0] ?? 0;
}

/** Old results (before the adaptive test) were kept without a range */
export function estimateIQ(items: Item[], right: boolean[]): number {
  return estimate(items.map((it, i) => ({ level: it.level, right: right[i] }))).iq;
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
