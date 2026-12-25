import { Text } from 'react-native';
import { GameRunner } from '../../components/GameRunner';
import { Button, Screen } from '../../components/ui';
import { gameById } from '../../lib/games';
import { useNav } from '../../lib/nav';
import { C } from '../../lib/theme';
import { t } from '../../lib/i18n';

export default function GameScreen() {
  const nav = useNav();
  const id = nav.params.id;
  const meta = gameById(String(id));
  const exit = nav.back;

  if (!meta) {
    return (
      <Screen style={{ justifyContent: 'center', gap: 16 }}>
        <Text style={{ color: C.text, fontSize: 20, textAlign: 'center' }}>{t('g.notFound')}</Text>
        <Button title={t('c.home')} onPress={() => nav.replace('/')} />
      </Screen>
    );
  }
  return <GameRunner meta={meta} onExit={exit} onOther={(id) => nav.replace(`/game/${id}`)} />;
}
