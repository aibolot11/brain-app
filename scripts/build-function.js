// Bundles the "play" Edge Function (with the chess and checkers engines) into one file,
// docs/setup/play.ts, to paste into Supabase → Edge Functions → Deploy via editor.
// Usage: node scripts/build-function.js
const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, '..', 'docs', 'setup', 'play.ts');
fs.mkdirSync(path.dirname(out), { recursive: true });
esbuild.buildSync({
  entryPoints: [path.join(__dirname, '..', 'supabase', 'functions', 'play', 'index.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  external: ['npm:*'],
  outfile: out,
  legalComments: 'none',
  banner: { js: '// @ts-nocheck\n// BrainUp "play" Edge Function: bundled by scripts/build-function.js from supabase/functions/play/index.ts' },
});
console.log(out, Math.round(fs.statSync(out).size / 1024), 'KB');

// Second copy for phones: served by GitHub Pages as plain JS, so the editor only needs one line:
//   import "https://raw.githubusercontent.com/aibolot11/brain-app/claude/charming-davinci-2icnz9/docs/setup/play.js"
const outJs = path.join(path.dirname(out), 'play.js');
fs.writeFileSync(
  outJs,
  fs.readFileSync(out, 'utf8').replace('"npm:@supabase/supabase-js@2"', '"https://esm.sh/@supabase/supabase-js@2"'),
);
console.log(outJs);
