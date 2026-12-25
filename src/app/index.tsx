// Main screen: five tabs with a bar at the bottom — Home, Trainers, Games, Rating, Profile.
import { useState } from 'react';
import { View } from 'react-native';
import { HomeTab } from '../components/tabs/HomeTab';
import { GamesTab } from '../components/tabs/GamesTab';
import { RatingTab } from '../components/tabs/RatingTab';
import { Tab, TabBar, TABS } from '../components/tabs/TabBar';
import { TrainersTab } from '../components/tabs/TrainersTab';
import { Screen } from '../components/ui';
import { useWide } from '../lib/useWide';
import { useNav } from '../lib/nav';
import { useProgress } from '../lib/progress';
import { useFestive } from '../lib/season';
import { FadeUp } from '../components/anim';
import { BadgeWatcher } from '../components/BadgeToast';
import { Snow } from '../components/Winter';
import ProfileScreen from './profile';

// remembered while the app runs, so coming back from a game opens the same tab
let lastTab: Tab = 'home';

export default function Main() {
  const nav = useNav();
  const { ready } = useProgress();
  const ny = useFestive();
  const { wide } = useWide();
  const fromLink = TABS.find((x) => x.id === nav.params.tab)?.id;
  const [tab, setTabState] = useState<Tab>(fromLink ?? lastTab);
  const setTab = (x: Tab) => {
    lastTab = x;
    setTabState(x);
  };
  if (!ready) return <Screen>{null}</Screen>;

  return (
    <Screen wide style={wide && { flexDirection: 'row-reverse', gap: 24 }}>
      <FadeUp key={tab} style={{ flex: 1 }}>
        {tab === 'home' && <HomeTab focused />}
        {tab === 'trainers' && <TrainersTab />}
        {tab === 'games' && <GamesTab />}
        {tab === 'rating' && <RatingTab focused />}
        {tab === 'profile' && <ProfileScreen embedded />}
      </FadeUp>
      <TabBar tab={tab} onChange={setTab} />
      {ny && <Snow />}
      <BadgeWatcher />
    </Screen>
  );
}
