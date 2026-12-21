import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { FadeUp, PopIn } from '../components/anim';
import { BLUE, GemCount } from '../components/GemCount';
import { Icon } from '../components/Icon';
import { Pet, petName, petSprite } from '../components/Pet';
import { PixelSprite } from '../components/PixelSprite';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { t } from '../lib/i18n';
import { useNav } from '../lib/nav';
import { PETS, petById } from '../lib/pets';
import { GEMS, useProgress } from '../lib/progress';
import { play } from '../lib/sound';
import { C } from '../lib/theme';

export default function Pets() {
  const nav = useNav();
  const { width } = useWindowDimensions();
  const { state, level, buyPet, choosePet } = useProgress();
  const [look, setLook] = useState(state.pet);
  const pet = petById(look);
  const owned = state.pets.includes(pet.id);
  const chosen = state.pet === pet.id;
  const short = pet.price - state.gems;
  const tile = Math.floor((Math.min(width, 520) - 40 - 20) / 3);

  const act = () => {
    if (chosen) return;
    if (owned) {
      play('select');
      choosePet(pet.id);
    } else if (buyPet(pet.id, pet.price)) play('levelup');
    else play('bad');
  };

  return (
    <Screen>
      <TopBar title={t('pets.title')} onBack={nav.back} right={<GemCount n={state.gems} />} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
        <PopIn key={pet.id}>
          <Pet kind={pet.id} mood="happy" level={level} size={130} say={owned ? undefined : t('pets.wantMe')} />
        </PopIn>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <PixelText size={13}>{petName(pet.id).toUpperCase()}</PixelText>
          <Text style={st.sub}>{chosen ? t('pets.yours') : owned ? t('pets.owned') : t('pets.price', { n: pet.price })}</Text>
        </View>
        {!chosen && (
          <Button
            title={owned ? t('pets.choose') : short > 0 ? t('pets.short', { n: short }) : t('pets.buy', { n: pet.price })}
            color={owned || short <= 0 ? C.good : C.cardHi}
            disabled={!owned && short > 0}
            onPress={act}
          />
        )}

        <View style={st.grid}>
          {PETS.map((p, i) => {
            const has = state.pets.includes(p.id);
            const on = look === p.id;
            return (
              <FadeUp key={p.id} delay={i * 40}>
                <Pressable
                  onPress={() => (play('tap'), setLook(p.id))}
                  accessibilityLabel={petName(p.id)}
                  style={({ pressed }) => [st.tile, { width: tile }, on && st.tileOn, pressed && { opacity: 0.8 }]}
                >
                  <View style={{ opacity: has || state.gems >= p.price ? 1 : 0.45 }}>
                    <PixelSprite rows={petSprite('happy', 1, p.id)} palette={p.colors} size={tile - 34} outline={C.bg} />
                  </View>
                  <Text style={st.name} numberOfLines={1}>{petName(p.id)}</Text>
                  {state.pet === p.id ? (
                    <PixelText size={7} color={C.good}>{t('pets.on')}</PixelText>
                  ) : has ? (
                    <PixelText size={7} color={C.sub}>{t('pets.have')}</PixelText>
                  ) : (
                    <GemCount n={p.price} size={8} />
                  )}
                </Pressable>
              </FadeUp>
            );
          })}
        </View>

        <Card style={{ gap: 8 }}>
          <PixelText size={9} color={BLUE}>{t('pets.howTitle')}</PixelText>
          {(
            [
              ['pets.howPlay', GEMS.play],
              ['pets.howRecord', GEMS.record],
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
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  sub: { color: C.sub, fontSize: 13, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { alignItems: 'center', gap: 6, paddingVertical: 10, backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
  tileOn: { borderColor: C.warn, backgroundColor: C.cardHi },
  name: { color: C.text, fontSize: 12 },
  how: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
