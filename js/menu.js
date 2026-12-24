/* Menu inicial: modo, dificuldade, meta de gols, regra do chute, times e formações */
window.FB = window.FB || {};
FB.Menu = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var cfg = {
    mode: '1p', diff: 'medio', goals: 5, ruleShot: true, time: 3,
    teams: [{ cat: 'brasil', idx: 0 }, { cat: 'europa', idx: 0 }],
    forms: ['4-4-2', '4-3-3'],
    tabs: ['brasil', 'europa']
  };
  try {
    var saved = JSON.parse(localStorage.getItem('fb-cfg') || 'null');
    if (saved && saved.teams) cfg = Object.assign(cfg, saved);
  } catch (e) { }

  function save() { try { localStorage.setItem('fb-cfg', JSON.stringify(cfg)); } catch (e) { } }

  function seg(id, value, onPick) {
    var box = $(id);
    Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) {
      b.classList.toggle('on', b.dataset.v === String(value));
      b.onclick = function () { FB.Sound.init(); FB.Sound.click(); onPick(b.dataset.v); render(); };
    });
  }

  function previewCanvas(team, size) {
    var c = document.createElement('canvas');
    var d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * d; c.style.width = c.style.height = size + 'px';
    var x = c.getContext('2d'); x.scale(d, d);
    FB.R.drawButton(x, size / 2 - 1, size / 2 - 1, size * 0.4, team, 0, 0);
    return c;
  }

  function renderPicker(p) {
    var box = $('picker' + p), sel = cfg.teams[p], tab = cfg.tabs[p];
    var other = cfg.teams[1 - p];
    var labels = cfg.mode === '1p' ? ['Seu time', 'Adversário (IA)'] : ['Jogador 1', 'Jogador 2'];
    var team = FB.teamById(sel.cat, sel.idx);
    if (p === 1) team = FB.awayKit(FB.teamById(other.cat, other.idx), team);   // o primeiro time é o da casa
    box.innerHTML = '';
    var head = document.createElement('div'); head.className = 'pk-head';
    head.innerHTML = '<div class="pk-title">' + labels[p] + '</div>';
    var big = document.createElement('div'); big.className = 'pk-preview';
    big.appendChild(previewCanvas(team, 64));
    var kc = document.createElement('canvas'); kc.width = 140; kc.height = 60; kc.style.width = '70px'; kc.style.height = '30px';
    var kx = kc.getContext('2d'); kx.scale(2, 2);
    kx.translate(35, 15); kx.rotate(-Math.PI / 2);
    FB.R.drawKeeper(kx, { x: 0, y: 0, hx: 9, hy: 28 }, team);
    big.appendChild(kc);
    var nm = document.createElement('div'); nm.className = 'pk-name'; nm.textContent = team.name + (team.alt ? ' (camisa reserva)' : '');
    big.appendChild(nm);
    head.appendChild(big);
    box.appendChild(head);

    var tabs = document.createElement('div'); tabs.className = 'seg small';
    [['brasil', 'Série A 2027'], ['outros', 'Outros BR'], ['europa', 'Europa'], ['america', 'América do Sul'], ['mundo', 'Mundo']].forEach(function (t) {
      var b = document.createElement('button'); b.textContent = t[1];
      b.classList.toggle('on', tab === t[0]);
      b.onclick = function () { cfg.tabs[p] = t[0]; render(); };
      tabs.appendChild(b);
    });
    box.appendChild(tabs);

    var grid = document.createElement('div'); grid.className = 'pk-grid';
    FB.TEAMS[tab].forEach(function (tm, i) {
      var b = document.createElement('button'); b.className = 'pk-team';
      var isSel = sel.cat === tab && sel.idx === i, taken = other.cat === tab && other.idx === i;
      if (isSel) b.classList.add('on');
      if (taken) { b.classList.add('taken'); b.title = 'Já escolhido pelo outro lado'; }
      b.appendChild(previewCanvas(tm, 38));
      var s = document.createElement('span'); s.textContent = tm.name; b.appendChild(s);
      b.onclick = function () {
        if (taken) return;
        FB.Sound.init(); FB.Sound.click();
        cfg.teams[p] = { cat: tab, idx: i }; render();
      };
      grid.appendChild(b);
    });
    box.appendChild(grid);

    var fl = document.createElement('div'); fl.className = 'pk-label'; fl.textContent = 'Formação';
    box.appendChild(fl);
    var forms = document.createElement('div'); forms.className = 'seg small wrap';
    FB.Tatica.nomes().forEach(function (f) {
      var b = document.createElement('button'); b.textContent = f;
      b.classList.toggle('on', cfg.forms[p] === f);
      b.onclick = function () {
        if (f !== FB.Tatica.PERS) { cfg.forms[p] = f; render(); return; }
        FB.Tatica.abrir([{ lado: p, time: team, form: cfg.forms[p] === f ? f : cfg.forms[p] }], function (l, nova) { cfg.forms[l] = nova; render(); });
      };
      forms.appendChild(b);
    });
    box.appendChild(forms);
  }

  function render() {
    seg('optTema', FB.Tema.get(), function (v) { FB.Tema.escolher(v); });
    seg('optBat', FB.Bateria.get(), function (v) { FB.Bateria.escolher(v); });
    seg('optMode', cfg.mode, function (v) { cfg.mode = v; });
    seg('optDiff', cfg.diff, function (v) { cfg.diff = v; });
    seg('optGoals', cfg.goals, function (v) { cfg.goals = Number(v); });
    seg('optTime', cfg.time, function (v) { cfg.time = Number(v); });
    seg('optRule', cfg.ruleShot ? 'on' : 'off', function (v) { cfg.ruleShot = v === 'on'; });
    $('rowDiff').classList.toggle('hidden', cfg.mode !== '1p');
    renderPicker(0); renderPicker(1);
    save();
    FB.Tec.barra();
  }

  function show() {
    $('comp').classList.add('hidden');
    $('menu').classList.remove('hidden');
    render();
  }

  function init() {
    $('btnPlay').onclick = function () {
      FB.Sound.init();
      $('menu').classList.add('hidden');
      FB.Game.start(JSON.parse(JSON.stringify(cfg)));
    };
    $('btnLiga').onclick = function () { FB.Comp.open('liga'); };
    $('btnCopa').onclick = function () { FB.Comp.open('copa'); };
    $('btnLiberta').onclick = function () { FB.Comp.open('liberta'); };
    $('btnMundial').onclick = function () { FB.Comp.open('mundial'); };
    $('btnHelp').onclick = function () { $('help').classList.remove('hidden'); };
    $('btnHelpClose').onclick = function () { $('help').classList.add('hidden'); };
    show();
  }

  // formação trocada na pausa de um amistoso: continua valendo no menu
  function setForm(p, f) { cfg.forms[p] = f; save(); }

  return { init: init, show: show, setForm: setForm };
})();
