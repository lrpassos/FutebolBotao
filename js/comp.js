/* Torneios: Brasileirão 2027 (pontos corridos) e Copa do Brasil 2027 (mata-mata), com progresso salvo */
window.FB = window.FB || {};
FB.Comp = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var KEY = { liga: 'fb-liga', copa: 'fb-copa' };
  var FORMS = function () { return Object.keys(FB.FORMATIONS); };
  var DIFFS = [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil'], ['super', 'Superdifícil']];
  var CUP_PHASES = ['5ª fase', 'Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];
  var setup = null;   // escolhas na tela de novo torneio

  /* ---------- utilidades ---------- */
  function team(key) { var p = key.split(':'); return FB.teamById(p[0], Number(p[1])); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load(kind) { try { return JSON.parse(localStorage.getItem(KEY[kind]) || 'null'); } catch (e) { return null; } }
  function save(kind, data) { try { localStorage.setItem(KEY[kind], JSON.stringify(data)); return true; } catch (e) { return false; } }
  function clear(kind) { try { localStorage.removeItem(KEY[kind]); } catch (e) { } }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function poisson(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
  function simScore() { return [poisson(1.35), poisson(1.05)]; }   // mandante, visitante
  function simPens() {
    var g = [0, 0], k = [0, 0];
    for (var i = 0; i < 40; i++) {
      var t = k[0] <= k[1] ? 0 : 1; k[t]++; if (Math.random() < 0.75) g[t]++;
      if (k[0] < 5 || k[1] < 5) { if (g[0] > g[1] + (5 - k[1]) || g[1] > g[0] + (5 - k[0])) break; }
      else if (k[0] === k[1] && g[0] !== g[1]) break;
    }
    return g;
  }
  function chip(key, size) {
    var c = document.createElement('canvas'), d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * d; c.style.width = c.style.height = size + 'px'; c.className = 'chip';
    var x = c.getContext('2d'); x.scale(d, d);
    FB.R.drawButton(x, size / 2 - 1, size / 2 - 1, size * 0.4, team(key), 0, 0);
    return c;
  }
  // troca os marcadores <i data-chip="key"> por botões desenhados
  function paintChips(root) {
    Array.prototype.forEach.call(root.querySelectorAll('i[data-chip]'), function (el) {
      el.replaceWith(chip(el.getAttribute('data-chip'), Number(el.getAttribute('data-size') || 22)));
    });
  }
  function serieA() { return FB.TEAMS.brasil.map(function (t, i) { return 'brasil:' + i; }); }

  function show(html) {
    var box = $('comp');
    $('menu').classList.add('hidden');
    box.classList.remove('hidden');
    box.innerHTML = '<div class="menu-wrap">' + html + '</div>';
    paintChips(box);
    box.scrollTop = 0;
    return box;
  }
  function back() { $('comp').classList.add('hidden'); FB.Menu.show(); }

  function playMatch(cfg) {
    $('comp').classList.add('hidden');
    FB.Game.start(cfg);
  }

  /* ---------- tela de novo torneio (escolha do time) ---------- */
  function renderSetup(kind) {
    var title = kind === 'liga' ? 'Brasileirão 2027' : 'Copa do Brasil 2027';
    var info = kind === 'liga'
      ? 'Pontos corridos com os 20 clubes da Série A 2027. Cada partida tem 2 minutos corridos (o relógio não para). Vitória 3 pontos, empate 1. Os outros jogos da rodada são simulados.'
      : 'Mata-mata a partir da 5ª fase (32 clubes: os 20 da Série A entram direto, mais 12 que vêm das fases anteriores). 5ª fase, oitavas, quartas e semifinal em ida e volta; final em jogo único. Empate no placar somado vai para os pênaltis. Novo sorteio a cada fase. Partidas de 2 minutos corridos.';
    var teams = serieA();
    var grid = teams.map(function (k) {
      return '<button class="pk-team' + (setup.user === k ? ' on' : '') + '" data-team="' + k + '"><i data-chip="' + k + '" data-size="36"></i><span>' + esc(team(k).name) + '</span></button>';
    }).join('');
    var seg = function (id, list, cur) {
      return '<div class="seg" id="' + id + '">' + list.map(function (o) { return '<button data-v="' + o[0] + '" class="' + (String(cur) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>';
    };
    var box = show(
      '<header class="brand"><div class="logo"><span>FB</span></div><div><h1>' + title + '</h1><p>' + info + '</p></div></header>' +
      '<section class="opts">' +
      (kind === 'liga' ? '<div class="row"><label>Formato</label>' + seg('sTurns', [[1, 'Turno único (19 rodadas)'], [2, 'Turno e returno (38 rodadas)']], setup.turns) + '</div>' : '') +
      '<div class="row"><label>Dificuldade</label>' + seg('sDiff', DIFFS, setup.diff) + '</div>' +
      '<div class="row"><label>Formação</label>' + seg('sForm', FORMS().map(function (f) { return [f, f]; }), setup.form) + '</div>' +
      '<div class="row"><label>Gol só vale com "Prepare-se"</label>' + seg('sRule', [['on', 'Sim (regra oficial)'], ['off', 'Não']], setup.ruleShot ? 'on' : 'off') + '</div>' +
      '</section>' +
      '<section class="picker" style="margin-top:14px"><div class="pk-title">Escolha seu time</div><div class="pk-grid wide">' + grid + '</div></section>' +
      '<div class="play-row"><button class="ghost" id="cBack">Voltar</button><button class="big" id="cStart">Começar ▶</button></div>'
    );
    var bind = function (id, fn) { Array.prototype.forEach.call(box.querySelectorAll('#' + id + ' button'), function (b) { b.onclick = function () { fn(b.dataset.v); renderSetup(kind); }; }); };
    bind('sTurns', function (v) { setup.turns = Number(v); });
    bind('sDiff', function (v) { setup.diff = v; });
    bind('sForm', function (v) { setup.form = v; });
    bind('sRule', function (v) { setup.ruleShot = v === 'on'; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-team]'), function (b) { b.onclick = function () { FB.Sound.init(); FB.Sound.click(); setup.user = b.dataset.team; renderSetup(kind); }; });
    $('cBack').onclick = back;
    $('cStart').onclick = function () {
      var data = kind === 'liga' ? newLeague() : newCup();
      save(kind, data);
      kind === 'liga' ? renderLeague() : renderCup();
    };
  }

  function confirmBox(box, text, onYes) {
    var d = document.createElement('div');
    d.className = 'modal';
    d.innerHTML = '<div class="card small"><h2>Tem certeza?</h2><p style="text-align:center">' + text + '</p><button class="big" id="cfYes">Sim</button><button class="ghost wide" id="cfNo">Cancelar</button></div>';
    document.body.appendChild(d);
    d.querySelector('#cfYes').onclick = function () { d.remove(); onYes(); };
    d.querySelector('#cfNo').onclick = function () { d.remove(); };
  }

  function baseCfg(data, oppKey, label) {
    var forms = FORMS();
    return {
      mode: '1p', diff: data.diff, goals: 99, ruleShot: data.ruleShot, time: 2, direct: true,
      teams: [{ cat: 'brasil', idx: Number(data.user.split(':')[1]) }, { cat: oppKey.split(':')[0], idx: Number(oppKey.split(':')[1]) }],
      forms: [data.form, forms[Math.floor(Math.random() * forms.length)]],
      label: label
    };
  }

  /* ================= BRASILEIRÃO (pontos corridos) ================= */
  function newLeague() {
    var keys = shuffle(serieA()), n = keys.length, arr = keys.slice(), rounds = [];
    for (var r = 0; r < n - 1; r++) {
      var games = [];
      for (var i = 0; i < n / 2; i++) {
        var a = arr[i], b = arr[n - 1 - i];
        games.push((r + i) % 2 === 0 ? [a, b] : [b, a]);   // [mandante, visitante]
      }
      rounds.push(games);
      arr.splice(1, 0, arr.pop());   // método do círculo
    }
    if (setup.turns === 2) rounds = rounds.concat(rounds.map(function (g) { return g.map(function (p) { return [p[1], p[0]]; }); }));
    return { v: 1, user: setup.user, diff: setup.diff, form: setup.form, ruleShot: setup.ruleShot, turns: setup.turns, rounds: rounds, round: 0, results: {} };
  }

  function standings(L) {
    var tab = {};
    serieA().forEach(function (k) { tab[k] = { k: k, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0 }; });
    L.rounds.forEach(function (games, r) {
      games.forEach(function (g, i) {
        var res = L.results[r + '-' + i]; if (!res) return;
        var h = tab[g[0]], a = tab[g[1]];
        h.J++; a.J++; h.GP += res[0]; h.GC += res[1]; a.GP += res[1]; a.GC += res[0];
        if (res[0] > res[1]) { h.V++; h.P += 3; a.D++; } else if (res[0] < res[1]) { a.V++; a.P += 3; h.D++; } else { h.E++; a.E++; h.P++; a.P++; }
      });
    });
    return Object.keys(tab).map(function (k) { return tab[k]; }).sort(function (x, y) {
      return (y.P - x.P) || (y.V - x.V) || ((y.GP - y.GC) - (x.GP - x.GC)) || (y.GP - x.GP) || team(x.k).name.localeCompare(team(y.k).name);
    });
  }

  function userGame(L) {
    var games = L.rounds[L.round];
    for (var i = 0; i < games.length; i++) if (games[i][0] === L.user || games[i][1] === L.user) return { i: i, g: games[i] };
    return null;
  }

  function renderLeague() {
    var L = load('liga');
    if (!L) return renderSetup('liga');
    var tab = standings(L), total = L.rounds.length, done = L.round >= total;
    var rows = tab.map(function (s, pos) {
      var cls = s.k === L.user ? ' class="me"' : '';
      var zone = pos < 4 ? 'z-lib' : pos >= tab.length - 4 ? 'z-reb' : '';
      return '<tr' + cls + '><td class="' + zone + '">' + (pos + 1) + '</td><td class="tn"><i data-chip="' + s.k + '"></i>' + esc(team(s.k).name) + '</td><td><b>' + s.P + '</b></td><td>' + s.J + '</td><td>' + s.V + '</td><td>' + s.E + '</td><td>' + s.D + '</td><td>' + s.GP + '</td><td>' + s.GC + '</td><td>' + (s.GP - s.GC) + '</td></tr>';
    }).join('');
    var next = '';
    if (!done) {
      var ug = userGame(L), home = ug.g[0] === L.user, opp = home ? ug.g[1] : ug.g[0];
      next = '<div class="nextmatch"><div class="nm-label">Rodada ' + (L.round + 1) + ' de ' + total + ' · ' + (home ? 'em casa' : 'fora de casa') + '</div>' +
        '<div class="nm-teams"><span><i data-chip="' + ug.g[0] + '" data-size="40"></i>' + esc(team(ug.g[0]).name) + '</span><b>×</b><span><i data-chip="' + ug.g[1] + '" data-size="40"></i>' + esc(team(ug.g[1]).name) + '</span></div>' +
        '<button class="big" id="cPlay">Jogar partida ▶</button></div>';
    } else {
      var champ = tab[0].k, myPos = tab.map(function (s) { return s.k; }).indexOf(L.user) + 1;
      next = '<div class="nextmatch"><div class="nm-label">Campeonato encerrado</div><div class="nm-teams"><span><i data-chip="' + champ + '" data-size="48"></i>' + esc(team(champ).name) + ' é o campeão!</span></div>' +
        '<p>Seu time terminou em ' + myPos + 'º lugar.</p><button class="big" id="cNew">Novo campeonato</button></div>';
    }
    var last = '';
    if (L.round > 0) {
      var r = L.round - 1;
      last = '<h3>Resultados da rodada ' + (r + 1) + '</h3><div class="results">' + L.rounds[r].map(function (g, i) {
        var res = L.results[r + '-' + i] || ['-', '-'];
        var me = g[0] === L.user || g[1] === L.user ? ' me' : '';
        return '<div class="res' + me + '"><span>' + esc(team(g[0]).short) + '</span><b>' + res[0] + ' × ' + res[1] + '</b><span>' + esc(team(g[1]).short) + '</span></div>';
      }).join('') + '</div>';
    }
    var box = show(
      '<header class="brand"><div class="logo"><span>FB</span></div><div><h1>Brasileirão 2027</h1><p>Você é o ' + esc(team(L.user).name) + ' · progresso salvo automaticamente neste aparelho</p></div></header>' +
      next +
      '<div class="tablewrap"><table class="standings"><thead><tr><th>#</th><th class="tn">Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="legend"><span class="z-lib">■</span> 4 primeiros  <span class="z-reb">■</span> 4 últimos · desempate: vitórias, saldo, gols pró</p>' +
      last +
      '<div class="play-row"><button class="ghost" id="cMenu">Voltar ao menu</button><button class="ghost" id="cAbandon">Abandonar campeonato</button></div>'
    );
    if ($('cPlay')) $('cPlay').onclick = function () { playLeague(); };
    if ($('cNew')) $('cNew').onclick = function () { clear('liga'); startSetup('liga'); };
    $('cMenu').onclick = back;
    $('cAbandon').onclick = function () { confirmBox(box, 'O progresso do Brasileirão será apagado.', function () { clear('liga'); startSetup('liga'); }); };
  }

  function playLeague() {
    var L = load('liga'), ug = userGame(L), home = ug.g[0] === L.user, opp = home ? ug.g[1] : ug.g[0];
    var cfg = baseCfg(L, opp, 'Brasileirão · Rodada ' + (L.round + 1) + (home ? ' · casa' : ' · fora'));
    cfg.home = home ? 0 : 1;   // torcida: maioria do mandante
    cfg.onEnd = function (res) {
      var M = load('liga');
      if (!M || M.round !== L.round) return;
      var s = res.score;   // [você, adversário]
      M.results[M.round + '-' + ug.i] = home ? [s[0], s[1]] : [s[1], s[0]];
      M.rounds[M.round].forEach(function (g, i) { if (i !== ug.i) M.results[M.round + '-' + i] = simScore(); });
      M.round++;
      save('liga', M);
    };
    cfg.onContinue = renderLeague;
    playMatch(cfg);
  }

  /* ================= COPA DO BRASIL (mata-mata) ================= */
  function drawTies(keys) {
    var k = shuffle(keys.slice()), ties = [];
    for (var i = 0; i < k.length; i += 2) ties.push({ a: k[i], b: k[i + 1], legs: [], pens: null, winner: null });   // a manda o jogo de ida
    return ties;
  }
  function newCup() {
    var keys = serieA().concat(FB.TEAMS.outros.map(function (t, i) { return 'outros:' + i; }));
    return { v: 1, user: setup.user, diff: setup.diff, form: setup.form, ruleShot: setup.ruleShot, phase: 0, ties: drawTies(keys), history: [], out: false, champion: null };
  }
  function legsOf(phase) { return phase === CUP_PHASES.length - 1 ? 1 : 2; }
  function agg(t) { var s = [0, 0]; t.legs.forEach(function (l) { s[0] += l[0]; s[1] += l[1]; }); return s; }   // [a, b]
  function decide(t, phase) {
    if (t.legs.length < legsOf(phase)) return;
    var s = agg(t);
    if (s[0] !== s[1]) t.winner = s[0] > s[1] ? t.a : t.b;
    else { if (!t.pens) t.pens = simPens(); t.winner = t.pens[0] > t.pens[1] ? t.a : t.b; }
  }
  // joga a perna seguinte de todos os confrontos (menos o do usuário, que é jogado de verdade)
  function simLeg(C, except) {
    C.ties.forEach(function (t) {
      if (t === except || t.winner) return;
      var sc = simScore(), leg = t.legs.length;
      // jogo de ida: a em casa; volta: b em casa (placar guardado sempre como [a, b])
      t.legs.push(leg === 0 ? sc : [sc[1], sc[0]]);
      decide(t, C.phase);
    });
  }
  function advance(C) {
    if (!C.ties.every(function (t) { return t.winner; })) return;
    C.history.push({ phase: C.phase, ties: C.ties });
    var winners = C.ties.map(function (t) { return t.winner; });
    if (winners.indexOf(C.user) < 0) C.out = true;
    if (C.phase === CUP_PHASES.length - 1) { C.champion = winners[0]; return; }
    C.phase++;
    C.ties = drawTies(winners);   // novo sorteio (a semifinal tem sorteio próprio depois das quartas)
  }
  function userTie(C) { for (var i = 0; i < C.ties.length; i++) if (C.ties[i].a === C.user || C.ties[i].b === C.user) return C.ties[i]; return null; }

  function tieHtml(t, phase, user) {
    var s = agg(t), me = t.a === user || t.b === user ? ' me' : '';
    var legs = t.legs.map(function (l) { return l[0] + '×' + l[1]; }).join(' / ') || 'a jogar';
    var w = t.winner ? (t.winner === t.a ? 'a' : 'b') : '';
    return '<div class="tie' + me + '"><span class="' + (w === 'a' ? 'win' : w ? 'lose' : '') + '"><i data-chip="' + t.a + '"></i>' + esc(team(t.a).name) + '</span>' +
      '<b>' + (t.legs.length ? s[0] + ' × ' + s[1] : 'x') + '</b>' +
      '<span class="' + (w === 'b' ? 'win' : w ? 'lose' : '') + '">' + esc(team(t.b).name) + '<i data-chip="' + t.b + '"></i></span>' +
      '<small>' + (legsOf(phase) === 2 ? 'Jogos: ' + legs : (t.legs.length ? 'Jogo único' : 'Jogo único')) + (t.pens ? ' · pênaltis ' + t.pens[0] + '×' + t.pens[1] : '') + '</small></div>';
  }

  function renderCup() {
    var C = load('copa');
    if (!C) return renderSetup('copa');
    var head = '<header class="brand"><div class="logo"><span>FB</span></div><div><h1>Copa do Brasil 2027</h1><p>Você é o ' + esc(team(C.user).name) + ' · progresso salvo automaticamente neste aparelho</p></div></header>';
    var next = '';
    if (C.champion) {
      next = '<div class="nextmatch"><div class="nm-label">Copa encerrada</div><div class="nm-teams"><span><i data-chip="' + C.champion + '" data-size="48"></i>' + esc(team(C.champion).name) + ' é o campeão!</span></div>' +
        (C.champion === C.user ? '<p>Parabéns, a taça é sua!</p>' : '') + '<button class="big" id="cNew">Nova Copa</button></div>';
    } else if (C.out) {
      next = '<div class="nextmatch"><div class="nm-label">Seu time foi eliminado</div><p>A Copa segue: ' + CUP_PHASES[C.phase] + '.</p><button class="big" id="cSim">Simular até o fim</button> <button class="ghost" id="cNew">Nova Copa</button></div>';
    } else {
      var t = userTie(C), leg = t.legs.length, single = legsOf(C.phase) === 1;
      var userIsA = t.a === C.user, homeKey = single ? t.a : (leg === 0 ? t.a : t.b);
      var opp = userIsA ? t.b : t.a, s = agg(t);
      var legLabel = single ? 'Jogo único' : (leg === 0 ? 'Jogo de ida' : 'Jogo de volta');
      var aggTxt = leg > 0 ? '<p>Placar da ida: ' + esc(team(t.a).short) + ' ' + s[0] + ' × ' + s[1] + ' ' + esc(team(t.b).short) + '</p>' : '';
      next = '<div class="nextmatch"><div class="nm-label">' + CUP_PHASES[C.phase] + ' · ' + legLabel + ' · ' + (single ? 'campo neutro' : (homeKey === C.user ? 'em casa' : 'fora de casa')) + '</div>' +
        '<div class="nm-teams"><span><i data-chip="' + C.user + '" data-size="40"></i>' + esc(team(C.user).name) + '</span><b>×</b><span><i data-chip="' + opp + '" data-size="40"></i>' + esc(team(opp).name) + '</span></div>' +
        aggTxt + '<button class="big" id="cPlay">Jogar partida ▶</button></div>';
    }
    var cur = (C.champion ? '' : '<h3>' + CUP_PHASES[C.phase] + '</h3><div class="ties">' + C.ties.map(function (t) { return tieHtml(t, C.phase, C.user); }).join('') + '</div>');
    var hist = C.history.slice().reverse().map(function (h) {
      return '<details><summary>' + CUP_PHASES[h.phase] + '</summary><div class="ties">' + h.ties.map(function (t) { return tieHtml(t, h.phase, C.user); }).join('') + '</div></details>';
    }).join('');
    var box = show(head + next + cur + (hist ? '<h3>Fases anteriores</h3>' + hist : '') +
      '<p class="legend">Os 12 clubes de fora da Série A são uma simulação das fases anteriores. Mando de campo e confrontos por sorteio a cada fase.</p>' +
      '<div class="play-row"><button class="ghost" id="cMenu">Voltar ao menu</button><button class="ghost" id="cAbandon">Abandonar Copa</button></div>');
    if ($('cPlay')) $('cPlay').onclick = playCup;
    if ($('cSim')) $('cSim').onclick = function () {
      var M = load('copa'), guard = 0;
      while (!M.champion && guard++ < 20) { simLeg(M, null); simLeg(M, null); advance(M); }
      save('copa', M); renderCup();
    };
    if ($('cNew')) $('cNew').onclick = function () { clear('copa'); startSetup('copa'); };
    $('cMenu').onclick = back;
    $('cAbandon').onclick = function () { confirmBox(box, 'O progresso da Copa será apagado.', function () { clear('copa'); startSetup('copa'); }); };
  }

  function playCup() {
    var C = load('copa'), t = userTie(C), leg = t.legs.length, single = legsOf(C.phase) === 1;
    var userIsA = t.a === C.user, opp = userIsA ? t.b : t.a;
    var homeKey = single ? null : (leg === 0 ? t.a : t.b);
    var s = agg(t), mine = userIsA ? s[0] : s[1], theirs = userIsA ? s[1] : s[0];
    var lastLeg = leg === legsOf(C.phase) - 1;
    var label = 'Copa do Brasil · ' + CUP_PHASES[C.phase] + ' · ' + (single ? 'jogo único' : (leg === 0 ? 'ida' : 'volta')) + (homeKey ? (homeKey === C.user ? ' · casa' : ' · fora') : '');
    var cfg = baseCfg(C, opp, label);
    cfg.home = homeKey ? (homeKey === C.user ? 0 : 1) : null;   // final em campo neutro: torcida dividida
    if (lastLeg) cfg.shootoutIf = { a0: mine, a1: theirs };   // empate no total = pênaltis
    var phase = C.phase;
    cfg.onEnd = function (res) {
      var M = load('copa');
      if (!M || M.phase !== phase) return;
      var mt = userTie(M); if (!mt || mt.legs.length !== leg) return;
      var sc = res.score, ua = mt.a === M.user;
      mt.legs.push(ua ? [sc[0], sc[1]] : [sc[1], sc[0]]);
      if (res.pens) mt.pens = ua ? [res.pens[0], res.pens[1]] : [res.pens[1], res.pens[0]];
      decide(mt, M.phase);
      simLeg(M, mt);
      advance(M);
      save('copa', M);
    };
    cfg.onContinue = renderCup;
    playMatch(cfg);
  }

  /* ---------- entrada ---------- */
  function startSetup(kind) {
    var m = {};
    try { m = JSON.parse(localStorage.getItem('fb-cfg') || '{}') || {}; } catch (e) { }
    setup = { user: 'brasil:0', turns: 1, diff: m.diff || 'medio', form: (m.forms && m.forms[0]) || '4-4-2', ruleShot: m.ruleShot !== false };
    renderSetup(kind);
  }
  function open(kind) {
    FB.Sound.init();
    if (load(kind)) return kind === 'liga' ? renderLeague() : renderCup();
    startSetup(kind);
  }

  return { open: open };
})();
