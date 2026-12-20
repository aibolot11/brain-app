// Packs the in-memory-navigation web export (npm run web:single) into one self-contained HTML file
// (dist-single/index.html) that never changes the page URL, so it runs under any address or viewer.
// Usage: npm run web:single
const fs = require('fs');
const path = require('path');

const dist = path.join(__dirname, '..', 'dist-memory');
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

const scripts = [...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)];
const inlined = scripts
  .map(([, src]) => fs.readFileSync(path.join(dist, src), 'utf8').replace(/<\/script/gi, '<\\/script'))
  .map((js) => `<script>${js}</script>`)
  .join('\n');
html = html.replace(/<script src="[^"]+" defer><\/script>/g, '');

const font = fs
  .readFileSync(require.resolve('@expo-google-fonts/press-start-2p/400Regular/PressStart2P_400Regular.ttf'))
  .toString('base64');
const ico = fs.readFileSync(path.join(__dirname, '..', 'assets', 'favicon.png')).toString('base64');
html = html
  .replace(/<link rel="icon"[^>]*\/>/, `<link rel="icon" href="data:image/png;base64,${ico}"/>`)
  .replace(
    '</head>',
    () => `    <link rel="apple-touch-icon" href="apple-touch-icon.png" />
    <link rel="manifest" href="manifest.json" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="BrainUp" />
    <style>
      @font-face { font-family: 'PressStart2P_400Regular'; src: url(data:font/ttf;base64,${font}) format('truetype'); font-display: block; }
      /* Dark everywhere, including the iPhone home-indicator area in full-screen mode */
      html, body, #root { background-color: #1b1f3a; }
      html, body { height: 100%; min-height: 100vh; min-height: -webkit-fill-available; overscroll-behavior: none; }
      #root { min-height: 100%; }
    </style>
</head>`,
  )
  .replace('width=device-width, initial-scale=1, shrink-to-fit=no', 'width=device-width, initial-scale=1, viewport-fit=cover')
  .replace(
    '<title>BrainUp</title>',
    '<title>BrainUp</title>\n    <meta name="claude:search" content="BrainUp — тренажёр для мозга на русском языке: пиксельный питомец Нейрончик, восемь коротких игр на память, реакцию, счёт, внимание и логику, шахматы и шашки против бота трёх уровней или с другом на одном телефоне, задачи «мат в 1 ход» и рейтинг Эло со званиями как на chess.com. 8-битные звуки, серия дней, уровни и статистика." />',
  )
  .replace(
    '<div id="root"></div>',
    () => `<div id="root"><div style="position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#1b1f3a;font-family:PressStart2P_400Regular,monospace">
      <div style="font-size:30px;color:#ff5c8a;text-shadow:3px 3px 0 #0b0c18">BRAINUP</div>
      <div class="bu-bar" style="margin-top:40px;border:3px solid #e8f0ff;padding:4px;width:220px;height:16px"><div></div></div>
    </div></div>
    <style>
      .bu-bar div { height: 100%; width: 0; background: #ff5c8a; animation: bu 1.2s steps(14) infinite; }
      @keyframes bu { to { width: 100%; } }
    </style>`,
  )
  .replace('</body>', () => `${inlined}\n</body>`);

// Output folder: dist-single by default, or the one given (npm run pages builds into docs/ for GitHub Pages)
const out = path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist-single'));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log(`${path.basename(out)}/index.html`, (html.length / 1024).toFixed(0), 'KB');

// Home-screen app files (used by GitHub Pages: "Share → Add to Home Screen" on iPhone)
const icons = path.join(__dirname, '..', 'assets', 'web');
for (const f of fs.readdirSync(icons)) fs.copyFileSync(path.join(icons, f), path.join(out, f));
fs.writeFileSync(
  path.join(out, 'manifest.json'),
  JSON.stringify(
    {
      name: 'BrainUp',
      short_name: 'BrainUp',
      lang: 'ru',
      start_url: './',
      scope: './',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#1b1f3a',
      theme_color: '#1b1f3a',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2,
  ),
);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
