import { Alert, Platform } from 'react-native';
import { t } from './i18n';

/** Yes/no question: a native alert on phones, the browser's confirm() on the web */
export function confirmAsk(title: string, message: string, ok: string): Promise<boolean> {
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
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    globalThis.alert?.(message);
  } else Alert.alert(message);
}
