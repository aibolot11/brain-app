// Packs the in-memory web export into an archive for Yandex Games: dist-yandex/ and dist-yandex.zip.
// `node scripts/web-yandex.js itch` packs the same game for itch.io, without the Yandex SDK (dist-itch.zip).
// Usage: npm run yandex
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist-memory');
const name = process.argv[2] === 'itch' ? 'dist-itch' : 'dist-yandex';
const out = path.join(root, name);
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const js = [...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)]
  .map(([, src]) => fs.readFileSync(path.join(dist, src), 'utf8'))
  .join('\n;\n')
  // no links to other sites in this build
  .replaceAll('https://aibolot11.github.io/brain-app/', '');
fs.writeFileSync(path.join(out, 'app.js'), js);
fs.copyFileSync(path.join(root, 'yandex', 'boot.js'), path.join(out, 'boot.js'));
fs.copyFileSync(require.resolve('@expo-google-fonts/press-start-2p/400Regular/PressStart2P_400Regular.ttf'), path.join(out, 'pixel.ttf'));

fs.writeFileSync(
  path.join(out, 'index.html'),
  `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />
<title>BrainUp</title>
<style>
@font-face { font-family: 'PressStart2P_400Regular'; src: url(pixel.ttf) format('truetype'); font-display: block; }
html, body, #root { height: 100%; margin: 0; background: #1b1f3a; }
html, body { overflow: hidden; overflow: clip; overscroll-behavior: none; }
#root { display: flex; }
* { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
input, textarea { -webkit-user-select: text; user-select: text; }
.bu { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: PressStart2P_400Regular, monospace; font-size: 30px; color: #ff5c8a; text-shadow: 3px 3px 0 #0b0c18; }
.bu i { display: block; margin-top: 40px; border: 3px solid #e8f0ff; padding: 4px; width: 220px; height: 16px; box-sizing: content-box; }
.bu i::after { content: ''; display: block; height: 100%; background: #ff5c8a; animation: bu 1.2s steps(14) infinite; }
@keyframes bu { from { width: 0; } to { width: 100%; } }
</style>
<script>window.__BRAINUP_TARGET = 'yandex';</script>
${name === 'dist-yandex' ? '<script src="/sdk.js"></script>\n' : ''}</head>
<body>
<div id="root"><div class="bu">BRAINUP<i></i></div></div>
<script src="boot.js"></script>
</body>
</html>
`,
);

const zip = path.join(root, `${name}.zip`);
fs.rmSync(zip, { force: true });
execFileSync('zip', ['-9', '-q', '-r', zip, '.'], { cwd: out });
console.log(`${name}.zip`, (fs.statSync(zip).size / 1024).toFixed(0), 'KB');
