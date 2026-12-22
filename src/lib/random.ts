export const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = <T,>(arr: readonly T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** 4 answer options around the correct number, shuffled */
export const numberOptions = (answer: number, spread = 5): number[] => {
  const set = new Set<number>([answer]);
  let guard = 0;
  while (set.size < 4 && guard++ < 100) {
    const d = rand(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    // a negative choice next to a positive answer gives itself away
    if (answer < 0 || answer + d >= 0) set.add(answer + d);
  }
  return shuffle([...set]);
};

/** Day seed-based picker so the daily workout is stable for a given day */
export const seeded = (seed: number) => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
