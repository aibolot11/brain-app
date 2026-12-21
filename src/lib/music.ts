// Phone app: loops assets/music/theme.wav (rendered by scripts/make-music.py). The web uses music.web.ts.
import { createAudioPlayer, AudioPlayer } from 'expo-audio';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useFestive } from './season';
import { useSettings } from './settings';

let player: AudioPlayer | null = null;
let playerNy = false;
const getPlayer = (ny: boolean) => {
  if (player && playerNy !== ny) {
    player.pause();
    player.remove();
    player = null;
  }
  if (!player) {
    playerNy = ny;
    player = createAudioPlayer(ny ? require('../../assets/music/ny.wav') : require('../../assets/music/theme.wav'));
    player.loop = true;
    player.volume = 0.45;
  }
  return player;
};

/** Plays the background music while it is on in Settings and the app is open */
export function useMusic() {
  const on = useSettings().music;
  const ny = useFestive();
  useEffect(() => {
    const sync = (state = AppState.currentState) => {
      try {
        if (on && state === 'active') getPlayer(ny).play();
        else player?.pause();
      } catch {
        // music is optional
      }
    };
    sync();
    const sub = AppState.addEventListener('change', sync);
    return () => {
      sub.remove();
      player?.pause();
    };
  }, [on, ny]);
}
