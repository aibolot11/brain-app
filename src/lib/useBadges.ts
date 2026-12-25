import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { useAccount } from './account';
import { badges } from './badges';
import { usePuzzleStore } from './chess/puzzleStore';
import { YANDEX } from './platform';
import { useProgress } from './progress';

/** All badges with the player's progress towards them */
export function useBadges() {
  const acc = useAccount();
  const { state, level, streak, brainScore } = useProgress();
  const pz = usePuzzleStore();
  const [iqDone, setIqDone] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem('brainup:iq')
      .then((r) => setIqDone(!!r && JSON.parse(r).length > 0))
      .catch(() => {});
  }, []);
  return badges({
    plays: state.plays.length,
    streak,
    level,
    brain: brainScore,
    workoutDays: state.workoutDays.length,
    chessWins: state.board.chess.w,
    checkersWins: state.board.checkers.w,
    puzzlesSolved: state.board.puzzles.w,
    puzzleRating: state.ratings.puzzles,
    rushBest: pz.rushBest,
    onlineWins: acc.profile?.wins ?? 0,
    iq: iqDone,
    account: !!acc.email,
  }).filter((b) => !(YANDEX && ['online', 'online10', 'account'].includes(b.id)));
}
