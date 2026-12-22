// Starts the Yandex Games SDK, restores the saved progress, then loads the app (app.js).
// Everything the app keeps in localStorage under "brainup:" is copied to the player's Yandex save.
(function () {
  var AT = 'yx:at';
  var store = null;
  var player = null;
  var sent = '';

  function keys() {
    var out = {};
    for (var i = 0; i < store.length; i++) {
      var k = store.key(i);
      if (k && k.indexOf('brainup:') === 0) out[k] = store.getItem(k);
    }
    return out;
  }
  function sorted(o) {
    return JSON.stringify(Object.keys(o).sort().map(function (k) { return [k, o[k]]; }));
  }
  function sync(flush) {
    if (!player || !store) return;
    try {
      var data = keys();
      var now = sorted(data);
      if (now === sent) return;
      var before = sent;
      sent = now;
      var at = Date.now();
      store.setItem(AT, String(at));
      player.setData({ save: data, at: at }, !!flush).catch(function () { sent = before; });
    } catch (e) {}
  }
  function limit(p, ms) {
    return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, ms); })]);
  }
  function localStore() {
    try { return window.localStorage; } catch (e) { return null; }
  }
  function app() {
    var s = document.createElement('script');
    s.src = 'app.js';
    document.body.appendChild(s);
  }

  // The app is drawn for a fixed height. In a low window (a computer, or a phone with the ad banner)
  // it is laid out at least TALL px high and scaled down, so a whole board always fits. On a phone the
  // column is also kept narrow, because boards grow with the width. The app reads its size from visualViewport.
  var TALL = 800, TALL_PHONE = 700, PHONE = 400, last = 0;
  function scale() {
    var w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    var tall = w > h ? TALL : TALL_PHONE, el = document.activeElement;
    // an on-screen keyboard also makes the window low: keep the size while typing
    if (last && el && /^(INPUT|TEXTAREA)$/.test(el.tagName)) return last;
    // a big computer window is scaled up instead, so the game fills it
    return (last = h < tall ? h / tall : w > h ? Math.min(h / tall, 2) : 1);
  }
  function width(k) {
    var w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    return w > h ? w / k : Math.min(w / k, Math.max(PHONE, w));
  }
  function fit() {
    var k = scale(), root = document.getElementById('root');
    root.style.zoom = k;
    root.style.width = k !== 1 ? width(k) + 'px' : '';
    root.style.margin = k !== 1 ? '0 auto' : '';
  }
  var real = window.visualViewport;
  if (real) {
    var size = function (side, full) {
      return { get: function () { var k = scale(); return k !== 1 ? full(k) : real[side]; } };
    };
    var view = Object.defineProperties({
      addEventListener: function (e, f, o) { real.addEventListener(e, f, o); },
      removeEventListener: function (e, f, o) { real.removeEventListener(e, f, o); },
    }, {
      width: size('width', width),
      height: size('height', function (k) { return document.documentElement.clientHeight / k; }),
      scale: { get: function () { return scale() !== 1 ? 1 : real.scale; } },
      offsetTop: { get: function () { return real.offsetTop; } },
      offsetLeft: { get: function () { return real.offsetLeft; } },
    });
    try { Object.defineProperty(window, 'visualViewport', { configurable: true, get: function () { return view; } }); } catch (e) {}
    fit();
    window.addEventListener('resize', fit);
  }

  // no long-press menu or selection, except in text fields
  document.addEventListener('contextmenu', function (e) {
    if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault();
  });

  async function start() {
    store = localStore();
    try {
      var y = await limit(YaGames.init(), 8000);
      window.__ysdk = y;
      try { window.__BRAINUP_LANG = y.environment.i18n.lang; } catch (e) {}
      try {
        // Yandex's storage survives on iPhones, where a frame's own localStorage may be cleared
        var safe = await limit(y.getStorage(), 3000);
        Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return safe; } });
        store = safe;
      } catch (e) {}
      if (store) {
        var p = await limit(y.getPlayer(), 5000);
        var d = await limit(p.getData(['save', 'at']), 5000);
        var mine = Number(store.getItem(AT) || 0);
        if (d && d.save && Number(d.at) > mine) {
          Object.keys(keys()).forEach(function (k) { store.removeItem(k); });
          Object.keys(d.save).forEach(function (k) { store.setItem(k, d.save[k]); });
          store.setItem(AT, String(d.at));
          sent = sorted(keys());
        }
        // only save to the cloud once its copy has been read, so it is never overwritten blindly
        player = p;
        setInterval(sync, 5000);
        document.addEventListener('visibilitychange', function () { if (document.hidden) sync(true); });
        window.addEventListener('pagehide', function () { sync(true); });
      }
    } catch (e) {
      console.warn('Yandex SDK:', e && e.message);
    }
    app();
  }
  start();
})();
