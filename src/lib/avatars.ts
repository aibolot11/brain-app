// Player avatars: one of our pixel icons on a coloured tile, stored as "icon.colour", e.g. "ghost.3".
// Shared with the server, which accepts only these values.
export const AVATAR_ICONS = [
  'brain', 'ghost', 'cactus', 'mushroom', 'fish', 'rocket', 'crown', 'star', 'fire', 'moon',
  'sun', 'cherry', 'donut', 'apple', 'ball', 'gem', 'key', 'bell', 'tree', 'heart',
] as const;
export const AVATAR_COLORS = ['#ff5c8a', '#ff8a3d', '#ffcf3f', '#3ddc97', '#4dc3ff', '#6b7cff', '#b48cff', '#30366a'] as const;
export const DEFAULT_AVATAR = 'brain.5';

export type AvatarIcon = (typeof AVATAR_ICONS)[number];

export function parseAvatar(a: string | null | undefined): { icon: AvatarIcon; color: number } {
  const [icon, c] = String(a ?? DEFAULT_AVATAR).split('.');
  const ok = (AVATAR_ICONS as readonly string[]).includes(icon);
  const color = Number(c);
  return { icon: (ok ? icon : 'brain') as AvatarIcon, color: Number.isInteger(color) && color >= 0 && color < AVATAR_COLORS.length ? color : 5 };
}

export const validAvatar = (a: unknown) => typeof a === 'string' && /^[a-z]{2,12}\.[0-7]$/.test(a) && (AVATAR_ICONS as readonly string[]).includes(a.split('.')[0]);
