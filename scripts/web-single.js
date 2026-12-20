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

const ico = fs.readFileSync(path.join(__dirname, '..', 'assets', 'favicon.png')).toString('base64');
html = html
  .replace(/<link rel="icon"[^>]*\/>/, `<link rel="icon" href="data:image/png;base64,${ico}"/>`)
  .replace(
    '<title>BrainUp</title>',
    '<title>BrainUp</title>\n    <meta name="claude:search" content="BrainUp — тренажёр для мозга на русском языке: шесть коротких игр на память, скорость реакции, устный счёт, внимание и логику. Тренировка дня, серия дней подряд, уровни, статистика и достижения. Тёмный интерфейс в стиле мобильного приложения, похож на Lumosity и Elevate." />',
  )
  .replace('</body>', () => `${inlined}\n</body>`);

const out = path.join(__dirname, '..', 'dist-single');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('dist-single/index.html', (html.length / 1024).toFixed(0), 'KB');
