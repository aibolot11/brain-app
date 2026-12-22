import { Alert, Platform } from 'react-native';
import { t } from './i18n';
import { YANDEX } from './platform';

/** Browsers may block confirm() inside a frame of another site, so Yandex Games gets our own window */
function ask(title: string, message: string, buttons: [string, boolean][]): Promise<boolean> {
  return new Promise((resolve) => {
    const el = (tag: string, css: string, text = '') => {
      const e = document.createElement(tag);
      e.style.cssText = css;
      e.textContent = text;
      return e;
    };
    const back = el('div', 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(8,10,26,.75)');
    const box = el('div', 'max-width:360px;width:100%;background:#262b52;border:3px solid #3e478f;padding:20px;font-family:system-ui,sans-serif;color:#e8f0ff');
    box.setAttribute('role', 'dialog');
    if (title) box.append(el('div', 'font:12px/20px PressStart2P_400Regular,monospace;margin-bottom:12px', title));
    box.append(el('div', 'font-size:15px;line-height:22px;margin-bottom:18px', message));
    const row = el('div', 'display:flex;gap:10px');
    for (const [label, value] of buttons) {
      const b = el('button', `flex:1;padding:14px 8px;border:3px solid #3e478f;cursor:pointer;color:#fff;font:700 15px system-ui,sans-serif;background:${value ? '#ff5c8a' : '#1b1f3a'}`, label);
      b.onclick = () => (back.remove(), resolve(value));
      row.append(b);
    }
    box.append(row);
    back.append(box);
    document.body.append(back);
  });
}

/** Yes/no question: a native alert on phones, the browser's confirm() on the web */
export function confirmAsk(title: string, message: string, ok: string): Promise<boolean> {
  if (YANDEX) return ask(title, message, [[t('c.cancel'), false], [ok, true]]);
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    return Promise.resolve(!!globalThis.confirm?.(`${title}\n\n${message}`));
  }
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: t('c.cancel'), style: 'cancel', onPress: () => resolve(false) },
      { text: ok, style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}

export function notify(message: string) {
  if (YANDEX) return void ask('', message, [['OK', true]]);
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    globalThis.alert?.(message);
  } else Alert.alert(message);
}
