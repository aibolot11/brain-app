import { memo } from 'react';
import { View } from 'react-native';
import { pixels, runsOf, type Sprite } from '../lib/pixels';

/**
 * Draws pixel art from rows of characters. `palette` maps a character to a color;
 * '.' (or any unmapped character) is transparent. With `outline`, every transparent
 * cell touching a filled one becomes the outline color (sprites are padded by 1 to fit it).
 */
function PixelSpriteBase({ rows, palette, size, outline }: Sprite) {
  const { grid, pal } = pixels({ rows, palette, outline });
  const px = size / grid[0].length;
  // neighbours overlap a little, or a scaled screen shows thin lines between them
  const over = Math.max(0.4, Math.min(1, px * 0.25));
  return (
    <View style={{ width: size, height: px * grid.length }}>
      {grid.map((row, r) => {
        const runs = runsOf(row);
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
