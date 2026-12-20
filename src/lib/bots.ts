/** Computer opponents for chess and checkers, with the rating used for Elo */
export const BOTS = [
  { level: 1 as const, name: 'Лёгкий', rating: 800, xp: 30 },
  { level: 2 as const, name: 'Средний', rating: 1200, xp: 50 },
  { level: 3 as const, name: 'Сильный', rating: 1600, xp: 80 },
];
