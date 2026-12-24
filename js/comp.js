/* Torneios: Brasileirão 2027, Copa do Brasil 2027, Libertadores 2027 e Mundial de Clubes, com progresso salvo */
window.FB = window.FB || {};
FB.Comp = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var KEY = { liga: 'fb-liga', copa: 'fb-copa', liberta: 'fb-liberta', mundial: 'fb-mundial', vagas: 'fb-vagas' };
  var FORMS = function () { return Object.keys(FB.FORMATIONS); };   // as da IA (sem a Personalizada)
  function chave(kind) { return KEY[kind] + FB.Tec.sufixo(); }   // cada técnico tem o seu progresso
  var DIFFS = [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil'], ['super', 'Muito difícil']];
  var CUP_PHASES = ['5ª fase', 'Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];
  var setup = null;   // escolhas na tela de novo torneio

  /* ---------- utilidades ---------- */
  function team(key) { var p = key.split(':'); return FB.teamById(p[0], Number(p[1])); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load(kind) { try { return JSON.parse(localStorage.getItem(chave(kind)) || 'null'); } catch (e) { return null; } }
  function save(kind, data) { try { localStorage.setItem(chave(kind), JSON.stringify(data)); return true; } catch (e) { return false; } }
  function clear(kind) { try { localStorage.removeItem(chave(kind)); } catch (e) { } }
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
  // vs = mandante: se as cores forem parecidas, desenha o visitante com a camisa reserva
  function chip(key, size, vs) {
    var c = document.createElement('canvas'), d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * d; c.style.width = c.style.height = size + 'px'; c.className = 'chip';
    var x = c.getContext('2d'); x.scale(d, d);
    FB.R.drawButton(x, size / 2 - 1, size / 2 - 1, size * 0.4, vs ? FB.awayKit(team(vs), team(key)) : team(key), 0, 0);
    return c;
  }
  // troca os marcadores <i data-chip="key"> por botões desenhados
  function paintChips(root) {
    Array.prototype.forEach.call(root.querySelectorAll('i[data-chip]'), function (el) {
      el.replaceWith(chip(el.getAttribute('data-chip'), Number(el.getAttribute('data-size') || 22), el.getAttribute('data-vs')));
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

  function playMatch(cfg, kind) {
    // tática trocada na pausa: vale para o resto do torneio
    cfg.onForm = function (f) { var M = load(kind); if (M) { M.form = f; save(kind, M); } };
    $('comp').classList.add('hidden');
    FB.Game.start(cfg);
  }

  // troféu: vale a dificuldade mais fácil usada nas partidas do torneio
  function anotar(M, cfg) { M.minDiff = FB.Tec.menorDiff(M.minDiff, cfg.diff); }
  function premiar(kind, M) {
    var campeao = kind === 'liga' ? (M.round >= M.rounds.length ? standings(M)[0].k : null) : M.champion;
    if (campeao === M.user) FB.Tec.premiar({ comp: kind, time: M.user, nome: team(M.user).name, diff: M.minDiff || M.diff });
  }
  // escolha da formação; a Personalizada abre a prancheta
  function escolherForm(v, key, atual, fn) {
    if (v !== FB.Tatica.PERS) return fn(v);
    FB.Tatica.abrir([{ lado: 0, time: team(key), form: atual }], function (l, f) { fn(f); });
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
      '<div class="row"><label>Formação</label>' + seg('sForm', FB.Tatica.nomes().map(function (f) { return [f, f]; }), setup.form) + '</div>' +
      '<div class="row"><label>Gol só vale com "Prepare-se"</label>' + seg('sRule', [['on', 'Sim (regra oficial)'], ['off', 'Não']], setup.ruleShot ? 'on' : 'off') + '</div>' +
      '</section>' +
      '<section class="picker" style="margin-top:14px"><div class="pk-title">Escolha seu time</div><div class="pk-grid wide">' + grid + '</div></section>' +
      '<div class="play-row"><button class="ghost" id="cBack">Voltar</button><button class="big" id="cStart">Começar ▶</button></div>'
    );
    var bind = function (id, fn) { Array.prototype.forEach.call(box.querySelectorAll('#' + id + ' button'), function (b) { b.onclick = function () { fn(b.dataset.v); renderSetup(kind); }; }); };
    bind('sTurns', function (v) { setup.turns = Number(v); });
    bind('sDiff', function (v) { setup.diff = v; });
    bind('sForm', function (v) { escolherForm(v, setup.user, setup.form, function (f) { setup.form = f; renderSetup(kind); }); });
    bind('sRule', function (v) { setup.ruleShot = v === 'on'; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-team]'), function (b) { b.onclick = function () { FB.Sound.init(); FB.Sound.click(); setup.user = b.dataset.team; renderSetup(kind); }; });
    $('cBack').onclick = back;
    $('cStart').onclick = function () {
      var data = kind === 'liga' ? newLeague() : newCup();
      save(kind, data);
      kind === 'liga' ? renderLeague() : renderCup();
    };
  }

  // troca de dificuldade com o torneio em andamento (vale a partir da próxima partida)
  function diffRow(data) {
    return '<div class="row diff-row"><label>Dificuldade</label><div class="seg" id="hubDiff">' + DIFFS.map(function (o) {
      return '<button data-v="' + o[0] + '" class="' + (data.diff === o[0] ? 'on' : '') + '">' + o[1] + '</button>';
    }).join('') + '</div></div><button class="ghost" id="hubForm">📋 Tática: ' + esc(data.form) + '</button>';
  }
  function bindDiff(kind) {
    if ($('hubForm')) $('hubForm').onclick = function () {
      var M = load(kind); if (!M) return;
      FB.Tatica.abrir([{ lado: 0, time: team(M.user), form: M.form }], function (l, f) {
        var X = load(kind); if (!X) return;
        X.form = f; save(kind, X); $('hubForm').textContent = '📋 Tática: ' + f;
      });
    };
    var bs = document.querySelectorAll('#hubDiff button');
    Array.prototype.forEach.call(bs, function (b) {
      b.onclick = function () {
        var M = load(kind); if (!M) return;
        FB.Sound.init(); FB.Sound.click();
        M.diff = b.dataset.v; save(kind, M);
        Array.prototype.forEach.call(bs, function (x) { x.classList.toggle('on', x === b); });
      };
    });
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
      var zone = pos < 3 ? 'z-lib' : pos >= tab.length - 4 ? 'z-reb' : '';
      return '<tr' + cls + '><td class="' + zone + '">' + (pos + 1) + '</td><td class="tn"><i data-chip="' + s.k + '"></i>' + esc(team(s.k).name) + '</td><td><b>' + s.P + '</b></td><td>' + s.J + '</td><td>' + s.V + '</td><td>' + s.E + '</td><td>' + s.D + '</td><td>' + s.GP + '</td><td>' + s.GC + '</td><td>' + (s.GP - s.GC) + '</td></tr>';
    }).join('');
    var next = '';
    if (!done) {
      var ug = userGame(L), home = ug.g[0] === L.user, opp = home ? ug.g[1] : ug.g[0];
      next = '<div class="nextmatch"><div class="nm-label">Rodada ' + (L.round + 1) + ' de ' + total + ' · ' + (home ? 'em casa' : 'fora de casa') + '</div>' +
        '<div class="nm-teams"><span><i data-chip="' + ug.g[0] + '" data-size="40"></i>' + esc(team(ug.g[0]).name) + '</span><b>×</b><span><i data-chip="' + ug.g[1] + '" data-vs="' + ug.g[0] + '" data-size="40"></i>' + esc(team(ug.g[1]).name) + '</span></div>' +
        diffRow(L) + '<button class="big" id="cPlay">Jogar partida ▶</button></div>';
    } else {
      var champ = tab[0].k, myPos = tab.map(function (s) { return s.k; }).indexOf(L.user) + 1;
      next = '<div class="nextmatch"><div class="nm-label">Campeonato encerrado</div><div class="nm-teams"><span><i data-chip="' + champ + '" data-size="48"></i>' + esc(team(champ).name) + ' é o campeão!</span></div>' +
        '<p>Seu time terminou em ' + myPos + 'º lugar.</p>' + goLiberta(L.user) + '<button class="' + (myPos > 3 ? 'big' : 'ghost') + '" id="cNew">Novo campeonato</button></div>';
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
      '<p class="legend"><span class="z-lib">■</span> 3 primeiros: Libertadores  <span class="z-reb">■</span> 4 últimos · desempate: vitórias, saldo, gols pró</p>' +
      last +
      '<div class="play-row"><button class="ghost" id="cMenu">Voltar ao menu</button><button class="ghost" id="cAbandon">Abandonar campeonato</button></div>'
    );
    if ($('cPlay')) $('cPlay').onclick = function () { playLeague(); };
    bindDiff('liga'); bindLiberta();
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
      anotar(M, cfg);
      save('liga', M); premiar('liga', M); recordVagas();
    };
    cfg.onContinue = renderLeague;
    playMatch(cfg, 'liga');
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

  function tieHtml(t, phase, user, nLegs) {
    nLegs = nLegs || legsOf(phase);
    var s = agg(t), me = t.a === user || t.b === user ? ' me' : '';
    var legs = t.legs.map(function (l) { return l[0] + '×' + l[1]; }).join(' / ') || 'a jogar';
    var w = t.winner ? (t.winner === t.a ? 'a' : 'b') : '';
    return '<div class="tie' + me + '"><span class="' + (w === 'a' ? 'win' : w ? 'lose' : '') + '"><i data-chip="' + t.a + '"></i>' + esc(team(t.a).name) + '</span>' +
      '<b>' + (t.legs.length ? s[0] + ' × ' + s[1] : 'x') + '</b>' +
      '<span class="' + (w === 'b' ? 'win' : w ? 'lose' : '') + '">' + esc(team(t.b).name) + '<i data-chip="' + t.b + '"></i></span>' +
      '<small>' + (nLegs === 2 ? 'Jogos: ' + legs : 'Jogo único') + (t.extra ? ' · prorrogação' : '') + (t.pens ? ' · pênaltis ' + t.pens[0] + '×' + t.pens[1] : '') + '</small></div>';
  }

  function renderCup() {
    var C = load('copa');
    if (!C) return renderSetup('copa');
    var head = '<header class="brand"><div class="logo"><span>FB</span></div><div><h1>Copa do Brasil 2027</h1><p>Você é o ' + esc(team(C.user).name) + ' · progresso salvo automaticamente neste aparelho</p></div></header>';
    var next = '';
    if (C.champion) {
      next = '<div class="nextmatch"><div class="nm-label">Copa encerrada</div><div class="nm-teams"><span><i data-chip="' + C.champion + '" data-size="48"></i>' + esc(team(C.champion).name) + ' é o campeão!</span></div>' +
        (C.champion === C.user ? '<p>Parabéns, a taça é sua!</p>' : '') + goLiberta(C.user) + '<button class="big" id="cNew">Nova Copa</button></div>';
    } else if (C.out) {
      next = '<div class="nextmatch"><div class="nm-label">Seu time foi eliminado</div><p>A Copa segue: ' + CUP_PHASES[C.phase] + '.</p><button class="big" id="cSim">Simular até o fim</button> <button class="ghost" id="cNew">Nova Copa</button></div>';
    } else {
      var t = userTie(C), leg = t.legs.length, single = legsOf(C.phase) === 1;
      var userIsA = t.a === C.user, homeKey = single ? t.a : (leg === 0 ? t.a : t.b);
      var opp = userIsA ? t.b : t.a, s = agg(t);
      var legLabel = single ? 'Jogo único' : (leg === 0 ? 'Jogo de ida' : 'Jogo de volta');
      var aggTxt = leg > 0 ? '<p>Placar da ida: ' + esc(team(t.a).short) + ' ' + s[0] + ' × ' + s[1] + ' ' + esc(team(t.b).short) + '</p>' : '';
      next = '<div class="nextmatch"><div class="nm-label">' + CUP_PHASES[C.phase] + ' · ' + legLabel + ' · ' + (single ? 'campo neutro' : (homeKey === C.user ? 'em casa' : 'fora de casa')) + '</div>' +
        '<div class="nm-teams"><span><i data-chip="' + C.user + '"' + (!single && homeKey === opp ? ' data-vs="' + opp + '"' : '') + ' data-size="40"></i>' + esc(team(C.user).name) + '</span><b>×</b><span><i data-chip="' + opp + '"' + (single || homeKey === C.user ? ' data-vs="' + C.user + '"' : '') + ' data-size="40"></i>' + esc(team(opp).name) + '</span></div>' +
        aggTxt + diffRow(C) + '<button class="big" id="cPlay">Jogar partida ▶</button></div>';
    }
    var cur = (C.champion ? '' : '<h3>' + CUP_PHASES[C.phase] + '</h3><div class="ties">' + C.ties.map(function (t) { return tieHtml(t, C.phase, C.user); }).join('') + '</div>');
    var hist = C.history.slice().reverse().map(function (h) {
      return '<details><summary>' + CUP_PHASES[h.phase] + '</summary><div class="ties">' + h.ties.map(function (t) { return tieHtml(t, h.phase, C.user); }).join('') + '</div></details>';
    }).join('');
    var box = show(head + next + cur + (hist ? '<h3>Fases anteriores</h3>' + hist : '') +
      '<p class="legend">Os 12 clubes de fora da Série A são uma simulação das fases anteriores. Mando de campo e confrontos por sorteio a cada fase.</p>' +
      '<div class="play-row"><button class="ghost" id="cMenu">Voltar ao menu</button><button class="ghost" id="cAbandon">Abandonar Copa</button></div>');
    if ($('cPlay')) $('cPlay').onclick = playCup;
    bindDiff('copa'); bindLiberta();
    if ($('cSim')) $('cSim').onclick = function () {
      var M = load('copa'), guard = 0;
      while (!M.champion && guard++ < 20) { simLeg(M, null); simLeg(M, null); advance(M); }
      save('copa', M); recordVagas(); renderCup();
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
      anotar(M, cfg);
      save('copa', M); premiar('copa', M); recordVagas();
    };
    cfg.onContinue = renderCup;
    playMatch(cfg, 'copa');
  }

  /* ================= VAGAS (Brasileirão / Copa do Brasil -> Libertadores -> Mundial) ================= */
  // {liga: {user, order, ok, used}, copa: {user, finalists, ok, used}, mundial: {user, conm, used}}
  function vagas() { return load('vagas') || {}; }
  // chamado sempre que um torneio nacional termina (e ao abrir a Libertadores, para torneios já salvos)
  function recordVagas() {
    var V = vagas(), L = load('liga'), C = load('copa');
    if (L && L.round >= L.rounds.length && !L.counted) {
      var order = standings(L).map(function (s) { return s.k; });
      V.liga = { user: L.user, order: order, ok: order.indexOf(L.user) < 3, used: false };
      L.counted = true; save('vagas', V); save('liga', L);
    }
    if (C && C.champion && !C.counted) {
      var f = C.history[C.history.length - 1].ties[0];
      V.copa = { user: C.user, finalists: [C.champion, f.a === C.champion ? f.b : f.a], ok: f.a === C.user || f.b === C.user, used: false };
      C.counted = true; save('vagas', V); save('copa', C);
    }
    return V;
  }
  function libertaClubs() {
    var V = recordVagas(), out = [];
    ['liga', 'copa'].forEach(function (k) { var v = V[k]; if (v && v.ok && !v.used && out.indexOf(v.user) < 0) out.push(v.user); });
    return out;
  }
  // 5 brasileiros: finalistas da Copa do Brasil + 3 primeiros do Brasileirão; vaga repetida passa para o próximo da tabela
  function brazilians(user) {
    var V = vagas(), out = [user], add = function (k) { if (k && out.length < 5 && out.indexOf(k) < 0) out.push(k); };
    if (V.liga) V.liga.order.slice(0, 3).forEach(add);
    if (V.copa) V.copa.finalists.forEach(add);
    if (V.liga) V.liga.order.forEach(add);
    ['brasil:1', 'brasil:0', 'brasil:5', 'brasil:7', 'brasil:9', 'brasil:4'].forEach(add);   // classificados reais de 2027
    return out;
  }
  function goLiberta(champ) {
    if (load('liberta')) return '';
    return libertaClubs().indexOf(champ) >= 0 ? '<p><b>🏆 Classificado para a Libertadores!</b></p><button class="big" id="cLiberta">Jogar a Libertadores ▶</button> ' : '';
  }
  function bindLiberta() { if ($('cLiberta')) $('cLiberta').onclick = function () { open('liberta'); }; }

  /* ================= LIBERTADORES e MUNDIAL (grupos + mata-mata) ================= */
  var INTL = {
    liberta: { name: 'Libertadores 2027', short: 'Libertadores', legs: 2, quit: 'O progresso da Libertadores será apagado. A sua vaga continua valendo.',
      info: '32 clubes em 8 grupos de 4, com jogos de ida e volta; os 2 primeiros avançam. Oitavas, quartas e semifinal em ida e volta (empate no placar somado vai para os pênaltis). Final em jogo único, com prorrogação e pênaltis.',
      note: 'Desempate no grupo: confronto direto (pontos, saldo e gols), saldo geral, gols pró e sorteio. Quem fez melhor campanha nos grupos decide em casa. Times do mesmo grupo não se enfrentam nas oitavas.' },
    mundial: { name: 'Mundial de Clubes', short: 'Mundial', legs: 1, quit: 'O progresso do Mundial será apagado. A sua vaga continua valendo.',
      info: '32 clubes em 8 grupos de 4, todos contra todos em turno único e campo neutro; os 2 primeiros avançam. Oitavas, quartas, semifinal e final em jogo único: empatou, tem prorrogação e depois pênaltis.',
      note: 'Desempate no grupo: confronto direto (pontos, saldo e gols), saldo geral, gols pró e sorteio. Participantes simulados com base na edição de 2025.' }
  };
  var KO = ['Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'], EXTRA = 40;   // 30 min de prorrogação na escala de 2 min = 90
  var SCHED = [[[0, 1], [2, 3]], [[1, 2], [3, 0]], [[0, 2], [1, 3]]];
  SCHED = SCHED.concat(SCHED.map(function (r) { return r.map(function (g) { return [g[1], g[0]]; }); }));
  var GL = 'ABCDEFGH';
  function from(k) { return k.indexOf('brasil:') === 0 || k.indexOf('outros:') === 0 ? 'BRA' : k.indexOf('europa:') === 0 ? 'EUR' : team(k).from; }
  function keysOf(cat) { return FB.TEAMS[cat].map(function (t, i) { return cat + ':' + i; }); }

  // sorteio dos grupos, pote por pote; can(grupo, clube) aplica as restrições
  function drawGroups(pots, can) {
    for (var n = 0; n < 3000; n++) {
      var gs = GL.split('').map(function () { return []; }), ok = true;
      for (var p = 0; p < pots.length && ok; p++) {
        var free = shuffle([0, 1, 2, 3, 4, 5, 6, 7]), list = shuffle(pots[p].slice());
        for (var i = 0; i < list.length && ok; i++) {
          var j = 0;
          while (j < free.length && n < 2999 && !can(gs[free[j]], list[i])) j++;
          if (j >= free.length) ok = false; else gs[free.splice(j, 1)[0]].push(list[i]);
        }
      }
      if (ok) return gs;
    }
  }
  function newLiberta(user) {
    var br = brazilians(user), pots = [br.slice(0, 3), br.slice(3), [], []];
    keysOf('america').forEach(function (k) { pots[team(k).pot - 1].push(k); });
    // clubes do mesmo país não caem no mesmo grupo (menos os que vêm da fase preliminar)
    return drawGroups(pots, function (g, k) { return team(k).pre || !g.some(function (o) { return from(o) === from(k); }); });
  }
  function newMundial(user, conm) {
    var eu = keysOf('europa'), main = [0, 2, 4, 5].map(function (i) { return 'europa:' + i; });   // Real Madrid, City, Bayern e PSG
    var rest = shuffle(eu.filter(function (k) { return main.indexOf(k) < 0; })).slice(0, 8);
    var sa = [user].concat(conm), pots = [main.concat(sa.slice(0, 4)), rest, sa.slice(4, 6), []];
    keysOf('mundo').forEach(function (k) { pots[team(k).pot - 1].push(k); });
    var conf = function (k) { var f = from(k); return ['EUR', 'ASI', 'NOR', 'AFR', 'OCE'].indexOf(f) >= 0 ? f : 'SUL'; };
    // no máximo 2 europeus por grupo e 1 de cada uma das outras confederações
    return drawGroups(pots, function (g, k) { return g.filter(function (o) { return conf(o) === conf(k); }).length < (conf(k) === 'EUR' ? 2 : 1); });
  }

  function rounds(M) { return M.kind === 'liberta' ? 6 : 3; }
  function row(k) { return { k: k, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0 }; }
  function tally(M, gi, only) {   // only: conta só os jogos entre estes clubes (confronto direto)
    var tab = {}; M.groups[gi].forEach(function (k) { tab[k] = row(k); });
    for (var r = 0; r < rounds(M); r++) SCHED[r].forEach(function (g, i) {
      var res = M.results[r + '-' + gi + '-' + i], h = tab[M.groups[gi][g[0]]], a = tab[M.groups[gi][g[1]]];
      if (!res || (only && (only.indexOf(h.k) < 0 || only.indexOf(a.k) < 0))) return;
      h.J++; a.J++; h.GP += res[0]; h.GC += res[1]; a.GP += res[1]; a.GC += res[0];
      if (res[0] > res[1]) { h.V++; h.P += 3; a.D++; } else if (res[0] < res[1]) { a.V++; a.P += 3; h.D++; } else { h.E++; a.E++; h.P++; a.P++; }
    });
    return tab;
  }
  function sg(x) { return x.GP - x.GC; }
  function groupTable(M, gi) {
    var tab = tally(M, gi), list = M.groups[gi].map(function (k) { return tab[k]; }), h2h = {};
    list.forEach(function (x) {
      var same = list.filter(function (y) { return y.P === x.P; }).map(function (y) { return y.k; });
      h2h[x.k] = tally(M, gi, same)[x.k];
    });
    return list.sort(function (x, y) {
      var a = h2h[x.k], b = h2h[y.k];
      return (y.P - x.P) || (b.P - a.P) || (sg(b) - sg(a)) || (b.GP - a.GP) || (sg(y) - sg(x)) || (y.GP - x.GP) || (M.lot[x.k] - M.lot[y.k]);
    });
  }
  function myGame(M) {
    for (var gi = 0; gi < 8; gi++) {
      var ix = M.groups[gi].indexOf(M.user); if (ix < 0) continue;
      for (var i = 0; i < 2; i++) { var g = SCHED[M.round][i]; if (g[0] === ix || g[1] === ix) return { gi: gi, i: i, g: [M.groups[gi][g[0]], M.groups[gi][g[1]]] }; }
    }
  }
  function simGroupRound(M, skip) {
    for (var gi = 0; gi < 8; gi++) for (var i = 0; i < 2; i++) {
      if (skip && skip.gi === gi && skip.i === i) continue;
      M.results[M.round + '-' + gi + '-' + i] = M.kind === 'liberta' ? simScore() : [poisson(1.2), poisson(1.2)];
    }
    M.round++;
    if (M.round >= rounds(M)) startKO(M);
  }
  function koLegs(M, ph) { return M.kind === 'liberta' && ph < 3 ? 2 : 1; }
  function koTie(M, x, y) {   // b = melhor campanha (decide em casa); no Mundial a ordem só define quem aparece primeiro
    var swap = M.kind === 'liberta' ? M.seed[x] < M.seed[y] : false;
    return { a: swap ? y : x, b: swap ? x : y, legs: [], pens: null, winner: null };
  }
  function startKO(M) {
    var first = [], second = [];
    for (var gi = 0; gi < 8; gi++) { var t = groupTable(M, gi); t[0].g = t[1].g = gi; first.push(t[0]); second.push(t[1]); }
    var F1 = first.slice(), S2 = second.slice(), best = function (x, y) { return (y.P - x.P) || (sg(y) - sg(x)) || (y.GP - x.GP) || (M.lot[x.k] - M.lot[y.k]); };
    M.seed = {};   // campanha geral: líderes 1 a 8, segundos 9 a 16
    first.slice().sort(best).concat(second.slice().sort(best)).forEach(function (x, i) { M.seed[x.k] = i + 1; });
    M.stage = 'ko'; M.phase = 0;
    if (M.kind === 'mundial') {   // chaveamento fixo da edição de 2025
      M.ties = [[4, 5], [6, 7], [0, 1], [2, 3], [1, 0], [3, 2], [7, 6], [5, 4]].map(function (p) { return koTie(M, first[p[0]].k, second[p[1]].k); });
    } else {
      do { shuffle(F1); shuffle(S2); } while (F1.some(function (x, i) { return x.g === S2[i].g; }));   // não repete adversário do grupo
      M.ties = S2.map(function (x, i) { return koTie(M, x.k, F1[i].k); });
    }
    if (!M.seed[M.user]) M.out = true;
  }
  function koDecide(M, t) {
    if (t.legs.length < koLegs(M, M.phase)) return;
    var s = agg(t);
    if (s[0] !== s[1]) t.winner = s[0] > s[1] ? t.a : t.b;
    else { if (!t.pens) t.pens = simPens(); t.winner = t.pens[0] > t.pens[1] ? t.a : t.b; }
  }
  function koSim(M, except) {
    var two = koLegs(M, M.phase) === 2;
    M.ties.forEach(function (t) {
      if (t === except || t.winner) return;
      var sc = two ? simScore() : [poisson(1.2), poisson(1.2)];
      if (two && t.legs.length === 1) sc = [sc[1], sc[0]];
      if (!two && sc[0] === sc[1]) { sc[0] += poisson(0.4); sc[1] += poisson(0.4); t.extra = true; }
      t.legs.push(sc);
      koDecide(M, t);
    });
  }
  function koAdvance(M) {
    if (!M.ties.every(function (t) { return t.winner; })) return;
    M.history.push({ phase: M.phase, ties: M.ties });
    var w = M.ties.map(function (t) { return t.winner; });
    if (w.indexOf(M.user) < 0) M.out = true;
    if (M.phase === 3) { M.champion = w[0]; return; }
    M.phase++;
    M.ties = [];
    for (var i = 0; i < w.length; i += 2) M.ties.push(koTie(M, w[i], w[i + 1]));
  }
  // terminou para o usuário: gasta a vaga; campeão da Libertadores ganha a vaga no Mundial
  function settle(M) {
    if (!M.out && !M.champion) return;
    var V = vagas();
    if (M.kind === 'mundial') { if (V.mundial) V.mundial.used = true; }
    else {
      ['liga', 'copa'].forEach(function (k) { if (V[k] && V[k].user === M.user) V[k].used = true; });
      if (M.champion === M.user && !M.prized) {
        // outros 5 sul-americanos: quem foi mais longe na Libertadores, no máximo 2 por país
        var conm = [], count = {}; count.BRA = 1;
        M.history.slice().reverse().forEach(function (h) { h.ties.forEach(function (t) {
          var l = t.winner === t.a ? t.b : t.a, c = from(l);
          if (conm.length < 5 && (count[c] || 0) < 2) { conm.push(l); count[c] = (count[c] || 0) + 1; }
        }); });
        keysOf('america').forEach(function (k) { if (conm.length < 5 && conm.indexOf(k) < 0) conm.push(k); });
        V.mundial = { user: M.user, conm: conm, used: false }; M.prized = true;
      }
    }
    save('vagas', V);
  }

  function renderIntlSetup(kind) {
    var I = INTL[kind], V = recordVagas();
    var clubs = kind === 'liberta' ? libertaClubs() : (V.mundial && !V.mundial.used ? [V.mundial.user] : []);
    var head = '<header class="brand"><div class="logo"><span>FB</span></div><div><h1>' + I.name + '</h1><p>' + I.info + '</p></div></header>';
    if (!clubs.length) {
      show(head + '<div class="nextmatch"><div class="nm-label">🔒 Você ainda não tem vaga</div>' +
        (kind === 'liberta'
          ? '<p>Termine entre os <b>3 primeiros do Brasileirão</b> ou chegue à <b>final da Copa do Brasil</b>.</p><button class="big" id="gLiga">Brasileirão ▶</button> <button class="big" id="gCopa">Copa do Brasil ▶</button>'
          : '<p>Ganhe a <b>Libertadores</b> para disputar o Mundial.</p><button class="big" id="gLib">Libertadores ▶</button>') +
        '</div><div class="play-row"><button class="ghost" id="cBack">Voltar ao menu</button></div>');
      if ($('gLiga')) { $('gLiga').onclick = function () { open('liga'); }; $('gCopa').onclick = function () { open('copa'); }; }
      if ($('gLib')) $('gLib').onclick = function () { open('liberta'); };
      $('cBack').onclick = back;
      return;
    }
    if (clubs.indexOf(setup.user) < 0) setup.user = clubs[0];
    var seg = function (id, list, cur) { return '<div class="seg" id="' + id + '">' + list.map(function (o) { return '<button data-v="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
    var box = show(head + '<section class="opts">' +
      '<div class="row"><label>Dificuldade</label>' + seg('sDiff', DIFFS, setup.diff) + '</div>' +
      '<div class="row"><label>Formação</label>' + seg('sForm', FB.Tatica.nomes().map(function (f) { return [f, f]; }), setup.form) + '</div>' +
      '<div class="row"><label>Gol só vale com "Prepare-se"</label>' + seg('sRule', [['on', 'Sim (regra oficial)'], ['off', 'Não']], setup.ruleShot ? 'on' : 'off') + '</div></section>' +
      '<section class="picker" style="margin-top:14px"><div class="pk-title">Seu time classificado</div><div class="pk-grid wide">' + clubs.map(function (k) {
        return '<button class="pk-team' + (setup.user === k ? ' on' : '') + '" data-team="' + k + '"><i data-chip="' + k + '" data-size="36"></i><span>' + esc(team(k).name) + '</span></button>';
      }).join('') + '</div></section>' +
      '<div class="play-row"><button class="ghost" id="cBack">Voltar</button><button class="big" id="cStart">Sortear grupos ▶</button></div>');
    var bind = function (id, fn) { Array.prototype.forEach.call(box.querySelectorAll('#' + id + ' button'), function (b) { b.onclick = function () { fn(b.dataset.v); renderIntlSetup(kind); }; }); };
    bind('sDiff', function (v) { setup.diff = v; });
    bind('sForm', function (v) { escolherForm(v, setup.user, setup.form, function (f) { setup.form = f; renderIntlSetup(kind); }); });
    bind('sRule', function (v) { setup.ruleShot = v === 'on'; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-team]'), function (b) { b.onclick = function () { setup.user = b.dataset.team; renderIntlSetup(kind); }; });
    $('cBack').onclick = back;
    $('cStart').onclick = function () {
      var groups = kind === 'liberta' ? newLiberta(setup.user) : newMundial(setup.user, V.mundial.conm), lot = {};
      groups.forEach(function (g) { shuffle(g); g.forEach(function (k) { lot[k] = Math.random(); }); });
      save(kind, { v: 1, kind: kind, user: setup.user, diff: setup.diff, form: setup.form, ruleShot: setup.ruleShot, stage: 'g', groups: groups, lot: lot, round: 0, results: {}, phase: 0, ties: [], history: [], out: false, champion: null });
      renderIntl(kind);
    };
  }

  function groupHtml(M, gi) {
    return '<div class="grp"><h4>Grupo ' + GL[gi] + '</h4><table class="standings"><thead><tr><th>#</th><th class="tn">Time</th><th>P</th><th>J</th><th>V</th><th>SG</th><th>GP</th></tr></thead><tbody>' +
      groupTable(M, gi).map(function (s, pos) {
        return '<tr' + (s.k === M.user ? ' class="me"' : '') + '><td class="' + (pos < 2 ? 'z-lib' : '') + '">' + (pos + 1) + '</td><td class="tn"><i data-chip="' + s.k + '"></i>' + esc(team(s.k).name) + '</td><td><b>' + s.P + '</b></td><td>' + s.J + '</td><td>' + s.V + '</td><td>' + sg(s) + '</td><td>' + s.GP + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function vsHtml(home, away) {
    return '<div class="nm-teams"><span><i data-chip="' + home + '" data-size="40"></i>' + esc(team(home).name) + '</span><b>×</b><span><i data-chip="' + away + '" data-vs="' + home + '" data-size="40"></i>' + esc(team(away).name) + '</span></div>';
  }

  // próximo jogo do usuário: adversário, mando (0 casa, 1 fora, null neutro) e texto
  function nextIntl(M) {
    var neutral = M.kind === 'mundial';
    if (M.stage === 'g') {
      var ug = myGame(M), home = ug.g[0] === M.user;
      return { ug: ug, opp: home ? ug.g[1] : ug.g[0], first: home, home: neutral ? null : home ? 0 : 1, txt: 'Grupo ' + GL[ug.gi] + ' · Rodada ' + (M.round + 1) + ' de ' + rounds(M) };
    }
    var t = userTie(M), leg = t.legs.length, two = koLegs(M, M.phase) === 2, isA = t.a === M.user, h = leg === 0 ? t.a : t.b;
    return { t: t, leg: leg, two: two, isA: isA, opp: isA ? t.b : t.a, home: two ? (h === M.user ? 0 : 1) : null, last: !two || leg === 1,
      txt: KO[M.phase] + ' · ' + (two ? (leg === 0 ? 'Jogo de ida' : 'Jogo de volta') : 'Jogo único') };
  }

  function renderIntl(kind) {
    var M = load(kind), I = INTL[kind];
    if (!M) return startSetup(kind);
    var next = '';
    if (M.champion) {
      var won = M.champion === M.user, V = vagas();
      next = '<div class="nextmatch"><div class="nm-label">' + I.name + ' · fim</div><div class="nm-teams"><span><i data-chip="' + M.champion + '" data-size="48"></i>' + esc(team(M.champion).name) + (kind === 'mundial' ? ' é campeão do mundo!' : ' é o campeão!') + '</span></div>' +
        (won ? '<p>Parabéns, a taça é sua!</p>' : '') +
        (won && kind === 'liberta' && V.mundial && !V.mundial.used ? '<p><b>🌎 Classificado para o Mundial de Clubes!</b></p><button class="big" id="cMundial">Jogar o Mundial ▶</button> ' : '') +
        '<button class="ghost" id="cNew">Encerrar e disputar nova vaga</button></div>';
    } else if (M.out) {
      next = '<div class="nextmatch"><div class="nm-label">Seu time foi eliminado</div><p>A competição segue: ' + KO[M.phase] + '.</p><button class="big" id="cSim">Simular até o fim</button> <button class="ghost" id="cNew">Encerrar e disputar nova vaga</button></div>';
    } else {
      var n = nextIntl(M), s = n.t ? agg(n.t) : null;
      next = '<div class="nextmatch"><div class="nm-label">' + n.txt + ' · ' + (n.home === null ? 'campo neutro' : n.home === 0 ? 'em casa' : 'fora de casa') + '</div>' +
        (n.home === 1 ? vsHtml(n.opp, M.user) : vsHtml(M.user, n.opp)) +
        (n.t && n.leg > 0 ? '<p>Placar da ida: ' + esc(team(n.t.a).short) + ' ' + s[0] + ' × ' + s[1] + ' ' + esc(team(n.t.b).short) + '</p>' : '') +
        diffRow(M) + '<button class="big" id="cPlay">Jogar partida ▶</button></div>';
    }
    var tie = function (t, ph) { return tieHtml(t, ph, M.user, koLegs(M, ph)); };
    var gs = M.groups.map(function (g, i) { return i; }), mine = gs.filter(function (i) { return M.groups[i].indexOf(M.user) >= 0; })[0];
    gs.splice(gs.indexOf(mine), 1); gs.unshift(mine);   // o seu grupo aparece primeiro
    var groups = '<div class="grps">' + gs.map(function (i) { return groupHtml(M, i); }).join('') + '</div>';
    var body = M.stage === 'g' ? '<h3>Fase de grupos</h3>' + groups : (M.champion ? '' : '<h3>' + KO[M.phase] + '</h3><div class="ties">' + M.ties.map(function (t) { return tie(t, M.phase); }).join('') + '</div>') +
      '<h3>Fases anteriores</h3>' + M.history.slice().reverse().map(function (h) { return '<details><summary>' + KO[h.phase] + '</summary><div class="ties">' + h.ties.map(function (t) { return tie(t, h.phase); }).join('') + '</div></details>'; }).join('') +
      '<details><summary>Fase de grupos</summary>' + groups + '</details>';
    var box = show('<header class="brand"><div class="logo"><span>FB</span></div><div><h1>' + I.name + '</h1><p>Você é o ' + esc(team(M.user).name) + ' · progresso salvo automaticamente neste aparelho</p></div></header>' +
      next + body + '<p class="legend"><span class="z-lib">■</span> classificados. ' + I.note + '</p>' +
      '<div class="play-row"><button class="ghost" id="cMenu">Voltar ao menu</button>' + (M.out || M.champion ? '' : '<button class="ghost" id="cAbandon">Abandonar</button>') + '</div>');
    var restart = function () { clear(kind); startSetup(kind); };
    if ($('cPlay')) $('cPlay').onclick = function () { playIntl(kind); };
    bindDiff(kind);
    if ($('cSim')) $('cSim').onclick = function () {
      var X = load(kind), guard = 0;
      while (!X.champion && guard++ < 20) { koSim(X, null); koAdvance(X); }
      settle(X); save(kind, X); renderIntl(kind);
    };
    if ($('cMundial')) $('cMundial').onclick = function () { open('mundial'); };
    if ($('cNew')) $('cNew').onclick = restart;
    $('cMenu').onclick = back;
    if ($('cAbandon')) $('cAbandon').onclick = function () { confirmBox(box, I.quit, restart); };
  }

  function playIntl(kind) {
    var M = load(kind), n = nextIntl(M), stage = M.stage, round = M.round, phase = M.phase;
    var cfg = baseCfg(M, n.opp, INTL[kind].short + ' · ' + n.txt + (n.home === null ? '' : n.home === 0 ? ' · casa' : ' · fora'));
    cfg.home = n.home;
    if (n.t && n.last) {
      var s = agg(n.t);
      cfg.shootoutIf = n.isA ? { a0: s[0], a1: s[1] } : { a0: s[1], a1: s[0] };
      if (!n.two) cfg.extraTime = EXTRA;
    }
    cfg.onEnd = function (res) {
      var X = load(kind), sc = res.score;
      if (!X || X.stage !== stage || X.round !== round || X.phase !== phase) return;
      if (stage === 'g') {
        X.results[round + '-' + n.ug.gi + '-' + n.ug.i] = n.first ? [sc[0], sc[1]] : [sc[1], sc[0]];
        simGroupRound(X, n.ug);
      } else {
        var t = userTie(X); if (!t || t.legs.length !== n.leg) return;
        t.legs.push(n.isA ? [sc[0], sc[1]] : [sc[1], sc[0]]);
        if (res.extra) t.extra = true;
        if (res.pens) t.pens = n.isA ? res.pens.slice() : [res.pens[1], res.pens[0]];
        koDecide(X, t); koSim(X, t); koAdvance(X);
      }
      anotar(X, cfg);
      settle(X); save(kind, X); premiar(kind, X);
    };
    cfg.onContinue = function () { renderIntl(kind); };
    playMatch(cfg, kind);
  }

  /* ---------- entrada ---------- */
  function startSetup(kind) {
    var m = {};
    try { m = JSON.parse(localStorage.getItem('fb-cfg') || '{}') || {}; } catch (e) { }
    setup = { user: 'brasil:0', turns: 1, diff: m.diff || 'medio', form: (m.forms && m.forms[0]) || '4-4-2', ruleShot: m.ruleShot !== false };
    INTL[kind] ? renderIntlSetup(kind) : renderSetup(kind);
  }
  function open(kind) {
    FB.Sound.init();
    if (INTL[kind]) return load(kind) ? renderIntl(kind) : startSetup(kind);
    if (load(kind)) return kind === 'liga' ? renderLeague() : renderCup();
    startSetup(kind);
  }

  return { open: open, paintChips: paintChips };
})();
