// Yandex Games SDK: ads, "game is ready", gameplay marks and pauses. Does nothing in the other builds.
// The SDK itself is started by yandex/boot.js, before the app.
import { YANDEX } from './platform';
import { holdAudio } from './sound';

type Callbacks = { onOpen?: () => void; onClose?: (shown?: boolean) => void; onError?: () => void; onOffline?: () => void; onRewarded?: () => void };
type Sdk = {
  adv: { showFullscreenAdv(o: { callbacks: Callbacks }): void; showRewardedVideo(o: { callbacks: Callbacks }): void };
  features: { LoadingAPI?: { ready(): void }; GameplayAPI?: { start(): void; stop(): void } };
  on?(e: 'game_api_pause' | 'game_api_resume', f: () => void): void;
};
const sdk = (): Sdk | undefined => (YANDEX ? (globalThis as { __ysdk?: Sdk }).__ysdk : undefined);

/** At most one full-screen ad in this time, and only after a finished game */
const GAP = 90_000;
let last = Date.now();
let finished = false;
let playing = false;
let marked = false;
let busy = false;

function mark() {
  const want = playing && !busy;
  if (want === marked) return;
  marked = want;
  const g = sdk()?.features.GameplayAPI;
  if (want) g?.start();
  else g?.stop();
}

/** A game was finished: the next time the player leaves or restarts it, an ad may be shown */
export const gameFinished = () => {
  finished = true;
};

export function setPlaying(on: boolean) {
  playing = on;
  mark();
}

export const adsReady = () => !!sdk();
export const gameReady = () => sdk()?.features.LoadingAPI?.ready();

function run(show: (cb: Callbacks) => void, done: (rewarded: boolean) => void) {
  let over = false;
  let rewarded = false;
  const end = () => {
    if (over) return;
    over = true;
    busy = false;
    holdAudio('ad', false);
    mark();
    done(rewarded);
  };
  busy = true;
  mark();
  holdAudio('ad', true);
  try {
    show({ onRewarded: () => (rewarded = true), onClose: end, onError: end, onOffline: end });
  } catch {
    end();
  }
}

/** Shows a full-screen ad if it is time for one, then calls `next` (at once when there is no ad) */
export function adBreak(next: () => void = () => {}) {
  const y = sdk();
  if (!y || busy || !finished || Date.now() - last < GAP) return next();
  finished = false;
  run(
    (callbacks) => y.adv.showFullscreenAdv({ callbacks }),
    () => {
      last = Date.now();
      next();
    },
  );
}

/** The player chose to watch an ad; true if it was watched to the reward */
export const rewardedAd = () =>
  new Promise<boolean>((resolve) => {
    const y = sdk();
    if (!y || busy) return resolve(false);
    run((callbacks) => y.adv.showRewardedVideo({ callbacks }), (ok) => {
      last = Date.now();
      resolve(ok);
    });
  });

if (YANDEX && typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => holdAudio('hidden', document.hidden));
  sdk()?.on?.('game_api_pause', () => holdAudio('api', true));
  sdk()?.on?.('game_api_resume', () => holdAudio('api', false));
}
