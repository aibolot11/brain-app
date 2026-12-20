import { t } from './i18n';

/** Computer opponents for chess and checkers, with the rating used for Elo */
const bot = <L extends 1 | 2 | 3>(level: L, rating: number, xp: number) => ({
  level,
  rating,
  xp,
  get name() {
    return t(`bot.${level}`);
  },
});

export const BOTS = [
  bot(1, 800, 30),
  bot(2, 1200, 50),
  bot(3, 1600, 80),
];
