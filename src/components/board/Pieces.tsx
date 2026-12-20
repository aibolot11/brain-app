import { memo } from 'react';
import { PixelSprite } from '../PixelSprite';

// 10×10 masks: 'x' body, 'e' detail; outline is added automatically.
const CHESS: Record<string, string[]> = {
  p: ['..........', '..........', '....xx....', '...xxxx...', '....xx....', '....xx....', '...xxxx...', '..xxxxxx..', '..xxxxxx..', '..........'],
  r: ['..........', '..x.xx.x..', '..xxxxxx..', '...xxxx...', '...xexx...', '...xexx...', '...xxxx...', '..xxxxxx..', '..xxxxxx..', '..........'],
  n: ['..........', '...xx.....', '..xxxxx...', '..xexxxx..', '.xxxxxxxx.', '.xx..xxxx.', '....xxxx..', '...xxxxx..', '..xxxxxx..', '..........'],
  b: ['....xx....', '...xxxx...', '...xxex...', '...xexx...', '...xxxx...', '....xx....', '...xxxx...', '..xxxxxx..', '..xxxxxx..', '..........'],
  q: ['.x..xx..x.', '.xx.xx.xx.', '.xxxxxxxx.', '..xxeexx..', '...xxxx...', '...xxxx...', '...xxxx...', '..xxxxxx..', '.xxxxxxxx.', '..........'],
  k: ['....xx....', '...xxxx...', '....xx....', '..xxxxxx..', '.xxxexxxx.', '..xxxxxx..', '...xxxx...', '...xxxx...', '..xxxxxx..', '.xxxxxxxx.'],
};

const WHITE = { x: '#f6f1e3', e: '#8c7f6a' };
const BLACK = { x: '#3b3561', e: '#ff8fb1' };

function ChessPieceBase({ piece, size }: { piece: string; size: number }) {
  const white = piece === piece.toUpperCase();
  return <PixelSprite rows={CHESS[piece.toLowerCase()]} palette={white ? WHITE : BLACK} size={size} outline={white ? '#1b1f3a' : '#0b0c18'} />;
}
export const ChessPiece = memo(ChessPieceBase);

const DISC = ['..........', '...xxxx...', '..xxxxxx..', '.xxhhhxxx.', '.xxhxxxxx.', '.xxxxxxxx.', '.xxxxxxxx.', '..xxxxxx..', '...xxxx...', '..........'];
const KING = ['..........', '...xxxx...', '..xxxxxx..', '.xxexexex.', '.xxeeeeex.', '.xxeeeeex.', '.xxxxxxxx.', '..xxxxxx..', '...xxxx...', '..........'];

function CheckerPieceBase({ piece, size }: { piece: string; size: number }) {
  const white = piece.toLowerCase() === 'w';
  const king = piece === piece.toUpperCase();
  const pal = white ? { x: '#f6f1e3', h: '#ffffff', e: '#ffcf3f' } : { x: '#c2304f', h: '#ff8fb1', e: '#ffcf3f' };
  return <PixelSprite rows={king ? KING : DISC} palette={pal} size={size} outline={white ? '#1b1f3a' : '#0b0c18'} />;
}
export const CheckerPiece = memo(CheckerPieceBase);
