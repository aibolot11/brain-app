// Packs the `expo export --platform web` output into one self-contained HTML file
// (dist-single/index.html) that works when hosted under any sub-path.
// Usage: npx expo export --platform web && node scripts/web-single.js
const fs = require('fs');
const path = require('path');

const dist = path.join(__dirname, '..', 'dist');
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

const scripts = [...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)];
const inlined = scripts
  .map(([, src]) => fs.readFileSync(path.join(dist, src), 'utf8').replace(/<\/script/gi, '<\\/script'))
  .map((js) => `<script>${js}</script>`)
  .join('\n');
html = html.replace(/<script src="[^"]+" defer><\/script>/g, '');

// Expo Router routes on the URL path: start from "/" when served under some other path.
const boot = `<script>try{if(!/^\\/(stats|workout|game\\/[a-z]+)?$/.test(location.pathname))history.replaceState(null,'','/'+location.search+location.hash)}catch(e){}</script>`;

const ico = fs.readFileSync(path.join(__dirname, '..', 'assets', 'favicon.png')).toString('base64');
html = html
  .replace(/<link rel="icon"[^>]*\/>/, `<link rel="icon" href="data:image/png;base64,${ico}"/>`)
  .replace(
    '<title>BrainUp</title>',
    '<title>BrainUp</title>\n    <meta name="claude:search" content="BrainUp — тренажёр для мозга на русском языке: шесть коротких игр на память, скорость реакции, устный счёт, внимание и логику. Тренировка дня, серия дней подряд, уровни, статистика и достижения. Тёмный интерфейс в стиле мобильного приложения, похож на Lumosity и Elevate." />',
  )
  .replace('</body>', () => `${boot}\n${inlined}\n</body>`);

const out = path.join(__dirname, '..', 'dist-single');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('dist-single/index.html', (html.length / 1024).toFixed(0), 'KB');
