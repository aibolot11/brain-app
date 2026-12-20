import { memo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { PIECE_SVG } from './svgPieces';

function ChessPieceBase({ piece, size }: { piece: string; size: number }) {
  return <SvgXml xml={PIECE_SVG[piece]} width={size} height={size} />;
}
export const ChessPiece = memo(ChessPieceBase);

// Smooth round checkers with a ring, and a gold crown mark for kings
function CheckerPieceBase({ piece, size }: { piece: string; size: number }) {
  const white = piece.toLowerCase() === 'w';
  const king = piece === piece.toUpperCase();
  const d = size * 0.84;
  const fill = white ? '#f8f4ea' : '#2b2b2b';
  const edge = white ? '#9c9483' : '#000000';
  return (
    <View style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: fill, borderWidth: Math.max(2, d * 0.06), borderColor: edge, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 2, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}>
      <View style={{ width: d * 0.62, height: d * 0.62, borderRadius: d, borderWidth: Math.max(1.5, d * 0.04), borderColor: white ? '#cfc6b2' : '#555', alignItems: 'center', justifyContent: 'center' }}>
        {king && <View style={{ width: d * 0.3, height: d * 0.3, borderRadius: d, backgroundColor: '#f0b429', borderWidth: 1.5, borderColor: '#a8730d' }} />}
      </View>
    </View>
  );
}
export const CheckerPiece = memo(CheckerPieceBase);
