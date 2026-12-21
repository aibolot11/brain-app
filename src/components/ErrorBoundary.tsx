import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, PIXEL } from '../lib/theme';
import { t } from '../lib/i18n';

/**
 * Catches a crash inside a screen and shows a friendly message with a way back,
 * instead of an empty screen.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode; onReset?: () => void }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error('Screen crashed:', error);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 16 }}>
        <Text style={{ fontFamily: PIXEL, fontSize: 13, color: C.warn, textAlign: 'center', lineHeight: 22 }}>{t('err.title')}</Text>
        <Text style={{ color: C.sub, fontSize: 15, textAlign: 'center', lineHeight: 21 }}>{t('err.text')}</Text>
        <Pressable
          onPress={() => {
            this.setState({ error: null });
            this.props.onReset?.();
          }}
          style={{ backgroundColor: C.good, paddingVertical: 14, paddingHorizontal: 28, borderBottomWidth: 4, borderBottomColor: C.goodDark }}
        >
          <Text style={{ fontFamily: PIXEL, fontSize: 11, color: C.bg }}>{t('err.back')}</Text>
        </Pressable>
      </View>
    );
  }
}
