import { GameMeta } from '../lib/games';

export type GameProps = {
  meta: GameMeta;
  onFinish: (score: number) => void;
  onQuit: () => void;
};
