// Achievements shown on the profile. All are worked out from what the app already stores.
import type { IconName } from '../components/Icon';
import type { Key } from './i18n';

export type BadgeInput = {
  plays: number;
  streak: number;
  level: number;
  brain: number;
  workoutDays: number;
  chessWins: number;
  checkersWins: number;
  puzzlesSolved: number;
  puzzleRating: number;
  rushBest: number;
  onlineWins: number;
  iq: boolean;
  account: boolean;
};

export type Badge = { id: string; icon: IconName; title: Key; desc: Key; have: number; need: number };

const B = (id: string, icon: IconName, have: number, need: number): Badge => ({
  id,
  icon,
  title: `bd.${id}` as Key,
  desc: `bd.${id}D` as Key,
  have: Math.min(have, need),
  need,
});

export function badges(x: BadgeInput): Badge[] {
  return [
    B('first', 'play', x.plays, 1),
    B('plays100', 'bolt', x.plays, 100),
    B('streak7', 'fire', x.streak, 7),
    B('streak30', 'fire', x.streak, 30),
    B('level10', 'star', x.level, 10),
    B('brain700', 'brain', x.brain, 700),
    B('workout10', 'check', x.workoutDays, 10),
    B('chess', 'crown', x.chessWins, 1),
    B('checkers', 'disc', x.checkersWins, 1),
    B('puzzles50', 'target', x.puzzlesSolved, 50),
    B('puzzle1600', 'medal', x.puzzleRating, 1600),
    B('rush15', 'rocket', x.rushBest, 15),
    B('online', 'swords', x.onlineWins, 1),
    B('online10', 'trophy', x.onlineWins, 10),
    B('iq', 'gem', x.iq ? 1 : 0, 1),
    B('account', 'key', x.account ? 1 : 0, 1),
  ];
}
