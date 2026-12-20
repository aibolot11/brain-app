import React from 'react';
import { GameId } from '../lib/games';
import { GameProps } from './types';
import MemoryGame from './MemoryGame';
import ReactionGame from './ReactionGame';
import MathGame from './MathGame';
import StroopGame from './StroopGame';
import SequenceGame from './SequenceGame';
import OddGame from './OddGame';
import PairsGame from './PairsGame';
import CompareGame from './CompareGame';

export const GAME_COMPONENTS: Record<GameId, React.ComponentType<GameProps>> = {
  memory: MemoryGame,
  reaction: ReactionGame,
  math: MathGame,
  stroop: StroopGame,
  sequence: SequenceGame,
  odd: OddGame,
  pairs: PairsGame,
  compare: CompareGame,
};
