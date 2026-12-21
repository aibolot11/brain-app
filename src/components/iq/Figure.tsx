import { memo } from 'react';
import Svg, { Circle, G, Polygon, Rect } from 'react-native-svg';
import type { Figure as F, Shape } from '../../lib/iq/matrices';

const INK = '#e8f0ff';

function poly(n: number, r: number, start = -90) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((start + (360 / n) * i) * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}
function star(r: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = ((-90 + 36 * i) * Math.PI) / 180;
    const rr = i % 2 ? r * 0.45 : r;
    return `${(rr * Math.cos(a)).toFixed(2)},${(rr * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}

/** One shape centred at 0,0 */
function ShapeAt({ shape, r, fill, stroke }: { shape: Shape; r: number; fill: string; stroke: number }) {
  const p = { fill, stroke: INK, strokeWidth: stroke, strokeLinejoin: 'round' as const };
  if (shape === 'circle') return <Circle r={r} {...p} />;
  if (shape === 'square') return <Rect x={-r * 0.85} y={-r * 0.85} width={r * 1.7} height={r * 1.7} {...p} />;
  if (shape === 'triangle') return <Polygon points={poly(3, r * 1.1, -90)} {...p} />;
  if (shape === 'diamond') return <Polygon points={poly(4, r * 1.1, -90)} {...p} />;
  if (shape === 'hexagon') return <Polygon points={poly(6, r, 0)} {...p} />;
  return <Polygon points={star(r * 1.15)} {...p} />;
}

const SPOTS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-0.25, 0], [0.25, 0]],
  3: [[0, -0.24], [-0.25, 0.2], [0.25, 0.2]],
  4: [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]],
};

/** A matrix cell: `count` copies of the shape, filled, turned and with an optional inner figure */
function FigureBase({ f, size }: { f: F; size: number }) {
  const spots = SPOTS[f.count] ?? SPOTS[1];
  const r = (size * f.size) / (f.count === 1 ? 2.6 : 5.6);
  const stroke = Math.max(1.5, size / 40);
  return (
    <Svg width={size} height={size}>
      {spots.map(([x, y], i) => (
        <G key={i} transform={`translate(${size / 2 + x * size} ${size / 2 + y * size}) rotate(${f.rot})`}>
          <ShapeAt shape={f.shape} r={r} fill={f.fill === 'solid' ? INK : 'none'} stroke={stroke} />
          {f.fill === 'dot' && <Circle r={Math.max(2, r * 0.22)} fill={INK} />}
          {f.inner && <ShapeAt shape={f.inner} r={r * 0.45} fill="none" stroke={stroke * 0.8} />}
        </G>
      ))}
    </Svg>
  );
}
export const Figure = memo(FigureBase);
