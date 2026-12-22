// Tiny translation layer. ru.ts holds every key; other languages must have the same keys (checked by tsc).
// Values may contain {name} placeholders, "a|b|c" plural forms (tn) or "a|b|c" lists (tl).
import { getLocales } from 'expo-localization';
import { useSettings, getSettings, setSetting } from '../settings';
import { ru } from './ru';
import { en } from './en';
import { es } from './es';
import { pt } from './pt';
import { de } from './de';
import { fr } from './fr';
import { it } from './it';
import { tr } from './tr';
import { pl } from './pl';
import { uk } from './uk';

export type Key = keyof typeof ru;
export type Dict = Record<Key, string>;

const DICTS = { ru, en, es, pt, de, fr, it, tr, pl, uk } satisfies Record<string, Dict>;
export type Lang = keyof typeof DICTS;

/** Languages offered in Settings, named in their own language */
export const LANGS: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'ru', name: 'Русский' },
  { id: 'es', name: 'Español' },
  { id: 'pt', name: 'Português' },
  { id: 'de', name: 'Deutsch' },
  { id: 'fr', name: 'Français' },
  { id: 'it', name: 'Italiano' },
  { id: 'tr', name: 'Türkçe' },
  { id: 'pl', name: 'Polski' },
  { id: 'uk', name: 'Українська' },
];

const isLang = (x: unknown): x is Lang => typeof x === 'string' && x in DICTS;

function deviceLang(): Lang {
  // Yandex Games tells the language of its site
  const site = (globalThis as { __BRAINUP_LANG?: string }).__BRAINUP_LANG;
  if (isLang(site)) return site;
  if (site) return ['be', 'kk', 'ky', 'uz', 'tg', 'hy', 'az', 'ka', 'tk', 'mn', 'tt'].includes(site) ? 'ru' : 'en';
  try {
    for (const l of getLocales()) {
      const code = l.languageCode?.toLowerCase();
      if (isLang(code)) return code;
      if (code === 'be' || code === 'kk' || code === 'ky') return 'ru';
    }
  } catch {}
  return 'en';
}

const device = deviceLang();
export const currentLang = (): Lang => {
  const l = getSettings().lang;
  return isLang(l) ? l : device;
};
/** Re-renders when the language changes; returns the active language */
export const useLang = (): Lang => {
  const l = useSettings().lang;
  return isLang(l) ? l : device;
};
export const setLang = (l: Lang | null) => setSetting('lang', l);

const fill = (s: string, p?: Record<string, string | number>) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (k in p ? String(p[k]) : m)) : s);

export function t(key: Key, p?: Record<string, string | number>): string {
  return fill(DICTS[currentLang()][key] ?? ru[key] ?? key, p);
}

/** List value split on "|" */
export const tl = (key: Key) => t(key).split('|');

function pluralIndex(lang: Lang, n: number) {
  const a = Math.abs(n), m10 = a % 10, m100 = a % 100;
  if (lang === 'ru' || lang === 'uk') return m10 === 1 && m100 !== 11 ? 0 : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2;
  if (lang === 'pl') return a === 1 ? 0 : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2;
  if (lang === 'fr') return a < 2 ? 0 : 1;
  return a === 1 ? 0 : 1;
}

/** Plural form for n, e.g. tn('u.points', 5) → "5 очков"; forms may use {n} */
export function tn(key: Key, n: number, p?: Record<string, string | number>): string {
  const forms = t(key, p).split('|');
  const f = forms[Math.min(pluralIndex(currentLang(), n), forms.length - 1)];
  return f.includes('{n}') ? f.replace('{n}', String(n)) : `${n} ${f}`;
}

// Russian text that comes from the game engines and the online server, translated by lookup
const byRu = new Map<string, Key>((Object.keys(ru) as Key[]).filter((k) => k.startsWith('x.')).map((k) => [ru[k], k]));
export const tx = (text: string) => {
  const k = byRu.get(text);
  return k ? t(k) : text;
};
