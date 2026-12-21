// Board colour themes (our own palettes). The choice is kept in settings.
import { useSettings } from './settings';

/** price: gems in the shop (0 = free for everyone) */
export type BoardTheme = { id: string; light: string; dark: string; frame: string; price?: number; ny?: boolean };

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'forest', light: '#e8e6c9', dark: '#6e9455', frame: '#46663a' },
  { id: 'night', light: '#c9d1ff', dark: '#6070d8', frame: '#3d4590' },
  { id: 'wood', light: '#ecd3a8', dark: '#a8744a', frame: '#6b4122' },
  { id: 'candy', light: '#ffe2ec', dark: '#d9688f', frame: '#a3214a' },
  { id: 'ice', light: '#e4f1f8', dark: '#6a9cc4', frame: '#2a6fd6' },
  { id: 'xmas', light: '#f3efe0', dark: '#3f8f5a', frame: '#c0392b', price: 150, ny: true },
  { id: 'snow', light: '#ffffff', dark: '#9cc3e6', frame: '#5d8fc4', price: 120, ny: true },
  { id: 'mint', light: '#eafff4', dark: '#5cc3a0', frame: '#2f8f6f', price: 100 },
  { id: 'gold', light: '#fff3c4', dark: '#c9a227', frame: '#8a6d0b', price: 250 },
];

export const boardTheme = (id?: string) => BOARD_THEMES.find((x) => x.id === id) ?? BOARD_THEMES[0];
export const useBoardTheme = () => boardTheme(useSettings().board);
export const ownsTheme = (th: BoardTheme, owned: string[] = []) => !th.price || owned.includes(th.id);
/** The next theme the player has (free ones and bought ones) */
export const nextTheme = (id?: string, owned: string[] = []) => {
  const mine = BOARD_THEMES.filter((th) => ownsTheme(th, owned));
  return mine[(mine.indexOf(boardTheme(id)) + 1) % mine.length].id;
};
