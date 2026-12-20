import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { GameRunner } from '../../components/GameRunner';
import { Button, Screen } from '../../components/ui';
import { gameById } from '../../lib/games';
import { C } from '../../lib/theme';

export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const meta = gameById(String(id));
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!meta) {
    return (
      <Screen style={{ justifyContent: 'center', gap: 16 }}>
        <Text style={{ color: C.text, fontSize: 20, textAlign: 'center' }}>Игра не найдена</Text>
        <Button title="На главную" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  return <GameRunner meta={meta} onExit={exit} />;
}
