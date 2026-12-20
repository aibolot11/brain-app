// Phone app and normal web: Expo Router.
// Single-file web build (EXPO_PUBLIC_MEMORY_NAV=1): in-memory navigation that leaves the page URL alone.
if (process.env.EXPO_PUBLIC_MEMORY_NAV === '1') {
  const { registerRootComponent } = require('expo');
  registerRootComponent(require('./src/memory-app/MemoryApp').default);
} else {
  require('expo-router/entry');
}
