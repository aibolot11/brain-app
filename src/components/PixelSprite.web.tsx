import { memo, useMemo } from 'react';
import { View } from 'react-native';
import { pixels, runsOf, type Sprite } from '../lib/pixels';

/** Web: the whole sprite is one picture, so it has no seams at any zoom and moves smoothly */
function PixelSpriteBase({ rows, palette, size, outline }: Sprite) {
  const pic = useMemo(() => {
    const { grid, pal } = pixels({ rows, palette, outline });
    const w = grid[0].length;
    let body = '';
    grid.forEach((row, y) => {
      let x = 0;
      for (const { ch, n } of runsOf(row)) {
        if (pal[ch]) body += `<path fill="${pal[ch]}" d="M${x} ${y}h${n}v1h-${n}z"/>`;
        x += n;
      }
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 8}" height="${grid.length * 8}" viewBox="0 0 ${w} ${grid.length}" shape-rendering="crispEdges">${body}</svg>`;
    return { url: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, ratio: grid.length / w };
  }, [rows, palette, outline]);
  return <View style={{ width: size, height: size * pic.ratio, backgroundImage: pic.url, backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat' } as object} />;
}

export const PixelSprite = memo(PixelSpriteBase);
