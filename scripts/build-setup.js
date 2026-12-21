// Builds docs/setup/index.html: a phone-friendly page with copy buttons for setting up
// the Supabase project (SQL schema and the "play" Edge Function). Run after build-function.js.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sql = fs.readFileSync(path.join(root, 'supabase', 'schema.sql'), 'utf8');
const fn = fs.readFileSync(path.join(root, 'docs', 'setup', 'play.ts'), 'utf8');
// The version tag changes whenever the server code changes, so Supabase cannot reuse a cached old copy
const ver = require('crypto').createHash('sha256').update(fs.readFileSync(path.join(root, 'docs', 'setup', 'play.js'))).digest('hex').slice(0, 8);

const html = `<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BrainUp — настройка онлайна</title>
<style>
  body { margin: 0; background: #1b1f3a; color: #e8f0ff; font: 17px/1.5 -apple-system, system-ui, sans-serif; }
  main { max-width: 640px; margin: 0 auto; padding: 22px 18px 60px; }
  h1 { font-size: 24px; margin: 6px 0 4px; }
  .lead { color: #9fb0ff; margin: 0 0 20px; }
  .step { background: #262b52; border: 3px solid #3d4590; padding: 16px; margin: 16px 0; }
  .step h2 { font-size: 19px; margin: 0 0 8px; }
  .n { display: inline-block; width: 30px; height: 30px; line-height: 30px; text-align: center; background: #ff5c8a; color: #fff; font-weight: 800; margin-right: 8px; }
  ol { padding-left: 20px; margin: 8px 0; } li { margin: 6px 0; }
  b { color: #ffcf3f; }
  button { width: 100%; font: inherit; font-weight: 800; font-size: 18px; padding: 16px; border: 0; border-bottom: 6px solid #1c7a50; background: #3ddc97; color: #1b1f3a; margin-top: 10px; }
  button.done { background: #ffcf3f; border-bottom-color: #a37a00; }
  details { margin-top: 10px; color: #9fb0ff; font-size: 14px; }
  pre { white-space: pre-wrap; word-break: break-all; font-size: 11px; max-height: 240px; overflow: auto; background: #0d0f22; padding: 10px; }
  .warn { color: #ff9e9e; font-size: 15px; }
</style></head>
<body><main>
<h1>Настройка онлайна BrainUp</h1>
<p class="lead">3 шага в панели Supabase, около 5 минут. Делай по порядку.</p>

<div class="step">
  <h2><span class="n">1</span>Вход без регистрации</h2>
  <ol>
    <li>Открой проект → меню слева <b>Authentication</b>.</li>
    <li><b>Sign In / Providers</b> (или <b>Settings</b>).</li>
    <li>Включи <b>Allow anonymous sign-ins</b> → <b>Save</b>.</li>
  </ol>
</div>

<div class="step">
  <h2><span class="n">2</span>Таблицы и рейтинг</h2>
  <button data-copy="sql">Скопировать SQL</button>
  <ol>
    <li>В меню слева <b>SQL Editor</b> → <b>New query</b> (или «+»).</li>
    <li>Вставь скопированное и нажми <b>Run</b>.</li>
    <li>Должно появиться <b>Success. No rows returned</b>.</li>
  </ol>
  <details><summary>Посмотреть SQL</summary><pre id="sql">${esc(sql)}</pre></details>
</div>

<div class="step">
  <h2><span class="n">3</span>Серверная проверка ходов</h2>
  <button data-copy="fn">Скопировать код функции</button>
  <ol>
    <li>В меню слева <b>Edge Functions</b> → <b>Deploy a new function</b> → <b>Via Editor</b>.</li>
    <li>Имя функции: <b>play</b> (именно так, маленькими буквами).</li>
    <li>Удали код-пример в редакторе и вставь скопированный.</li>
    <li>Нажми <b>Deploy function</b> и дождись зелёной галочки.</li>
  </ol>
  <p><b>С телефона</b> вставлять 600 строк неудобно — можно вставить всего одну строку:</p>
  <pre id="short">import "https://raw.githubusercontent.com/aibolot11/brain-app/claude/charming-davinci-2icnz9/docs/setup/play.js?v=${ver}";</pre>
  <button data-copy="short">Скопировать одну строку</button>
  <details><summary>Посмотреть код</summary><pre id="fn">${esc(fn)}</pre></details>
</div>

<div class="step">
  <h2><span class="n">✓</span>Готово</h2>
  <p>Напиши в чат «готово» — я сам проверю, что всё работает.</p>
  <p class="warn">Никому не отправляй ключи secret / service_role — они не нужны.</p>
</div>
</main>
<script>
document.querySelectorAll('button[data-copy]').forEach((b) => {
  b.addEventListener('click', async () => {
    const text = document.getElementById(b.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    const old = b.textContent; b.textContent = 'Скопировано ✓'; b.classList.add('done');
    setTimeout(() => { b.textContent = old; b.classList.remove('done'); }, 2500);
  });
});
</script>
</body></html>`;
fs.writeFileSync(path.join(root, 'docs', 'setup', 'index.html'), html);
console.log('docs/setup/index.html', Math.round(html.length / 1024), 'KB');
