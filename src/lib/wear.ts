// Things a pet can wear (original pixel art). Drawn on top of the pet sprite: 22 columns,
// rows 0–2 above the body, the body from row 3 (eyes on rows 10–11, the neck on rows 15–16).
// Each part is [row, first column, pixels]; '.' leaves the pixel as it is.

export type Slot = 'head' | 'neck' | 'face';
export type WearItem = { id: string; slot: Slot; price: number; ny?: boolean; parts: [number, number, string][] };

/** Colours of the wearables (capital letters, so they never clash with a pet's own colours) */
export const WEAR_COLORS: Record<string, string> = {
  R: '#e8413b',
  W: '#ffffff',
  B: '#4aa3ff',
  N: '#8a5a2b',
  K: '#15182b',
  Y: '#ffcf3f',
  G: '#2fbf71',
  P: '#ff7eb6',
  D: '#20264a',
  O: '#ff8a3d',
};

export const WEAR: WearItem[] = [
  {
    id: 'santa',
    slot: 'head',
    price: 120,
    ny: true,
    parts: [
      [0, 16, 'WW'],
      [1, 12, 'RRRRWW'],
      [2, 9, 'RRRRRRR'],
      [3, 6, 'RRRRRRRRRR'],
      [4, 4, 'WWWWWWWWWWWWWW'],
    ],
  },
  {
    id: 'beanie',
    slot: 'head',
    price: 80,
    ny: true,
    parts: [
      [0, 10, 'WW'],
      [1, 8, 'BBBBBB'],
      [2, 6, 'BWBWBWBWBW'],
      [3, 5, 'BBBBBBBBBBBB'],
      [4, 4, 'WWWWWWWWWWWWWW'],
    ],
  },
  {
    id: 'antlers',
    slot: 'head',
    price: 100,
    ny: true,
    parts: [
      [0, 3, 'N.N'],
      [0, 16, 'N.N'],
      [1, 3, 'NNN'],
      [1, 16, 'NNN'],
      [2, 4, 'NN'],
      [2, 16, 'NN'],
      [3, 5, 'NN'],
      [3, 15, 'NN'],
      [4, 6, 'N'],
      [4, 15, 'N'],
    ],
  },
  {
    id: 'scarf',
    slot: 'neck',
    price: 60,
    ny: true,
    parts: [
      [15, 2, 'RRWWRRWWRRWWRRWWRR'],
      [16, 4, 'WWRRWWRRWWRRWW'],
      [17, 12, 'RR'],
      [18, 12, 'WW'],
    ],
  },
  {
    id: 'scarf2',
    slot: 'neck',
    price: 60,
    parts: [
      [15, 2, 'GGYYGGYYGGYYGGYYGG'],
      [16, 4, 'YYGGYYGGYYGGYY'],
      [17, 12, 'GG'],
      [18, 12, 'YY'],
    ],
  },
  { id: 'bowtie', slot: 'neck', price: 50, parts: [[15, 8, 'RRYYRR'], [16, 8, 'RR..RR']] },
  {
    id: 'tophat',
    slot: 'head',
    price: 150,
    parts: [
      [0, 7, 'KKKKKKKK'],
      [1, 7, 'KKKKKKKK'],
      [2, 7, 'RRRRRRRR'],
      [3, 4, 'KKKKKKKKKKKKKK'],
    ],
  },
  {
    id: 'party',
    slot: 'head',
    price: 70,
    parts: [
      [0, 10, 'RR'],
      [1, 10, 'YY'],
      [2, 9, 'YRYY'],
      [3, 8, 'YYYRYY'],
      [4, 7, 'YRYYYRYY'],
    ],
  },
  { id: 'bow', slot: 'head', price: 60, parts: [[2, 13, 'PP.PP'], [3, 13, 'PPPPP'], [4, 13, 'PP.PP']] },
  {
    id: 'glasses',
    slot: 'face',
    price: 70,
    parts: [
      [9, 5, 'KKKK'],
      [9, 13, 'KKKK'],
      [10, 5, 'K..KKKKKK..K'],
      [11, 5, 'K..K....K..K'],
      [12, 5, 'KKKK'],
      [12, 13, 'KKKK'],
    ],
  },
  {
    id: 'shades',
    slot: 'face',
    price: 90,
    parts: [
      [9, 5, 'KKKK'],
      [9, 13, 'KKKK'],
      [10, 5, 'KDWKKKKKKDWK'],
      [11, 5, 'KDDK....KDDK'],
      [12, 5, 'KKKK'],
      [12, 13, 'KKKK'],
    ],
  },
];

export type Worn = Partial<Record<Slot, string | null>>;
export const wearById = (id: string | null | undefined) => WEAR.find((w) => w.id === id);

/** Draws the worn things over the sprite rows */
export function dress(rows: string[], worn: Worn | undefined): string[] {
  if (!worn) return rows;
  const out = [...rows];
  for (const slot of ['neck', 'face', 'head'] as Slot[]) {
    const item = wearById(worn[slot]);
    if (!item) continue;
    for (const [r, c0, px] of item.parts) {
      if (r >= out.length) continue;
      let row = out[r];
      for (let i = 0; i < px.length; i++) if (px[i] !== '.') row = row.slice(0, c0 + i) + px[i] + row.slice(c0 + i + 1);
      out[r] = row;
    }
  }
  return out;
}
