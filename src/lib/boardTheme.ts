// Board colour themes (our own palettes). The choice is kept in settings.
import { useSettings } from './settings';

export type BoardTheme = { id: string; light: string; dark: string; frame: string };

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'forest', light: '#e8e6c9', dark: '#6e9455', frame: '#46663a' },
  { id: 'night', light: '#c9d1ff', dark: '#6070d8', frame: '#3d4590' },
  { id: 'wood', light: '#ecd3a8', dark: '#a8744a', frame: '#6b4122' },
  { id: 'candy', light: '#ffe2ec', dark: '#d9688f', frame: '#a3214a' },
  { id: 'ice', light: '#e4f1f8', dark: '#6a9cc4', frame: '#2a6fd6' },
];

export const boardTheme = (id?: string) => BOARD_THEMES.find((x) => x.id === id) ?? BOARD_THEMES[0];
export const useBoardTheme = () => boardTheme(useSettings().board);
export const nextTheme = (id?: string) => BOARD_THEMES[(BOARD_THEMES.indexOf(boardTheme(id)) + 1) % BOARD_THEMES.length].id;
