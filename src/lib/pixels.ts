export type Sprite = { rows: string[]; palette: Record<string, string>; size: number; outline?: string };

/** The final grid and colors of a sprite, with its outline drawn in */
export function pixels({ rows, palette, outline }: Omit<Sprite, 'size'>) {
  let grid = rows;
  if (outline) {
    const w = rows[0].length + 2;
    const pad = '.'.repeat(w);
    const padded = [pad, ...rows.map((r) => `.${r}.`), pad];
    const filled = (r: number, c: number) => palette[padded[r]?.[c]] !== undefined;
    grid = padded.map((row, r) =>
      [...row]
        .map((ch, c) => (palette[ch] !== undefined ? ch : filled(r - 1, c) || filled(r + 1, c) || filled(r, c - 1) || filled(r, c + 1) ? '#' : '.'))
        .join(''),
    );
  }
  const pal = outline ? { ...palette, '#': outline } : palette;
  return { grid, pal };
}

/** Neighbours of one color in a row, merged */
export function runsOf(row: string) {
  const runs: { ch: string; n: number }[] = [];
  for (const ch of row) {
    const last = runs[runs.length - 1];
    if (last && last.ch === ch) last.n++;
    else runs.push({ ch, n: 1 });
  }
  return runs;
}
