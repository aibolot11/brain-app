import { Pressable, Text, View } from 'react-native';
import { t } from '../lib/i18n';
import type { PlayerCard } from '../lib/online/client';
import { C } from '../lib/theme';
import { Avatar } from './Avatar';
import { PixelText } from './ui';

/** Last online games of a player: opponent, game, result and rating change */
export function GameList({ card, onOpen }: { card: PlayerCard; onOpen?: (id: string) => void }) {
  const me = card.profile.id;
  if (!card.games.length) return <Text style={{ color: C.sub, fontSize: 13 }}>{t('pf.noGames')}</Text>;
  return (
    <View style={{ gap: 6 }}>
      {card.games.map((g) => {
        const side = g.white === me ? 'w' : 'b';
        const oppId = side === 'w' ? g.black : g.white;
        const opp = card.opponents.find((o) => o.id === oppId);
        const res = g.result === 'draw' ? 'd' : g.result === side ? 'w' : 'l';
        const delta = side === 'w' ? g.white_delta : g.black_delta;
        const color = res === 'w' ? C.good : res === 'l' ? C.bad : C.sub;
        return (
          <Pressable
            key={g.id}
            disabled={!oppId || !onOpen}
            onPress={() => oppId && onOpen?.(oppId)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}
          >
            <Avatar value={opp?.avatar} size={30} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 14 }} numberOfLines={1}>
                {opp?.nick ?? '—'}
              </Text>
              <Text style={{ color: C.sub, fontSize: 11 }}>
                {g.kind === 'chess' ? t('b.chess') : t('b.checkers')} · {new Date(g.updated_at).toLocaleDateString()}
              </Text>
            </View>
            <PixelText size={9} color={color}>
              {res === 'w' ? t('pf.win') : res === 'l' ? t('pf.loss') : t('pf.draw')}
              {g.rated && delta != null ? ` ${delta >= 0 ? '+' : ''}${delta}` : ''}
            </PixelText>
          </Pressable>
        );
      })}
    </View>
  );
}
