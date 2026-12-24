/* Prancheta: escolher a formação ou montar a "Personalizada" arrastando os jogadores */
window.FB = window.FB || {};
FB.Tatica = (function () {
  var KEY = 'fb-tatica', PERS = 'Personalizada', PADRAO = '4-4-2';
  var MINX = 0.12, MAXX = 0.82, MINY = 0.05, MAXY = 0.95, DIST = 48;   // DIST em unidades do campo (2 botões + folga)
  var pers = [null, null];   // uma tática personalizada para cada lado
  function valida(a) {
    return Array.isArray(a) && a.length === 10 && a.every(function (p) { return Array.isArray(p) && p[0] >= MINX && p[0] <= MAXX && p[1] >= MINY && p[1] <= MAXY; });
  }
  try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(s)) pers = [0, 1].map(function (i) { return valida(s[i]) ? s[i] : null; }); } catch (e) { }

  function nomes() { return Object.keys(FB.FORMATIONS).concat(PERS); }
  function pontos(nome, lado) {
    if (nome === PERS && pers[lado]) return pers[lado];
    return FB.FORMATIONS[nome] || FB.FORMATIONS[PADRAO];
  }
  function copia(a) { return a.map(function (p) { return p.slice(); }); }

  // lados: [{lado, time, form}]; aoSalvar(lado, form) é chamado para cada lado
  function abrir(lados, aoSalvar) {
    var est = lados.map(function (l) { return { lado: l.lado, time: l.time, form: l.form, pts: copia(pontos(l.form, l.lado)) }; }), at = 0;
    var d = document.createElement('div'); d.className = 'modal'; d.id = 'tatica';
    d.innerHTML = '<div class="card"><h2>Tática</h2><div class="seg small" id="ttLados"></div><div class="seg small" id="ttForms"></div>' +
      '<div id="ttCampo"><span class="tt-gol"></span><span class="tt-area"></span><span class="tt-meio"></span></div>' +
      '<p class="cd-nota">Arraste os jogadores para montar a sua. O ataque é para cima e todos começam no próprio campo.</p>' +
      '<button class="big" id="ttOk">Usar esta tática</button><button class="ghost wide" id="ttNao">Cancelar</button></div>';
    document.body.appendChild(d);
    var campo = d.querySelector('#ttCampo'), pinos = [];
    function fechar() { document.removeEventListener('keydown', tecla, true); d.remove(); }
    function tecla(e) { e.stopPropagation(); if (e.key === 'Escape') fechar(); }   // sem os atalhos da partida
    document.addEventListener('keydown', tecla, true);

    function botoes(id, lista, cur, fn) {
      var b = d.querySelector(id); b.innerHTML = '';
      lista.forEach(function (o) {
        var x = document.createElement('button'); x.textContent = o[1]; x.classList.toggle('on', o[0] === cur);
        x.onclick = function () { FB.Sound.click(); fn(o[0]); desenhar(); }; b.appendChild(x);
      });
    }
    function desenhar() {
      var e = est[at];
      d.querySelector('#ttLados').classList.toggle('hidden', est.length < 2);
      botoes('#ttLados', est.map(function (x, i) { return [i, x.time.name]; }), at, function (i) { at = i; });
      botoes('#ttForms', nomes().map(function (n) { return [n, n]; }), e.form, function (n) {
        // Personalizada ainda não montada: parte da formação que está na tela
        if (n !== PERS || pers[e.lado]) e.pts = copia(pontos(n, e.lado));
        e.form = n;
      });
      pinos.forEach(function (p) { p.remove(); }); pinos = [];
      e.pts.forEach(function (p, i) {
        var el = document.createElement('div'); el.className = 'tt-pino'; el.textContent = i + 2;
        el.style.background = e.time.colors[0]; el.style.color = e.time.txt || '#fff'; el.style.borderColor = e.time.colors[1] || '#fff';
        lugar(el, p); campo.appendChild(el); pinos.push(el);
        el.onpointerdown = function (ev) { el.setPointerCapture(ev.pointerId); el.classList.add('pego'); ev.preventDefault(); };
        el.onpointermove = function (ev) {
          if (!el.classList.contains('pego')) return;
          var r = campo.getBoundingClientRect();
          var x = Math.max(MINX, Math.min(MAXX, 1 - (ev.clientY - r.top) / r.height)), y = Math.max(MINY, Math.min(MAXY, (ev.clientX - r.left) / r.width));
          var livre = e.pts.every(function (q, j) { return j === i || Math.hypot((q[0] - x) * FB.F.W / 2, (q[1] - y) * FB.F.H) >= DIST; });
          if (!livre) return;
          p[0] = x; p[1] = y; lugar(el, p);
          if (e.form !== PERS) {
            e.form = PERS;
            Array.prototype.forEach.call(d.querySelectorAll('#ttForms button'), function (b) { b.classList.toggle('on', b.textContent === PERS); });
          }
        };
        el.onpointerup = el.onpointercancel = function () { el.classList.remove('pego'); };
      });
    }
    function lugar(el, p) { el.style.left = p[1] * 100 + '%'; el.style.top = (1 - p[0]) * 100 + '%'; }
    d.querySelector('#ttNao').onclick = fechar;
    d.querySelector('#ttOk').onclick = function () {
      FB.Sound.click();
      est.forEach(function (e) { if (e.form === PERS) pers[e.lado] = e.pts; });
      try { localStorage.setItem(KEY, JSON.stringify(pers)); } catch (x) { }
      fechar();
      est.forEach(function (e) { aoSalvar(e.lado, e.form); });
    };
    desenhar();
  }

  // tática que veio de outro aparelho
  function receber(a) {
    if (!Array.isArray(a)) return;
    [0, 1].forEach(function (i) { if (valida(a[i])) pers[i] = a[i]; });
    try { localStorage.setItem(KEY, JSON.stringify(pers)); } catch (e) { }
  }

  return { receber: receber, PERS: PERS, nomes: nomes, pontos: pontos, abrir: abrir };
})();
