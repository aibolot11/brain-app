// Phone app: plays the pre-rendered WAV files (scripts/make-sounds.mjs). The web uses sound.web.ts.
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { festive } from './season';
import { getSettings } from './settings';
import type { SoundName } from './soundSpecs';
import { vibe } from './vibe';

const FILES: Record<string, number> = {
  tap: require('../../assets/sounds/tap.wav'),
  ok: require('../../assets/sounds/ok.wav'),
  bad: require('../../assets/sounds/bad.wav'),
  start: require('../../assets/sounds/start.wav'),
  finish: require('../../assets/sounds/finish.wav'),
  record: require('../../assets/sounds/record.wav'),
  move: require('../../assets/sounds/move.wav'),
  capture: require('../../assets/sounds/capture.wav'),
  check: require('../../assets/sounds/check.wav'),
  win: require('../../assets/sounds/win.wav'),
  lose: require('../../assets/sounds/lose.wav'),
  draw: require('../../assets/sounds/draw.wav'),
  pet: require('../../assets/sounds/pet.wav'),
  levelup: require('../../assets/sounds/levelup.wav'),
  tick: require('../../assets/sounds/tick.wav'),
  select: require('../../assets/sounds/select.wav'),
  coin: require('../../assets/sounds/coin.wav'),
  whoosh: require('../../assets/sounds/whoosh.wav'),
  pop: require('../../assets/sounds/pop.wav'),
  count: require('../../assets/sounds/count.wav'),
  combo: require('../../assets/sounds/combo.wav'),
  up0: require('../../assets/sounds/up0.wav'),
  up1: require('../../assets/sounds/up1.wav'),
  up2: require('../../assets/sounds/up2.wav'),
  up3: require('../../assets/sounds/up3.wav'),
  up4: require('../../assets/sounds/up4.wav'),
  up5: require('../../assets/sounds/up5.wav'),
  up6: require('../../assets/sounds/up6.wav'),
  up7: require('../../assets/sounds/up7.wav'),
  note0: require('../../assets/sounds/note0.wav'),
  note1: require('../../assets/sounds/note1.wav'),
  note2: require('../../assets/sounds/note2.wav'),
  note3: require('../../assets/sounds/note3.wav'),
  note4: require('../../assets/sounds/note4.wav'),
  note5: require('../../assets/sounds/note5.wav'),
  note6: require('../../assets/sounds/note6.wav'),
  note7: require('../../assets/sounds/note7.wav'),
  note8: require('../../assets/sounds/note8.wav'),
  note9: require('../../assets/sounds/note9.wav'),
  note10: require('../../assets/sounds/note10.wav'),
  note11: require('../../assets/sounds/note11.wav'),
  note12: require('../../assets/sounds/note12.wav'),
  note13: require('../../assets/sounds/note13.wav'),
  note14: require('../../assets/sounds/note14.wav'),
  note15: require('../../assets/sounds/note15.wav'),
};
/** New Year bells (scripts/make-sounds.mjs), used in the festive season */
const NY_FILES: Record<string, number> = {
  tap: require('../../assets/sounds/ny_tap.wav'),
  select: require('../../assets/sounds/ny_select.wav'),
  ok: require('../../assets/sounds/ny_ok.wav'),
  coin: require('../../assets/sounds/ny_coin.wav'),
  start: require('../../assets/sounds/ny_start.wav'),
  finish: require('../../assets/sounds/ny_finish.wav'),
  record: require('../../assets/sounds/ny_record.wav'),
  win: require('../../assets/sounds/ny_win.wav'),
  levelup: require('../../assets/sounds/ny_levelup.wav'),
  pet: require('../../assets/sounds/ny_pet.wav'),
};

// Play with the silent switch on too (sound has its own switch in Settings), mixed with the user's music
setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});

const players: Record<string, AudioPlayer> = {};

export function play(name: SoundName) {
  vibe(name);
  if (!getSettings().sound || !FILES[name]) return;
  const ny = festive() && NY_FILES[name];
  const key = ny ? `ny_${name}` : name;
  try {
    const p = (players[key] ??= createAudioPlayer(ny || FILES[name]));
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {
    // sound is optional
  }
}

/** Only the web build can be paused by ads */
export function holdAudio(_why: string, _on: boolean) {}
