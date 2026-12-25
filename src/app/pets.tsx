import { adsReady, rewardedAd } from '../lib/ads';
import type React from 'react';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FadeUp, PopIn } from '../components/anim';
import { BLUE, GemCount } from '../components/GemCount';
import { Icon } from '../components/Icon';
import { Pet, petName, petSprite } from '../components/Pet';
import { PixelSprite } from '../components/PixelSprite';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { BOARD_THEMES, boardTheme, ownsTheme } from '../lib/boardTheme';
import { Key, t } from '../lib/i18n';
import { useNav } from '../lib/nav';
import { PETS, petById } from '../lib/pets';
import { FREEZE, GEMS, useProgress } from '../lib/progress';
import { useFestive } from '../lib/season';
import { setSetting, useSettings } from '../lib/settings';
import { useWide } from '../lib/useWide';
import { Two } from '../components/Two';
import { play } from '../lib/sound';
import { C } from '../lib/theme';
import { WEAR, WEAR_COLORS, wearById } from '../lib/wear';

type Tab = 'pets' | 'wear' | 'boards' | 'bonus';
const TABS: Tab[] = ['pets', 'wear', 'boards', 'bonus'];
const NY_COLOR = '#ff6b6b';

/** The shop: pets, things to wear, board themes and streak freezes, all for gems */
export default function Shop() {
  const nav = useNav();
  const { wide, width } = useWide();
  const { state, level, buy, buyPet, choosePet, putOn } = useProgress();
  const settings = useSettings();
  const ny = useFestive();
  const [tab, setTab] = useState<Tab>(() => (TABS.includes(nav.params.tab as Tab) ? (nav.params.tab as Tab) : 'pets'));
  const [lookPet, setLookPet] = useState(state.pet);
  const [lookItem, setLookItem] = useState<string | null>(null);
  const [lookBoard, setLookBoard] = useState(boardTheme(settings.board).id);
  const tile = wide ? Math.floor((Math.min(width, 1180) - 48 - 24) / 6 - 8) : Math.floor((Math.min(width, 520) - 40 - 20) / 3);
  const colors = (id: string) => ({ ...WEAR_COLORS, ...petById(id).colors });

  // what the big preview shows
  const item = wearById(lookItem);
  const previewWear = tab === 'wear' && item ? { ...state.wear, [item.slot]: item.id } : state.wear;
  const previewPet = tab === 'pets' ? lookPet : state.pet;

  const buyOr = (ok: boolean) => play(ok ? 'levelup' : 'bad');

  const header = (
    <>
      <PopIn key={`${previewPet}-${lookItem}-${tab}`}>
        <Pet kind={previewPet} worn={previewWear} mood="happy" level={level} size={wide ? 190 : 118} say={tab === 'pets' && !state.pets.includes(previewPet) ? t('pets.wantMe') : undefined} />
      </PopIn>
    </>
  );

  let body: React.ReactNode = null; // the preview and its button
  let tiles: React.ReactNode = null;
  if (tab === 'pets') {
    const pet = petById(lookPet);
    const owned = state.pets.includes(pet.id);
    const chosen = state.pet === pet.id;
    const short = pet.price - state.gems;
    body = (
      <>
        {header}
        <Title name={petName(pet.id)} sub={chosen ? t('pets.yours') : owned ? t('pets.owned') : t('pets.price', { n: pet.price })} />
        {!chosen && (
          <Action
            owned={owned}
            short={short}
            price={pet.price}
            ownedLabel={t('pets.choose')}
            onPress={() => (owned ? (play('select'), choosePet(pet.id)) : buyOr(buyPet(pet.id, pet.price)))}
          />
        )}
      </>
    );
    tiles = (
        <View style={st.grid}>
          {PETS.map((p, i) => (
            <Tile
              key={p.id}
              i={i}
              width={tile}
              on={lookPet === p.id}
              label={petName(p.id)}
              ny={p.ny && ny}
              dim={!state.pets.includes(p.id) && state.gems < p.price}
              status={state.pet === p.id ? 'on' : state.pets.includes(p.id) ? 'have' : p.price}
              onPress={() => setLookPet(p.id)}
            >
              <PixelSprite rows={petSprite('happy', 1, p.id)} palette={colors(p.id)} size={tile - 34} outline={C.bg} />
            </Tile>
          ))}
        </View>
    );
  } else if (tab === 'wear') {
    const owned = !!item && state.items.includes(item.id);
    const worn = !!item && state.wear[item.slot] === item.id;
    body = (
      <>
        {header}
        {item ? (
          <>
            <Title name={t(`wr.${item.id}` as Key)} sub={worn ? t('wr.worn') : owned ? t('pets.owned') : t('pets.price', { n: item.price })} />
            {worn ? (
              <Button title={t('wr.takeOff')} onPress={() => (play('tap'), putOn(item.slot, null))} />
            ) : (
              <Action
                owned={owned}
                short={item.price - state.gems}
                price={item.price}
                ownedLabel={t('wr.putOn')}
                onPress={() => {
                  if (owned) return play('select'), putOn(item.slot, item.id);
                  const ok = buy('item', item.id, item.price);
                  buyOr(ok);
                  if (ok) putOn(item.slot, item.id);
                }}
              />
            )}
          </>
        ) : (
          <Text style={[st.sub, { textAlign: 'center' }]}>{t('wr.pick')}</Text>
        )}
      </>
    );
    tiles = (
        <View style={st.grid}>
          {WEAR.map((w, i) => {
            const has = state.items.includes(w.id);
            return (
              <Tile
                key={w.id}
                i={i}
                width={tile}
                on={lookItem === w.id}
                label={t(`wr.${w.id}` as Key)}
                ny={w.ny && ny}
                dim={!has && state.gems < w.price}
                status={state.wear[w.slot] === w.id ? 'on' : has ? 'have' : w.price}
                onLabel={t('wr.worn').toUpperCase()}
                onPress={() => setLookItem(w.id)}
              >
                <PixelSprite rows={petSprite('happy', 1, state.pet, { [w.slot]: w.id })} palette={colors(state.pet)} size={tile - 34} outline={C.bg} />
              </Tile>
            );
          })}
        </View>
    );
  } else if (tab === 'boards') {
    const th = boardTheme(lookBoard);
    const owned = ownsTheme(th, state.boards);
    const chosen = boardTheme(settings.board).id === th.id;
    const big = wide ? 300 : Math.min(width - 40, 260);
    body = (
      <>
        <PopIn key={th.id} style={{ alignItems: 'center' }}>
          <MiniBoard th={th} size={big} n={6} />
        </PopIn>
        <Title name={t(`bt.${th.id}` as Key)} sub={chosen ? t('bt.chosen') : owned ? t('pets.owned') : t('pets.price', { n: th.price ?? 0 })} />
        {!chosen && (
          <Action
            owned={owned}
            short={(th.price ?? 0) - state.gems}
            price={th.price ?? 0}
            ownedLabel={t('pets.choose')}
            onPress={() => {
              if (owned) return play('select'), setSetting('board', th.id);
              const ok = buy('board', th.id, th.price ?? 0);
              buyOr(ok);
              if (ok) setSetting('board', th.id);
            }}
          />
        )}
      </>
    );
    tiles = (
        <View style={st.grid}>
          {BOARD_THEMES.map((b, i) => {
            const has = ownsTheme(b, state.boards);
            return (
              <Tile
                key={b.id}
                i={i}
                width={tile}
                on={lookBoard === b.id}
                label={t(`bt.${b.id}` as Key)}
                ny={b.ny && ny}
                dim={!has && state.gems < (b.price ?? 0)}
                status={boardTheme(settings.board).id === b.id ? 'on' : has ? 'have' : (b.price ?? 0)}
                onPress={() => setLookBoard(b.id)}
              >
                <MiniBoard th={b} size={tile - 34} n={4} />
              </Tile>
            );
          })}
        </View>
    );
  } else {
    const full = state.freezes >= FREEZE.max;
    body = (
      <Card style={{ gap: 10, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="fire" size={34} />
          <Icon name="snowflake" size={34} />
        </View>
        <PixelText size={12}>{t('fz.title')}</PixelText>
        <Text style={[st.sub, { textAlign: 'center' }]}>{t('fz.about')}</Text>
        <PixelText size={9} color={BLUE}>{t('fz.stock', { n: state.freezes, max: FREEZE.max })}</PixelText>
        <Button
          title={full ? t('fz.full') : state.gems < FREEZE.price ? t('pets.short', { n: FREEZE.price - state.gems }) : t('pets.buy', { n: FREEZE.price })}
          color={!full && state.gems >= FREEZE.price ? C.good : C.cardHi}
          disabled={full || state.gems < FREEZE.price}
          onPress={() => buyOr(buy('freeze', 'freeze', FREEZE.price))}
          style={{ alignSelf: 'stretch' }}
        />
      </Card>
    );
  }

  return (
    <Screen wide>
      <TopBar title={t('shop.title')} onBack={nav.back} right={<GemCount n={state.gems} />} />
      <View style={st.tabs}>
        {TABS.map((k) => (
          <Pressable key={k} onPress={() => (play('tap'), setTab(k))} style={[st.tab, tab === k && st.tabOn]} accessibilityRole="tab">
            <PixelText size={7} color={tab === k ? C.bg : C.sub}>{t(`shop.${k}` as Key)}</PixelText>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 30, paddingTop: 12 }} showsVerticalScrollIndicator={false}>
        <Two
          left={
            <>
              {body}
              {wide && adsReady() && <AdCard />}
            </>
          }
          right={
            <>
              {tiles}
              {!wide && adsReady() && <AdCard />}
        <Card style={{ gap: 8 }}>
          <PixelText size={9} color={BLUE}>{t('pets.howTitle')}</PixelText>
          {(
            [
              ['pets.howPlay', GEMS.play],
              ['pets.howRecord', GEMS.record],
              ['pets.howStar', GEMS.star],
              ['pets.howBadge', GEMS.badge],
              ['pets.howWin', GEMS.win],
              ['pets.howPlan', GEMS.plan],
              ['pets.howLevel', GEMS.level],
            ] as const
          ).map(([k, n]) => (
            <View key={k} style={st.how}>
              <Text style={[st.sub, { flex: 1 }]}>{t(k)}</Text>
              <PixelText size={9} color={BLUE}>+{n}</PixelText>
            </View>
          ))}
        </Card>
            </>
          }
        />
      </ScrollView>
    </Screen>
  );
}

/** Watch an ad for gems (Yandex Games only; the button says it is an ad) */
function AdCard() {
  const { addGems } = useProgress();
  const [state, setState] = useState<'idle' | 'busy' | 'none'>('idle');
  const watch = async () => {
    setState('busy');
    const ok = await rewardedAd();
    if (ok) {
      play('coin');
      addGems(GEMS.ad);
    }
    setState(ok ? 'idle' : 'none');
  };
  return (
    <Card style={{ gap: 10, borderColor: BLUE }}>
      <Button title={t('ad.watch', { n: GEMS.ad })} color={C.warn} disabled={state === 'busy'} onPress={watch} />
      {state === 'none' && <Text style={[st.sub, { textAlign: 'center' }]}>{t('ad.none')}</Text>}
    </Card>
  );
}

function Title({ name, sub }: { name: string; sub: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <PixelText size={13}>{name.toUpperCase()}</PixelText>
      <Text style={st.sub}>{sub}</Text>
    </View>
  );
}

function Action({ owned, short, price, ownedLabel, onPress }: { owned: boolean; short: number; price: number; ownedLabel: string; onPress: () => void }) {
  return (
    <Button
      title={owned ? ownedLabel : short > 0 ? t('pets.short', { n: short }) : t('pets.buy', { n: price })}
      color={owned || short <= 0 ? C.good : C.cardHi}
      disabled={!owned && short > 0}
      onPress={onPress}
    />
  );
}

function Tile({ i, width, on, label, ny, dim, status, onLabel, onPress, children }: { i: number; width: number; on: boolean; label: string; ny?: boolean; dim: boolean; status: 'on' | 'have' | number; onLabel?: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <FadeUp delay={i * 30}>
      <Pressable
        onPress={() => (play('tap'), onPress())}
        accessibilityLabel={label}
        style={({ pressed }) => [st.tile, { width }, on && st.tileOn, pressed && { opacity: 0.8 }]}
      >
        {ny && (
          <View style={st.nyTag}>
            <Icon name="snowflake" size={12} />
          </View>
        )}
        <View style={{ opacity: dim ? 0.45 : 1 }}>{children}</View>
        <Text style={st.name} numberOfLines={1}>{label}</Text>
        {status === 'on' ? (
          <PixelText size={7} color={C.good}>{onLabel ?? t('pets.on')}</PixelText>
        ) : status === 'have' ? (
          <PixelText size={7} color={C.sub}>{t('pets.have')}</PixelText>
        ) : status === 0 ? (
          <PixelText size={7} color={C.sub}>{t('bt.free')}</PixelText>
        ) : (
          <GemCount n={status} size={8} />
        )}
      </Pressable>
    </FadeUp>
  );
}

function MiniBoard({ th, size, n }: { th: { light: string; dark: string; frame: string }; size: number; n: number }) {
  const cell = (size - 8) / n;
  return (
    <View style={{ width: size, height: size, borderWidth: 4, borderColor: th.frame, flexDirection: 'row', flexWrap: 'wrap' }}>
      {Array.from({ length: n * n }, (_, k) => (
        <View key={k} style={{ width: cell, height: cell, backgroundColor: (Math.floor(k / n) + (k % n)) % 2 ? th.dark : th.light }} />
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  sub: { color: C.sub, fontSize: 13, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { alignItems: 'center', gap: 6, paddingVertical: 10, backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
  tileOn: { borderColor: C.warn, backgroundColor: C.cardHi },
  name: { color: C.text, fontSize: 12, paddingHorizontal: 4 },
  how: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderWidth: 3, borderColor: C.border, backgroundColor: C.card },
  tabOn: { backgroundColor: C.warn, borderColor: C.warn },
  nyTag: { position: 'absolute', top: 4, right: 4, borderWidth: 2, borderColor: NY_COLOR, padding: 1, backgroundColor: C.bg, zIndex: 2 },
});
