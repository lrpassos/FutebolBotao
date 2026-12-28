/* Jogo sem internet. Com internet usa sempre os arquivos do site (e guarda uma cópia); sem internet, ou se a rede demorar, usa a cópia. */
var CACHE = 'fb-jogo';
var ARQUIVOS = ['./', 'manifest.json', 'logo.svg', 'logo.png', 'icone-192.png', 'icone-512.png', 'css/style.css', 'css/futuro.css',
  'js/teams.js', 'js/physics.js', 'js/audio.js', 'js/bateria.js', 'js/tatica.js', 'js/tecnico.js', 'js/render.js', 'js/render-classico.js',
  'js/tema.js', 'js/ai.js', 'js/game.js', 'js/comp.js', 'js/menu.js', 'js/versao.js', 'js/cafe.js', 'pix-qr.svg', 'js/app.js', 'js/main.js'];
var ESPERA = 4000;   // ms

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ARQUIVOS.map(function (a) { return c.add(new Request(a, { cache: 'no-cache' })); }));
  }));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/_vercel/') === 0) return;
  var chave = r.mode === 'navigate' ? './' : r;
  var rede = fetch(r.mode === 'navigate' ? r : new Request(r, { cache: 'no-cache' })).then(function (res) {
    if (!res.ok || res.redirected) return res;
    var copia = res.clone();
    return caches.open(CACHE).then(function (c) { return c.put(chave, copia); }).then(function () { return res; }, function () { return res; });
  });
  e.waitUntil(rede.catch(function () { }));
  e.respondWith(new Promise(function (ok, erro) {
    function guardado() { return caches.match(chave, { ignoreSearch: true }); }
    var t = setTimeout(function () { guardado().then(function (c) { if (c) ok(c); }); }, ESPERA);
    rede.then(function (res) {
      clearTimeout(t);
      if (res.ok) return ok(res);
      guardado().then(function (c) { ok(res.status >= 500 && c ? c : res); });
    }, function (x) { clearTimeout(t); guardado().then(function (c) { if (c) ok(c); else erro(x); }); });
  }));
});
