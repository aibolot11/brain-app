import { Platform, useWindowDimensions } from 'react-native';

/** Computer screens (web only): side menu, big boards with a panel next to them */
export function useWide() {
  const { width, height } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= 900 && width > height * 1.1;
  return {
    wide,
    width,
    height,
    /** side of the big square (a board, the IQ matrix) under the top bar, next to a 360 px panel */
    big: Math.floor(Math.min(height - 104, width - 460, 760)),
    /** width limit for a grid of square cells so that all rows fit (no limit on phones) */
    gridMax: (cols: number, rows: number, extra = 190) => (wide ? Math.floor(Math.min(600, ((height - extra) * cols) / rows)) : undefined),
  };
}
