// The Yandex Games build (npm run yandex) sets this flag in its index.html before the app starts.
// There: no own accounts, online play or outside links; ads and cloud saves go through the Yandex SDK.
export const YANDEX = (globalThis as { __BRAINUP_TARGET?: string }).__BRAINUP_TARGET === 'yandex';
