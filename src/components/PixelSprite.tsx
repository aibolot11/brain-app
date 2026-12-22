import { memo } from 'react';
import { View } from 'react-native';

/**
 * Draws pixel art from rows of characters. `palette` maps a character to a color;
 * '.' (or any unmapped character) is transparent. With `outline`, every transparent
 * cell touching a filled one becomes the outline color (sprites are padded by 1 to fit it).
 */
function PixelSpriteBase({ rows, palette, size, outline }: { rows: string[]; palette: Record<string, string>; size: number; outline?: string }) {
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
  const px = size / grid[0].length;
  // neighbours overlap a little, or a scaled screen shows thin lines between them
  const over = Math.max(0.4, Math.min(1, px * 0.25));
  return (
    <View style={{ width: size, height: px * grid.length }}>
      {grid.map((row, r) => {
        // merge runs of the same color into one view
        const runs: { ch: string; n: number }[] = [];
        for (const ch of row) {
          const last = runs[runs.length - 1];
          if (last && last.ch === ch) last.n++;
          else runs.push({ ch, n: 1 });
        }
        return (
          <View key={r} style={{ flexDirection: 'row', height: px + over, marginBottom: -over }}>
            {runs.map((run, i) => (
              <View key={i} style={{ width: px * run.n + (i < runs.length - 1 ? over : 0), marginRight: i < runs.length - 1 ? -over : 0, backgroundColor: pal[run.ch] ?? 'transparent' }} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

export const PixelSprite = memo(PixelSpriteBase);
