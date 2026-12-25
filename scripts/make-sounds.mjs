// Renders src/lib/soundSpecs.ts to WAV files in assets/sounds/ for the phone app.
// Run after changing the specs: node scripts/make-sounds.mjs
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.join(import.meta.dirname, '..');
const src = fs.readFileSync(path.join(root, 'src/lib/soundSpecs.ts'), 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: 'ESNext', target: 'ES2022' } }).outputText;
const { SOUNDS, NY_SOUNDS, render } = await import('data:text/javascript,' + encodeURIComponent(js));
const RATE = 32000;
const all = { ...SOUNDS, ...Object.fromEntries(Object.entries(NY_SOUNDS).map(([k, v]) => [`ny_${k}`, v])) };
for (const [name, tones] of Object.entries(all)) {
  const s = render(tones, RATE);
  const b = Buffer.alloc(44 + s.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + s.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(s.length * 2, 40);
  s.forEach((x, i) => b.writeInt16LE(Math.round(x * 32767), 44 + i * 2));
  fs.writeFileSync(path.join(root, 'assets/sounds', `${name}.wav`), b);
}
console.log('sounds:', Object.keys(all).length);
