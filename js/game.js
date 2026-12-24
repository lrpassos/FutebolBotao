/* Partida: regras (3 toques, faltas, Prepare-se), turnos, entrada (estilingue), HUD e laço principal */
window.FB = window.FB || {};
FB.Game = (function () {
  var F = FB.F, W = F.W, H = F.H, S = FB.Sound, R = FB.R;
  var $ = function (id) { return document.getElementById(id); };

  var G = {
    cfg: null, world: null, teams: [null, null], score: [0, 0], turn: 0, touches: 0,
    announced: false, state: 'idle', human: [true, false], move: null, prep: null, kDown: [0, 0], refT: 0,
    stats: null, session: 0, paused: false, aiBusy: false, aiAim: null, drag: null,
    view: null, timeScale: 1, slowT: 0, goalT: 0, particles: [], lastScorer: 0, conceding: 0,
    running: false
  };
  var canvas, ctx, dpr = 1, fieldLayer, fieldCtx, last = 0, toastTimer = 0;

  /* ---------- tela / câmera ---------- */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var cw = window.innerWidth, ch = window.innerHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    // tela cheia: placar e botões ficam por cima da madeira e o campo ocupa quase toda a tela
    var full = !!(document.fullscreenElement || document.webkitFullscreenElement);
    // área que precisa caber: no modo normal a moldura inteira; em tela cheia só uma beirada da madeira
    var pad = full ? F.M + 10 : F.M + F.FRAME;
    var x0 = -pad, x1 = W + pad, y0 = -pad, y1 = H + pad;
    var bw = x1 - x0, bh = y1 - y0;
    // tela cheia larga: placar numa coluna à esquerda e botões à direita, campo com a altura toda
    var sideHud = false, sideW = 0;
    if (full && G.orient !== 'v' && cw > ch) {
      var sh = (ch - 8) / bh, room = (cw - bw * sh) / 2;
      if (room >= 165) { sideHud = true; sideW = Math.min(260, Math.floor(room)); }
    }
    document.body.classList.toggle('side-hud', sideHud);
    document.body.style.setProperty('--sideW', sideW + 'px');
    // tablet (toque): placar e botões são maiores, então reserva um pouco mais de espaço
    var tablet = window.matchMedia && matchMedia('(pointer: coarse) and (min-width: 761px) and (max-width: 1366px)').matches;
    // celular: dica em cima e botões numa linha só embaixo (em pé precisa de mais espaço)
    var phone = !sideHud && Math.min(cw, ch) < 600;
    document.body.classList.toggle('phone', phone);
    var top = sideHud ? 4 : full ? 40 : tablet ? 70 : 62, bottom = sideHud ? 4 : full ? 50 : tablet ? 86 : 74, side = sideHud ? sideW : full ? 0 : 6;
    // Bola alta / Peteleco à esquerda e Prepare-se à direita (tablet e computador); no celular ficam embaixo
    var sideAct = !sideHud && Math.min(cw, ch) >= 600;
    document.body.classList.toggle('side-actions', sideAct);
    if (sideAct) side = Math.max(side, 88);
    if (phone && ch > cw) { top = 104; bottom = 116; }
    var aw = cw - side * 2, ah = ch - top - bottom;
    // posição do campo: 'auto' segue a tela; 'h' horizontal; 'v' vertical
    var portrait = sideHud ? false : G.orient === 'v' ? true : G.orient === 'h' ? false : ah > aw * 1.05;
    var s = portrait ? Math.min(aw / bh, ah / bw) : Math.min(aw / bw, ah / bh);
    var vw = portrait ? bh * s : bw * s, vh = portrait ? bw * s : bh * s;
    var ox = side + (aw - vw) / 2, oy = top + (ah - vh) / 2;
    // ox/oy apontam sempre para o canto da moldura completa (BX0/BY0), que pode ficar fora da tela
    if (!portrait) { ox -= (x0 - F.BX0) * s; oy -= (y0 - F.BY0) * s; }
    else { ox -= (y0 - F.BY0) * s; oy -= (F.BX1 - x1) * s; }
    document.body.classList.toggle('fv', portrait);   // campo em pé
    G.view = { s: s, portrait: portrait, full: full, ox: ox, oy: oy };
    fieldLayer.width = canvas.width; fieldLayer.height = canvas.height;
    fieldCtx.setTransform(1, 0, 0, 1, 0, 0);
    fieldCtx.clearRect(0, 0, fieldLayer.width, fieldLayer.height);
    applyView(fieldCtx);
    if (G.teams[0] && G.teams[1] && G.cfg) {
      var home = G.cfg.home === undefined ? 0 : G.cfg.home;   // amistoso: o primeiro time é o da casa
      R.drawCrowd(fieldCtx, G.teams, home);
    }
    R.drawField(fieldCtx);
  }
  function applyView(c) {
    var v = G.view, s = v.s;
    if (!v.portrait) c.setTransform(s * dpr, 0, 0, s * dpr, (v.ox - F.BX0 * s) * dpr, (v.oy - F.BY0 * s) * dpr);
    else c.setTransform(0, -s * dpr, s * dpr, 0, (v.ox - F.BY0 * s) * dpr, (v.oy + F.BX1 * s) * dpr);
  }
  function toWorld(sx, sy) {
    var v = G.view;
    if (!v.portrait) return { x: (sx - v.ox) / v.s + F.BX0, y: (sy - v.oy) / v.s + F.BY0 };
    return { x: F.BX1 - (sy - v.oy) / v.s, y: (sx - v.ox) / v.s + F.BY0 };
  }
  function toScreen(wx, wy) {
    var v = G.view;
    if (!v.portrait) return { x: v.ox + (wx - F.BX0) * v.s, y: v.oy + (wy - F.BY0) * v.s };
    return { x: v.ox + (wy - F.BY0) * v.s, y: v.oy + (F.BX1 - wx) * v.s };
  }
  function textRot() { return G.view && G.view.portrait ? Math.PI / 2 : 0; }

  /* ---------- montagem ---------- */
  function newStats() { return [0, 1].map(function () { return { gols: 0, chutes: 0, defesas: 0, toques: 0, faltas: 0 }; }); }

  function setupWorld(kick) {
    G.novaTatica = [false, false];   // a saída de bola já usa a formação atual
    var w = new FB.World();
    for (var t = 0; t < 2; t++) {
      var form = FB.Tatica.pontos(G.cfg.forms[t], t);
      var best = -1, bestScore = -1;
      for (var i = 0; i < form.length; i++) {
        var fx = form[i][0], fy = form[i][1];
        var x = t === 0 ? fx * W / 2 : W - fx * W / 2;
        var b = FB.makeBody(x, fy * H, F.BR, 1, t, i + 2, false);
        w.bodies.push(b);
        var sc = fx * 10 - Math.abs(fy - 0.5);
        if (sc > bestScore) { bestScore = sc; best = w.bodies.length - 1; }
      }
      if (t === kick) {
        var k = w.bodies[best];
        k.x = W / 2 - (t === 0 ? 1 : -1) * (F.BR + F.BALLR + 8); k.y = H / 2;
      }
    }
    w.ball = FB.makeBody(W / 2, H / 2, F.BALLR, 0.4, -1, 0, true);
    w.bodies.push(w.ball);
    w.keepers[0] = { x: F.KHX + 6, y: H / 2, hx: F.KHX, hy: F.KHY, team: 0 };
    w.keepers[1] = { x: W - F.KHX - 6, y: H / 2, hx: F.KHX, hy: F.KHY, team: 1 };
    w.onContact = onContact;
    G.world = w;
  }

  function start(cfg) {
    S.init();
    G.cfg = cfg;
    // cores parecidas: quem joga em casa fica com a principal e o visitante usa a reserva
    G.teams = FB.matchKits(FB.teamById(cfg.teams[0].cat, cfg.teams[0].idx), FB.teamById(cfg.teams[1].cat, cfg.teams[1].idx), cfg.home);
    G.human = [true, cfg.mode === '2p'];
    G.score = [0, 0];
    G.stats = newStats();
    G.session++;
    G.paused = false; G.particles = []; G.slowT = 0; G.timeScale = 1;
    G.clock = cfg.time ? cfg.time * 60 : null; G.timeUp = false; G.ballDead = true;
    G.shootout = null; G.reported = false; G.logged = false; G.extra = false;
    G.kDown = [0, 0]; G.restart = null; G.refT = 0;
    $('ref').classList.add('hidden');
    G.running = true;
    resize();   // redesenha o campo com a torcida destes times
    $('hud').classList.remove('hidden');
    $('over').classList.add('hidden');
    $('pause').classList.add('hidden');
    $('goalBanner').classList.add('hidden');
    fillScoreboard();
    FB.Bateria.tocar();
    kickoff(0, true);
  }

  function kickoff(team, first) {
    setupWorld(team);
    G.ballDead = true;
    G.turn = team; G.touches = 0; G.announced = false; G.move = null; G.prep = null; G.aiAim = null; G.penaltyKicker = null;
    endSetPiece(); G.restart = null;
    G.state = 'aim';
    S.whistle('start');
    toast((first ? 'Começou! ' : '') + 'Saída de bola: ' + G.teams[team].name, 2200);
    updateHUD();
    maybeAI();
  }

  /* ---------- regras ---------- */
  var KDOWN = 2;   // segundos que o goleiro fica caído
  // lateral e escanteio: não pode chutar direto para o gol
  function noDirect() { return G.restart === 'lateral' || G.restart === 'escanteio'; }
  G.noDirect = noDirect;

  function ballInAttack(t) {
    var bx = G.world.ball.x;
    return t === 0 ? bx > W / 2 : bx < W / 2;
  }
  G.ballInAttack = ballInAttack;

  function flick(body, vx, vy, opts) {
    opts = opts || {};
    var lob = G.human[G.turn] ? !!G.lob : !!opts.lob;
    G.move = { team: G.turn, shooter: body, first: null, touched: false, keeperTouched: false, announced: G.announced, lob: lob,
      penalty: !!G.penaltyKicker, restart: G.restart || null };
    G.restart = null;
    if (lob && !G.human[G.turn]) toast(G.teams[G.turn].name + ': bola alta!', 1200);
    G.penaltyKicker = null;
    G.lob = false;
    G.ballDead = false;   // bola em jogo: o cronômetro volta a correr
    endSetPiece();
    if (G.announced) G.stats[G.turn].chutes++;
    var red = Math.hypot(vx, vy) / F.MAXV >= F.RED - 1e-6;
    var v = FB.boostVel(vx, vy, !!opts.extreme);
    body.vx = v.vx; body.vy = v.vy;
    G.state = 'moving';
    S.flick(red ? 1 : Math.hypot(vx, vy) / F.MAXV);
    if (red) S.hit(1100);
    updateHUD();
  }

  function onContact(a, b, speed, obj) {
    if (typeof b === 'string') {
      if (b === 'wall') { if (a.isBall || speed > 150) S.wall(speed); }
      else if (b === 'post') { if (a.isBall) S.post(speed); else S.clack(speed); }
      else if (b === 'keeper') {
        S.keeper(speed);
        // bola bateu forte no goleiro: ele cai e levanta depois de 3 segundos
        if (a.isBall && speed > 140 && obj && !(G.kDown[obj.team] > 0)) G.kDown[obj.team] = KDOWN;
      }
      else if (b === 'land') S.wall(speed * 2);
    } else if (a.isBall || b.isBall) S.hit(speed);
    else S.clack(speed);

    var m = G.move;
    if (G.state !== 'moving' || !m) return;
    if (typeof b === 'string') {
      if (b === 'keeper' && a.isBall && obj.team !== m.team) m.keeperTouched = true;
      return;
    }
    var ball = a.isBall ? a : (b.isBall ? b : null);
    if (ball) {
      var o = ball === a ? b : a;
      if (o.team === m.team) m.touched = true;
      if (o === m.shooter && !m.first) {
        m.first = 'ball';
        if (m.lob) FB.applyLob(ball);
      }
    } else if (a === m.shooter || b === m.shooter) {
      var other = a === m.shooter ? b : a;
      // encostinho (batida fraca) não é falta: o adversário só é empurrado e o jogo segue
      if (other.team !== m.team && !m.first && speed >= F.FOUL_MIN) {
        m.first = 'opp';
        m.foulAt = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      }
    }
  }

  function resolveMove() {
    var m = G.move, t = m.team, o = 1 - t;
    if (G.shootout) { G.move = null; return shootoutResult(false); }
    G.move = null;
    if (m.first === 'opp') { G.move = m; return onFoul(); }
    if (!m.touched) return changeTurn(o, 'Não tocou na bola!');
    G.stats[t].toques++;
    G.touches++;
    // bola parada na pequena área: é da defesa, que pode levá-la para qualquer lugar da grande área
    var sa = smallAreaOf(G.world.ball);
    if (sa !== -1) {
      if (m.announced && m.keeperTouched) G.stats[o].defesas++;
      G.ballDead = true;
      changeTurn(sa, 'Bola na pequena área: é da defesa!');
      G.gkBall = sa;
      // tira a bola da frente do goleiro: vai para a beira da pequena área, com espaço para o cobrador
      var gb = G.world.ball, gl0 = sa === 0 ? 0 : W, sd0 = sa === 0 ? 1 : -1;
      var ys = [gb.y, gb.y - 50, gb.y + 50, H / 2, gb.y - 100, gb.y + 100];
      for (var yi = 0; yi < ys.length; yi++) {
        var vb = validBall(sa, gl0 + sd0 * F.GK_X, ys[yi]);
        if (vb) { gb.x = vb.x; gb.y = vb.y; break; }
      }
      updateHUD();
      return;
    }
    if (m.announced) {
      if (m.keeperTouched) { G.stats[o].defesas++; return changeTurn(o, 'Defesa do goleiro!'); }
      return changeTurn(o, 'Não foi gol!');
    }
    if (G.touches >= 3) return changeTurn(o, 'Acabaram os 3 toques!');
    G.state = 'aim';
    toast('Toque ' + (G.touches + 1) + '/3', 1100);
    updateHUD();
    maybeAI();
  }

  function changeTurn(team, msg) {
    G.turn = team; G.touches = 0; G.announced = false; G.state = 'aim'; G.move = null; G.prep = null; G.penaltyKicker = null;
    if (G.ballDead) startSetPiece('tiro'); else { endSetPiece(); G.restart = null; }
    if (msg && msg.indexOf('Falta') !== 0) S.whistle('short');
    toast((msg ? msg + ' ' : '') + 'Vez do ' + G.teams[team].name + '.', 2400);
    updateHUD();
    maybeAI();
  }

  function onGoal(side) {
    var conceding = side === 'L' ? 0 : 1, scorer = 1 - conceding, m = G.move;
    if (G.shootout) {
      // disputa de pênaltis: conta só na série, não no placar do jogo
      var ok = scorer === G.shootout.kicker;
      G.move = null;
      if (!ok) { G.world.stopAll(); return shootoutResult(false); }
      shootoutResult(true);
      G.state = 'goal'; G.goalT = 2.0; G.slowT = 0.8; G.ballDead = true;
      S.goal();
      var b2 = $('goalBanner');
      b2.innerHTML = 'GOL!<small>' + G.teams[scorer].name + '</small>';
      b2.style.setProperty('--c1', G.teams[scorer].colors[0]);
      b2.classList.remove('hidden');
      return;
    }
    if (m && scorer === m.team && G.cfg.ruleShot && !m.announced) {
      // gol sem anunciar: não vale, tiro de meta
      G.world.goal = null;
      G.world.stopAll();
      G.move = null;
      G.ballDead = true;
      placeGoalKick(conceding);
      S.whistle('foul');
      return changeTurn(conceding, 'Gol não vale: o chute não foi anunciado com "Prepare-se". Tiro de meta.');
    }
    if (m && scorer === m.team && (m.restart === 'lateral' || m.restart === 'escanteio')) {
      // não vale gol direto de lateral ou escanteio
      G.world.goal = null; G.world.stopAll(); G.move = null; G.ballDead = true;
      placeGoalKick(conceding);
      S.whistle('foul');
      return changeTurn(conceding, 'Gol não vale: não pode chutar direto para o gol na ' + (m.restart === 'lateral' ? 'lateral' : 'cobrança de escanteio') + '. Tiro de meta.');
    }
    if (m && m.touched) G.stats[m.team].toques++;
    // pênalti cobrado depois do fim do tempo: gol dá mais 10 segundos de jogo
    if (m && m.penalty && G.timeUp && scorer === m.team && G.clock !== null) {
      G.timeUp = false; G.clock = 10;
      setTimeout(function () { toast('+10 segundos!', 1800); }, 2900);
    }
    G.score[scorer]++;
    G.stats[scorer].gols++;
    $('toast').classList.remove('show');
    G.lastScorer = scorer; G.conceding = conceding;
    G.state = 'goal'; G.goalT = 2.8; G.slowT = 1.1; G.move = null; G.ballDead = true;
    S.goal();
    var own = m && scorer !== m.team;
    var bn = $('goalBanner');
    bn.innerHTML = (own ? 'GOL CONTRA!' : 'GOOOL!') + '<small>' + G.teams[scorer].name + '</small>' + (scorer === 0 ? FB.Tec.noGol(G.teams[0]) : '');
    bn.style.setProperty('--c1', G.teams[scorer].colors[0]);
    bn.classList.remove('hidden');
    confetti(side, scorer);
    updateHUD();
  }

  /* ---------- falta e pênalti ---------- */
  function inOwnArea(t, p) {
    var inY = p.y >= F.BA_Y1 && p.y <= F.BA_Y2;
    return inY && (t === 0 ? p.x <= F.BA_D : p.x >= W - F.BA_D);
  }

  // coloca um botão no ponto livre mais próximo de (x, y), andando pelo eixo y
  function putFree(body, x, y) {
    var offs = [0, 50, -50, 100, -100, 150, -150, 200, -200, 250, -250];
    for (var i = 0; i < offs.length; i++) {
      var py = Math.max(F.BR, Math.min(H - F.BR, y + offs[i]));
      var free = G.world.bodies.every(function (o) {
        return o === body || Math.hypot(o.x - x, o.y - py) > o.r + body.r + 3;
      });
      if (free) { body.x = x; body.y = py; return; }
    }
    body.x = x; body.y = y;
  }

  // leva o botão para fora do círculo de raio rad em volta de (cx, cy), num lugar livre, perto do ângulo preferido
  function putAway(body, cx, cy, rad, ang) {
    var offs = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.8, -1.8, 2.3, -2.3, 2.8, -2.8, Math.PI];
    for (var ring = 0; ring < 6; ring++) {
      var R = rad + ring * 28;
      for (var i = 0; i < offs.length; i++) {
        var a = ang + offs[i], x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        if (x < F.BR - F.M || x > W + F.M - F.BR || y < F.BR - F.M || y > H + F.M - F.BR) continue;
        if ((x < 0 || x > W) && y > F.GY1 - body.r && y < F.GY2 + body.r) continue;   // dentro do gol
        var free = G.world.bodies.every(function (o) { return o === body || Math.hypot(o.x - x, o.y - y) > o.r + body.r + 3; });
        if (!free) continue;
        var kOk = G.world.keepers.every(function (k) {
          var qx = Math.max(k.x - k.hx, Math.min(x, k.x + k.hx)), qy = Math.max(k.y - k.hy, Math.min(y, k.y + k.hy));
          return Math.hypot(x - qx, y - qy) > body.r + 2;
        });
        if (kOk) { body.x = x; body.y = y; return; }
      }
    }
    putFree(body, cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
  }

  function onFoul() {
    G.aiTurnId = (G.aiTurnId || 0) + 1; G.aiAim = null;
    if (G.shootout) { G.move = null; G.world.stopAll(); return shootoutResult(false); }
    var m = G.move, t = m.team, o = 1 - t, w = G.world, spot = m.foulAt || { x: w.ball.x, y: w.ball.y };
    G.move = null;
    G.ballDead = true;
    G.stats[t].faltas++;
    w.stopAll(); w.goal = null; w.out = null;
    S.whistle('foul');
    var pen = inOwnArea(t, spot);
    // juiz aparece apitando por 3 segundos; depois a cobrança é montada
    G.state = 'ref'; G.aiAim = null; G.aiBusy = false; G.drag = null;
    showRef(pen ? 'PÊNALTI!' : 'FALTA!', G.teams[t].name, spot);
    updateHUD();
    var token = G.session;
    setTimeout(function () { whenRunning(token, function () { S.whistle('short'); }); }, 900);
    setTimeout(function () {
      whenRunning(token, function () {
        if (G.state !== 'ref') return;
        hideRef();
        if (pen) return setupPenalty(o, t);
        setupFreeKick(t, o, spot);
      });
    }, (G.refTime != null ? G.refTime : REF_T) * 1000);
  }

  var REF_T = 3;   // segundos do juiz na tela
  function showRef(title, who, spot) {
    var el = $('ref');
    $('refTitle').textContent = title;
    $('refSub').textContent = 'Falta do ' + who;
    el.classList.remove('hidden', 'go');
    void el.offsetWidth;   // reinicia a animação
    el.classList.add('go');
  }
  function hideRef() { $('ref').classList.add('hidden'); $('ref').classList.remove('go'); }

  function setupFreeKick(t, o, spot) {
    var w = G.world;
    // falta comum: bola parada no local, adversário cobra
    var r = F.BALLR + 4;
    var bx = Math.max(r, Math.min(W - r, spot.x)), by = Math.max(r, Math.min(H - r, spot.y));
    FB.placeBall(w, bx, by);
    // quem fez a falta sai de perto da bola; perto do gol, fora do círculo da barreira (WALL_D)
    var near = Math.hypot(bx - (t === 0 ? 0 : W), by - H / 2) < WALL_NEAR;
    var keep = WALL_D + 2;   // distância legal em qualquer falta
    w.bodies.forEach(function (b) {
      if (b.isBall || b.team !== t) return;
      var dx = b.x - bx, dy = b.y - by, d = Math.hypot(dx, dy);
      if (d >= keep - 1) return;
      if (d < 0.01) { dx = t === 0 ? -1 : 1; dy = 0; d = 1; }
      putAway(b, bx, by, keep + 2, Math.atan2(dy, dx));
    });
    G.foulCircle = { x: bx, y: by };
    G.turn = o; G.touches = 0; G.announced = false; G.prep = null; G.penaltyKicker = null;
    toast('Falta! Bola parada para o ' + G.teams[o].name + ' cobrar.', 2600);
    // falta perto da área de quem fez: barreira
    var gx = t === 0 ? 0 : W;
    // barreira: só quando quem cobra já está no campo de ataque (pode chutar a gol); a IA arma quando é perto do gol dela
    if ((G.human[t] && ballInAttack(1 - t)) || near) return askWall(t);
    G.state = 'aim';
    startSetPiece('falta');
    updateHUD();
    maybeAI();
  }

  /* ---------- barreira ---------- */
  var WALL_NEAR = 330;   // falta a menos disso do gol = pode armar barreira
  var WALL_D = 90;       // distância mínima da barreira até a bola
  var WALL_MAX = 2;      // botões na barreira

  function askWall(def) {
    G.state = 'wall';
    G.wall = { def: def, active: false, moved: [] };
    if (!G.human[def]) {
      var token = G.session;
      setTimeout(function () { whenRunning(token, function () { if (G.state === 'wall') { aiWall(def); finishWall(); } }); }, 700);
    }
    updateHUD();
  }
  function finishWall() {
    if (G.state !== 'wall') return;
    G.wall = null; G.drag = null;
    G.state = 'aim';
    startSetPiece('falta');
    updateHUD();
    maybeAI();
  }
  function validWall(body, x, y) {
    var ball = G.world.ball, d = Math.hypot(x - ball.x, y - ball.y);
    if (d < WALL_D) { var k = WALL_D / (d || 1); x = ball.x + (x - ball.x) * k; y = ball.y + (y - ball.y) * k; }
    x = Math.max(-F.M + body.r, Math.min(W + F.M - body.r, x));
    y = Math.max(-F.M + body.r, Math.min(H + F.M - body.r, y));
    if (Math.hypot(x - ball.x, y - ball.y) < WALL_D - 0.5) return null;
    var ok = G.world.bodies.every(function (o) { return o === body || Math.hypot(o.x - x, o.y - y) >= o.r + body.r + 1; });
    if (!ok) return null;
    for (var t = 0; t < 2; t++) {
      var kp = G.world.keepers[t];
      var cx = Math.max(kp.x - kp.hx, Math.min(x, kp.x + kp.hx)), cy = Math.max(kp.y - kp.hy, Math.min(y, kp.y + kp.hy));
      if (Math.hypot(x - cx, y - cy) < body.r + 1) return null;
    }
    return { x: x, y: y };
  }
  // IA: dois botões lado a lado entre a bola e o centro do gol
  function aiWall(def) {
    if (G.cfg.diff === 'facil' && Math.random() < 0.4) { toast(G.teams[def].name + ' não armou barreira.', 1500); return; }
    var ball = G.world.ball, gx = def === 0 ? 0 : W;
    var dx = gx - ball.x, dy = H / 2 - ball.y, d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    var mine = G.world.bodies.filter(function (b) { return !b.isBall && b.team === def; })
      .sort(function (a, b) { return Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y); });
    var placed = 0;
    for (var dist = WALL_D + 4; dist < WALL_D + 60 && placed < WALL_MAX; dist += 12) {
      placed = 0;
      var cx = ball.x + dx * dist, cy = ball.y + dy * dist, used = [];
      [-1, 1].forEach(function (s) {
        var px = cx - dy * s * (F.BR + 1), py = cy + dx * s * (F.BR + 1);
        for (var i = 0; i < mine.length; i++) {
          var b = mine[i]; if (used.indexOf(b) >= 0) continue;
          var ox = b.x, oy = b.y; b.x = -999; b.y = -999;
          var v = validWall(b, px, py);
          if (v) { b.x = v.x; b.y = v.y; used.push(b); placed++; break; }
          b.x = ox; b.y = oy;
        }
      });
    }
    toast(G.teams[def].name + ' armou a barreira.', 1500);
  }

  function setupPenalty(kickTeam, foulTeam) {
    var w = G.world, gl = foulTeam === 0 ? 0 : W, side = foulTeam === 0 ? 1 : -1;
    // pênalti cobrado na meia-lua da grande área (ponta do arco: marca + raio 90)
    var px = gl + side * (F.PEN + 90), py = H / 2;
    FB.placeBall(w, px, py);
    // cobrador: botão do time que cobra mais perto da marca, atrás da bola
    var kicker = null, bd = 1e9;
    w.bodies.forEach(function (b) {
      if (b.isBall || b.team !== kickTeam) return;
      var d = Math.hypot(b.x - px, b.y - py);
      if (d < bd) { bd = d; kicker = b; }
    });
    kicker.x = px + side * (F.BR + F.BALLR + 14); kicker.y = py;
    // todos os outros saem da grande área
    var lineX = foulTeam === 0 ? F.BA_D + F.BR + 30 : W - F.BA_D - F.BR - 30;
    w.bodies.forEach(function (b) {
      if (b.isBall || b === kicker) return;
      var inside = foulTeam === 0 ? b.x < lineX : b.x > lineX;
      if (inside || Math.hypot(b.x - px, b.y - py) < 90) { b.x = -999; b.y = -999; }
    });
    var alt = 1;
    w.bodies.forEach(function (b) {
      if (b.x !== -999) return;
      alt = -alt;   // metade para cima, metade para baixo, longe da linha do cobrador
      putFree(b, lineX + side * (Math.random() * 40), py + alt * (110 + Math.random() * 150));
    });
    // goleiro volta para o gol
    var k = w.keepers[foulTeam]; k.x = foulTeam === 0 ? F.KHX + 6 : W - F.KHX - 6; k.y = H / 2; k.ang = 0;
    G.turn = kickTeam; G.touches = 0; G.announced = false; G.state = 'aim'; G.prep = null;
    G.penaltyKicker = kicker;
    endSetPiece();
    toast('PÊNALTI para o ' + G.teams[kickTeam].name + '!', 2600);
    updateHUD();
    // pênalti é chute a gol: já abre o Prepare-se para o goleiro
    var token = G.session;
    setTimeout(function () { whenRunning(token, function () { if (G.state === 'aim' && G.penaltyKicker) beginPrepare(); }); }, 1400);
  }

  /* ---------- posicionar o cobrador (lateral, falta, escanteio, tiro de meta) ---------- */
  var PLACE_R = 120;   // até onde o cobrador pode ser colocado, a partir da bola

  function startSetPiece(kind) {
    G.setPiece = kind;
    G.restart = kind;   // fica guardado até a cobrança (o "Posicionar" pode acabar antes)
    G.placeMode = !!G.human[G.turn];
    G.placed = [];
    G.gkBall = null;
    if (kind !== 'falta' && kind !== 'lateral') G.foulCircle = null;
    if (kind !== 'falta') for (var t = 0; t < 2; t++) if (G.novaTatica[t]) arrumar(t);
  }

  /* ---------- tática trocada na pausa ---------- */
  // põe o time na formação atual; o bloco fica mais adiantado quando a bola está no ataque
  function arrumar(t) {
    G.novaTatica[t] = false;
    var pts = FB.Tatica.pontos(G.cfg.forms[t], t), ball = G.world.ball;
    var adv = Math.max(0, Math.min(1, (t === 0 ? ball.x : W - ball.x) / W)), prof = W * (0.5 + 0.35 * adv);
    var meus = G.world.bodies.filter(function (b) { return !b.isBall && b.team === t; });
    meus.forEach(function (b) { b.x = b.y = -9999; b.vx = b.vy = 0; });   // sai do caminho enquanto os outros são colocados
    meus.forEach(function (b) {
      var p = pts[b.num - 2], x = t === 0 ? p[0] * prof : W - p[0] * prof, y = p[1] * H;
      // time que não vai cobrar respeita a distância da bola
      if (t !== G.turn && Math.hypot(x - ball.x, y - ball.y) < WALL_D + 1) putAway(b, ball.x, ball.y, WALL_D + 4, Math.atan2(y - ball.y, x - ball.x));
      else putFree(b, x, y);
    });
  }
  function mudarTatica(t, form) {
    G.cfg.forms[t] = form;
    if (t === 0 && G.cfg.onForm) G.cfg.onForm(form); else if (!G.cfg.onForm) FB.Menu.setForm(t, form);
    G.novaTatica[t] = true;
    // bola parada e vez de uma pessoa: entra na hora
    if (G.state !== 'aim' || !G.ballDead || !G.human[G.turn] || G.announced || G.penaltyKicker || G.shootout || G.setPiece === 'falta') return false;
    if (G.setPiece) { arrumar(t); if (t === G.turn && G.gkBall === null) { G.placed = []; G.placeMode = true; } }
    else setupWorld(G.turn);
    return true;
  }
  function abrirTatica() {
    var lados = [0, 1].filter(function (t) { return G.human[t]; }).map(function (t) { return { lado: t, time: G.teams[t], form: G.cfg.forms[t] }; });
    var ja = true, falta = lados.length;
    FB.Tatica.abrir(lados, function (t, form) {
      ja = mudarTatica(t, form) && ja;
      if (--falta) return;
      pause(false); G.drag = null; updateHUD();
      toast(ja ? 'Tática nova em campo!' : 'Tática nova entra na próxima bola parada.', 2600);
    });
  }
  // lateral, escanteio e tiro de meta: pode mover 2 jogadores; falta: só o cobrador
  function placeMax() { return G.setPiece === 'lateral' || G.setPiece === 'escanteio' || G.setPiece === 'tiro' ? 2 : 1; }
  function endSetPiece() { G.setPiece = null; G.placeMode = false; G.gkBall = null; G.foulCircle = null; }

  /* ---------- bola na pequena área (bola da defesa) ---------- */
  function smallAreaOf(b) {
    if (b.y < F.SA_Y1 || b.y > F.SA_Y2) return -1;
    if (b.x >= 0 && b.x < F.SA_D) return 0;
    if (b.x <= W && b.x > W - F.SA_D) return 1;
    return -1;
  }
  // posição válida para a bola: dentro da grande área do time, sem encostar em ninguém
  function validBall(team, x, y) {
    // não deixa a bola colada no goleiro: no mínimo GK_MIN da linha do gol (cabe o cobrador atrás)
    var GK_MIN = 100, r = F.BALLR, x0 = team === 0 ? GK_MIN : W - F.BA_D + r, x1 = team === 0 ? F.BA_D - r : W - GK_MIN;
    x = Math.max(x0, Math.min(x1, x)); y = Math.max(F.BA_Y1 + r, Math.min(F.BA_Y2 - r, y));
    var ball = G.world.ball;
    var ok = G.world.bodies.every(function (o) { return o === ball || Math.hypot(o.x - x, o.y - y) >= o.r + r + 1; });
    if (!ok) return null;
    for (var t = 0; t < 2; t++) {
      var k = G.world.keepers[t];
      var cx = Math.max(k.x - k.hx, Math.min(x, k.x + k.hx)), cy = Math.max(k.y - k.hy, Math.min(y, k.y + k.hy));
      if (Math.hypot(x - cx, y - cy) < r + 1) return null;
    }
    return { x: x, y: y };
  }
  function confirmBall() {
    if (G.gkBall !== G.turn) return;
    S.click();
    G.gkBall = null; G.drag = null;
    G.placeMode = true;
    toast('Bola posicionada! Agora arraste um botão seu para perto da bola.', 2200);
    updateHUD();
  }
  // IA: leva a bola para a beira da área, no lado mais livre de adversários
  function aiPlaceBall(team) {
    var gl = team === 0 ? 0 : W, side = team === 0 ? 1 : -1, best = null, bv = -1e9;
    for (var dx = 105; dx <= F.BA_D - 15; dx += 15) {
      for (var y = F.BA_Y1 + 30; y <= F.BA_Y2 - 30; y += 30) {
        var v = validBall(team, gl + side * dx, y); if (!v) continue;
        var dOpp = 1e9, dMine = 1e9;
        G.world.bodies.forEach(function (o) {
          if (o.isBall) return;
          var d = Math.hypot(o.x - v.x, o.y - v.y);
          if (o.team === team) dMine = Math.min(dMine, d); else dOpp = Math.min(dOpp, d);
        });
        var sc = Math.min(dOpp, 250) - Math.abs(dMine - 50) * 0.5 + dx * 0.4 + Math.random() * 20;
        if (sc > bv) { bv = sc; best = v; }
      }
    }
    if (best) { G.world.ball.x = best.x; G.world.ball.y = best.y; }
    G.gkBall = null;
  }

  // posição válida para o botão (perto da bola, dentro da moldura, sem sobrepor ninguém)
  function validPlace(body, x, y) {
    var ball = G.world.ball, dx = x - ball.x, dy = y - ball.y, d = Math.hypot(dx, dy);
    if (d > PLACE_R) { x = ball.x + dx / d * PLACE_R; y = ball.y + dy / d * PLACE_R; }
    x = Math.max(-F.M + body.r, Math.min(W + F.M - body.r, x));
    y = Math.max(-F.M + body.r, Math.min(H + F.M - body.r, y));
    if ((x < 0 || x > W) && y > F.GY1 - body.r && y < F.GY2 + body.r) return null;   // não entra no gol
    var ok = G.world.bodies.every(function (o) { return o === body || Math.hypot(o.x - x, o.y - y) >= o.r + body.r + 1; });
    if (!ok) return null;
    for (var t = 0; t < 2; t++) {
      var k = G.world.keepers[t];
      var cx = Math.max(k.x - k.hx, Math.min(x, k.x + k.hx)), cy = Math.max(k.y - k.hy, Math.min(y, k.y + k.hy));
      if (Math.hypot(x - cx, y - cy) < body.r + 1) return null;
    }
    return { x: x, y: y };
  }

  // IA: escolhe para onde quer jogar, como uma pessoa faria, e põe o cobrador atrás da bola nessa linha.
  //  - perto do gol (falta/escanteio): mira o gol ou a área, onde estiver um companheiro livre
  //  - lateral / tiro de meta / falta longe: toca para o companheiro mais adiantado e desmarcado
  //  - falta perto do gol adversário: quase sempre cobra direto (devolve true = já pede o "Prepare-se")
  var AI_DIRECT = { facil: 0.5, medio: 0.75, dificil: 1, super: 1 };
  var DIRECT_D = 430;   // distância máxima da falta até o gol para bater direto
  function aiPlaceKicker() {
    var t = G.turn, ball = G.world.ball, gx = t === 0 ? W : 0, fwd = t === 0 ? 1 : -1;
    var w = G.world, mine = w.bodies.filter(function (b) { return !b.isBall && b.team === t; })
      .sort(function (a, b) { return Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y); });
    var kicker = mine[0];
    // linha livre? (conta adversários perto do segmento bola→alvo)
    function blockers(tx, ty) {
      var vx = tx - ball.x, vy = ty - ball.y, L = Math.hypot(vx, vy) || 1, n = 0;
      w.bodies.forEach(function (o) {
        if (o.isBall || o.team === t) return;
        var u = ((o.x - ball.x) * vx + (o.y - ball.y) * vy) / (L * L);
        if (u <= 0.05 || u >= 1) return;
        if (Math.hypot(ball.x + vx * u - o.x, ball.y + vy * u - o.y) < o.r + F.BALLR + 4) n++;
      });
      return n;
    }
    var opts = [], dGoal = Math.hypot(gx - ball.x, H / 2 - ball.y);
    var pd = AI_DIRECT[G.cfg.diff], direct = G.setPiece === 'falta' && ballInAttack(t) && dGoal < DIRECT_D && Math.random() < (pd === undefined ? 0.75 : pd);
    if (dGoal < 460) {
      // direto ao gol: canto alto ou baixo; barreira na frente = vale menos (a IA pode usar bola alta)
      [F.GY1 + 22, H / 2, F.GY2 - 22].forEach(function (gy) { opts.push({ x: gx, y: gy, v: 520 - dGoal * 0.6 - blockers(gx, gy) * 120 }); });
    }
    if (!direct) mine.forEach(function (m) {
      if (m === kicker) return;
      var d = Math.hypot(m.x - ball.x, m.y - ball.y);
      if (d < 90 || d > 420) return;
      var adv = (m.x - ball.x) * fwd;                         // quanto mais à frente, melhor
      var free = w.bodies.every(function (o) { return o.isBall || o.team === t || Math.hypot(o.x - m.x, o.y - m.y) > 70; });
      var inBox = Math.abs(m.x - gx) < F.BA_D && m.y > F.BA_Y1 && m.y < F.BA_Y2;
      // mira um pouco à frente do companheiro (a bola chega no pé dele)
      opts.push({ x: m.x - fwd * (F.BR + 6), y: m.y, v: 200 + adv * 0.5 + (free ? 120 : 0) + (inBox ? 160 : 0) - blockers(m.x, m.y) * 150 - d * 0.2 });
    });
    if (!opts.length) opts.push({ x: gx, y: H / 2, v: 0 });
    // ruído conforme a dificuldade: no fácil escolhe pior de vez em quando
    var noise = { facil: 260, medio: 150, dificil: 70, super: 25 }[G.cfg.diff] || 120;
    opts.forEach(function (o) { o.v += (Math.random() - 0.5) * noise; });
    opts.sort(function (a, b) { return b.v - a.v; });
    var tg = opts[0];
    var dx = tg.x - ball.x, dy = tg.y - ball.y;
    var b = kicker, dist = F.BR + F.BALLR + 16;
    for (var a = 0; a < 7; a++) {
      var ang = Math.atan2(dy, dx) + [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2][a];
      var p = validPlace(b, ball.x - Math.cos(ang) * dist, ball.y - Math.sin(ang) * dist);
      if (p) { b.x = p.x; b.y = p.y; break; }
    }
    // lateral / escanteio / tiro de meta: a IA também põe um segundo jogador perto, como opção de passe
    if (placeMax() > 1 && mine[1]) {
      var rcv = mine[1], base = Math.atan2(dy, dx);
      var offs = [0.6, -0.6, 0.9, -0.9, 1.3, -1.3].sort(function () { return Math.random() - 0.5; });
      for (var q = 0; q < offs.length; q++) {
        var ra = base + offs[q], rp = validPlace(rcv, ball.x + Math.cos(ra) * 105, ball.y + Math.sin(ra) * 105);
        if (rp && Math.hypot(rp.x - ball.x, rp.y - ball.y) > 70) { rcv.x = rp.x; rcv.y = rp.y; break; }
      }
    }
    endSetPiece();
    return direct;
  }

  function togglePlace() {
    if (!G.setPiece || G.state !== 'aim' || !G.human[G.turn]) return;
    S.click(); G.placeMode = !G.placeMode;
    if (G.placeMode) G.placed = [];   // religou: pode reposicionar de novo
    updateHUD();
  }

  // bola fora: lateral, escanteio ou tiro de meta para quem NÃO tocou por último
  function onOut() {
    if (G.shootout) { G.move = null; G.world.stopAll(); G.world.out = null; return shootoutResult(false); }
    var m = G.move, res = FB.outResult(G.world, m ? m.team : G.turn);
    G.move = null;
    G.ballDead = true;
    FB.placeBall(G.world, res.x, res.y);
    S.whistle(res.kind === 'escanteio' ? 'foul' : 'short');
    var name = G.teams[res.team].name;
    var msg = res.kind === 'lateral' ? 'Lateral para o ' + name + '!'
      : res.kind === 'escanteio' ? 'Escanteio para o ' + name + '!'
      : 'Tiro de meta para o ' + name + '!';
    G.turn = res.team; G.touches = 0; G.announced = false; G.state = 'aim'; G.prep = null;
    startSetPiece(res.kind);
    if (res.kind === 'lateral') {
      // lateral: adversário perto da bola vai para fora da linha pontilhada; os do mesmo time ficam onde estão
      var bl = G.world.ball;
      G.world.bodies.forEach(function (b) {
        if (b.isBall || b.team === res.team) return;
        var d = Math.hypot(b.x - bl.x, b.y - bl.y);
        if (d < WALL_D + 1) putAway(b, bl.x, bl.y, WALL_D + 4, Math.atan2(b.y - bl.y || (bl.y < H / 2 ? 1 : -1), b.x - bl.x));
      });
      G.foulCircle = { x: bl.x, y: bl.y };
    }
    toast(msg, 2600);
    updateHUD();
    maybeAI();
  }

  function afterGoal() {
    $('goalBanner').classList.add('hidden');
    G.world.goal = null;
    if (G.shootout) return nextShootoutKick();
    if (G.score[G.lastScorer] >= G.cfg.goals) return gameOver();
    if (G.timeUp) return endOfTime();
    kickoff(G.conceding, false);
  }

  /* ---------- fim do tempo e disputa de pênaltis ---------- */
  // cfg.shootoutIf = {a0, a1}: placar acumulado antes deste jogo (ida). Empate no total = pênaltis.
  function needShootout() {
    var s = G.cfg.shootoutIf;
    return !!s && s.a0 + G.score[0] === s.a1 + G.score[1];
  }
  function endOfTime() {
    G.aiAim = null; G.aiBusy = false;
    if (needShootout() && G.cfg.extraTime && !G.extra) return startExtra();
    if (needShootout()) startShootout(); else gameOver();
  }
  // jogo único decisivo (cfg.extraTime, em segundos): empatou, tem prorrogação antes dos pênaltis
  function startExtra() {
    G.session++;   // descarta jogada da IA que ainda estava sendo pensada
    G.extra = true; G.timeUp = false; G.clock = G.cfg.extraTime;
    kickoff(1, false);
    toast('Empate! Prorrogação de ' + G.cfg.extraTime + ' segundos.', 3000);
  }
  function startShootout() {
    G.shootout = { goals: [0, 0], kicks: [0, 0], kicker: 0 };
    G.clock = null; G.state = 'wait';
    updateClock(); updateHUD();
    S.whistle('start');
    toast((G.extra ? 'Continua empatado' : 'Empate no placar somado') + ': disputa de pênaltis! 5 cobranças para cada lado.', 3000);
    var token = G.session;
    setTimeout(function () { whenRunning(token, nextShootoutKick); }, 2200);
  }
  function shootoutDecided() {
    var g = G.shootout.goals, k = G.shootout.kicks;
    if (k[0] < 5 || k[1] < 5) {
      if (g[0] > g[1] + (5 - k[1])) return true;
      if (g[1] > g[0] + (5 - k[0])) return true;
      return false;
    }
    return k[0] === k[1] && g[0] !== g[1];   // depois das 5, alternadas até alguém errar
  }
  function nextShootoutKick() {
    if (G.state === 'over') return;
    if (shootoutDecided()) return gameOver();
    var so = G.shootout, t = so.kicks[0] <= so.kicks[1] ? 0 : 1;
    so.kicker = t;
    setupWorld(t);
    G.move = null; G.ballDead = true; G.aiAim = null; G.aiBusy = false;
    setupPenalty(t, 1 - t);
    updateHUD();
  }
  function shootoutResult(goal) {
    var so = G.shootout, t = so.kicker;
    so.kicks[t]++;
    if (goal) so.goals[t]++;
    G.penaltyKicker = null; G.announced = false; G.prep = null;
    updateHUD();
    if (goal) return;
    G.state = 'wait';
    S.whistle('short');
    toast(G.teams[t].name + ' perdeu o pênalti! (' + so.goals[0] + ' × ' + so.goals[1] + ')', 1800);
    var token = G.session;
    setTimeout(function () { whenRunning(token, nextShootoutKick); }, 1900);
  }

  function placeGoalKick(team) {
    var b = G.world.ball, x = team === 0 ? F.GK_X : W - F.GK_X, y = H / 2;
    var tries = [[0, 0], [0, -60], [0, 60], [40, 0], [0, -120], [0, 120], [80, -40], [80, 40]];
    for (var i = 0; i < tries.length; i++) {
      var px = x + (team === 0 ? 1 : -1) * tries[i][0], py = y + tries[i][1];
      var free = G.world.bodies.every(function (o) { return o === b || Math.hypot(o.x - px, o.y - py) > o.r + b.r + 2; });
      if (free) { b.x = px; b.y = py; break; }
    }
    b.vx = b.vy = 0;
  }

  function gameOver() {
    G.state = 'over';
    S.whistle('end');
    var win = G.score[0] > G.score[1] ? 0 : G.score[1] > G.score[0] ? 1 : -1;
    var so = G.shootout, pens = so ? so.goals.slice() : null;
    if (win === -1 && so) win = so.goals[0] > so.goals[1] ? 0 : 1;
    var title;
    if (win === -1) title = 'Empate!';
    else if (G.cfg.mode === '1p') title = win === 0 ? 'Vitória!' : 'Derrota';
    else title = G.teams[win].name + ' venceu!';
    if (so) title += ' (nos pênaltis)';
    else if (G.extra) title += ' (na prorrogação)';
    else if (G.timeUp) title += ' (fim de tempo)';
    $('overTitle').textContent = title;
    $('overScore').innerHTML = '<span>' + G.teams[0].name + '</span><b>' + G.score[0] + ' × ' + G.score[1] + '</b><span>' + G.teams[1].name + '</span>' +
      (so ? '<div class="pens">Pênaltis: ' + so.goals[0] + ' × ' + so.goals[1] + '</div>' : '');
    if (G.cfg.label) $('overScore').insertAdjacentHTML('afterbegin', '<div class="pens">' + G.cfg.label + '</div>');
    // torneio: registra o resultado na hora (fica salvo)
    var tour = typeof G.cfg.onEnd === 'function';
    if (tour && !G.reported) { G.reported = true; G.cfg.onEnd({ score: G.score.slice(), pens: pens, extra: G.extra }); }
    // estatísticas do técnico: só jogos contra o computador
    if (G.cfg.mode === '1p' && !G.logged) {
      G.logged = true;
      FB.Tec.registrar({ time: G.cfg.teams[0].cat + ':' + G.cfg.teams[0].idx, adversario: G.teams[1].name, gp: G.score[0], gc: G.score[1], win: win, diff: G.cfg.diff, st: G.stats[0] });
    }
    FB.Tec.fim(win, G.teams[0]);
    FB.Bateria.parar();
    $('btnRematch').textContent = tour ? 'Continuar' : 'Revanche';
    $('btnMenu').classList.toggle('hidden', tour);
    var st = G.stats, tot = (st[0].toques + st[1].toques) || 1;
    var rows = [
      ['Gols', st[0].gols, st[1].gols],
      ['Chutes a gol', st[0].chutes, st[1].chutes],
      ['Defesas do goleiro', st[0].defesas, st[1].defesas],
      ['Toques na bola', st[0].toques, st[1].toques],
      ['Posse (toques)', Math.round(st[0].toques / tot * 100) + '%', Math.round(st[1].toques / tot * 100) + '%'],
      ['Faltas', st[0].faltas, st[1].faltas]
    ];
    $('overStats').innerHTML = '<tr><th>' + G.teams[0].short + '</th><th></th><th>' + G.teams[1].short + '</th></tr>' +
      rows.map(function (r) { return '<tr><td>' + r[1] + '</td><td class="lbl">' + r[0] + '</td><td>' + r[2] + '</td></tr>'; }).join('');
    $('over').classList.remove('hidden');
    if (win !== -1 && (G.cfg.mode === '2p' || win === 0)) confetti(win === 0 ? 'R' : 'L', win, true);
    updateHUD();
  }

  /* ---------- Prepare-se / goleiro ---------- */
  function beginPrepare(direct) {
    if (G.state !== 'aim' || G.announced || !ballInAttack(G.turn) || noDirect()) return;
    G.kDown[1 - G.turn] = 0;   // goleiro levanta para se posicionar
    var def = 1 - G.turn;
    G.state = 'prepare';
    G.prep = { t: 10, def: def, anim: null };
    S.whistle('short');
    if (!G.human[def]) {
      var k = G.world.keepers[def], spot = clampKeeper(def, FB.AI.keeperSpot(G, def));
      k.ang = 0;
      if (keeperOverlaps(k, spot.x, spot.y)) spot = { x: k.x, y: k.y };
      G.prep.anim = { fx: k.x, fy: k.y, tx: spot.x, ty: spot.y, t: 0, dur: 0.7, wait: 0.6 + Math.random() * 0.6 };
      toast(G.teams[G.turn].name + ' vai chutar! O goleiro adversário está se posicionando…', 2000);
    } else {
      toast((direct ? 'Falta direto para o gol! ' : 'Prepare-se! ') + G.teams[def].name + ': arraste ou gire o goleiro e toque em "Preparado".', 3000);
    }
    updateHUD();
  }

  function endPrepare() {
    if (G.state !== 'prepare') return;
    G.state = 'aim'; G.announced = true; G.prep = null;
    S.whistle('short');
    toast('Pode chutar a gol! ' + G.teams[G.turn].name + ', escolha o botão.', 2000);
    updateHUD();
    maybeAI();
  }

  function clampKeeper(def, p, ang) {
    var ca = Math.abs(Math.cos(ang || 0)), sa = Math.abs(Math.sin(ang || 0));
    var hx = F.KHX * ca + F.KHY * sa, hy = F.KHY * ca + F.KHX * sa;   // espaço que ele ocupa inclinado
    var x0 = def === 0 ? hx + 1 : W - F.SA_D + hx, x1 = def === 0 ? F.SA_D - hx : W - hx - 1;
    return { x: Math.max(x0, Math.min(x1, p.x)), y: Math.max(F.SA_Y1 + hy, Math.min(F.SA_Y2 - hy, p.y)) };
  }
  function keeperOverlaps(k, x, y, ang) {
    if (ang === undefined) ang = k.ang || 0;
    var c = Math.cos(ang), s = Math.sin(ang);
    return G.world.bodies.some(function (b) {
      var dx = b.x - x, dy = b.y - y, lx = dx * c + dy * s, ly = -dx * s + dy * c;
      var cx = Math.max(-k.hx, Math.min(lx, k.hx)), cy = Math.max(-k.hy, Math.min(ly, k.hy));
      return Math.hypot(lx - cx, ly - cy) < b.r + 1;
    });
  }
  // gira o goleiro: reto, meia diagonal, diagonal e o mesmo para o outro lado
  var TILTS = [0, 22.5, 45, -45, -22.5];
  function tiltKeeper() {
    if (G.state !== 'prepare' || !G.human[G.prep.def] || G.paused) return;
    var def = G.prep.def, k = G.world.keepers[def], i = TILTS.indexOf(Math.round((k.ang || 0) * 1800 / Math.PI) / 10);
    for (var n = 1; n < TILTS.length; n++) {
      var a = TILTS[(i + n) % TILTS.length] * Math.PI / 180, c = clampKeeper(def, k, a);
      if (keeperOverlaps(k, c.x, c.y, a)) continue;   // não cabe por causa de um botão: tenta a próxima
      k.ang = a; k.x = c.x; k.y = c.y; S.click();
      return;
    }
    toast('Sem espaço para girar o goleiro aqui.', 1500);
  }

  /* ---------- IA ---------- */
  function whenRunning(token, fn) {
    if (token !== G.session) return;
    if (G.paused) { setTimeout(function () { whenRunning(token, fn); }, 250); return; }
    fn();
  }

  function maybeAI() {
    if (G.state !== 'aim' || G.human[G.turn]) return;
    G.aiBusy = true; updateHUD();
    var token = G.session, turnId = G.aiTurnId = (G.aiTurnId || 0) + 1, team = G.turn;
    var stale = function () { return G.aiTurnId !== turnId || G.turn !== team || G.state !== 'aim'; };
    setTimeout(function () {
      whenRunning(token, function () {
        if (stale() || G.human[G.turn]) { G.aiBusy = false; return; }
        if (G.gkBall === G.turn) aiPlaceBall(G.turn);
        var direct = G.setPiece ? aiPlaceKicker() : false;
        if (!G.announced && (direct || FB.AI.shouldAnnounce(G))) { G.aiBusy = false; beginPrepare(direct); return; }
        FB.AI.plan(G, function (mv) {
          whenRunning(token, function () {
            if (stale()) { G.aiBusy = false; return; }
            G.aiAim = { body: G.world.bodies[mv.b], vx: mv.vx, vy: mv.vy, lob: mv.lob, extreme: mv.extreme, t: 0, dur: 0.55 };
          });
        });
      });
    }, FB.AI.thinkTime(G));
  }

  /* ---------- entrada (mouse / toque) ---------- */
  function pointerPos(e) {
    var r = canvas.getBoundingClientRect();
    return toWorld(e.clientX - r.left, e.clientY - r.top);
  }

  function onDown(e) {
    S.init();
    if (!G.running || G.paused) return;
    var p = pointerPos(e), tol = 30 / G.view.s;
    if (G.state === 'aim' && G.penaltyKicker && !G.announced) return;   // pênalti: espera o goleiro (Prepare-se)
    if (G.state === 'wall' && G.wall && G.wall.active && G.human[G.wall.def]) {
      var wb = null, wd = 1e9;
      G.world.bodies.forEach(function (b) {
        if (b.isBall || b.team !== G.wall.def) return;
        var d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < b.r + tol && d < wd) { wd = d; wb = b; }
      });
      if (!wb) return;
      if (G.wall.moved.length >= WALL_MAX && G.wall.moved.indexOf(wb) < 0) { toast('A barreira já tem ' + WALL_MAX + ' botões. Ajuste esses ou clique em "Barreira pronta".', 2000); return; }
      G.drag = { type: 'wall', body: wb, ox: wb.x - p.x, oy: wb.y - p.y, moved: false };
      canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (G.state === 'aim' && G.human[G.turn] && !G.aiBusy && G.gkBall === G.turn) {
      var bb = G.world.ball;
      if (Math.hypot(bb.x - p.x, bb.y - p.y) < bb.r + tol) {
        // duplo clique / toque duplo na bola: solta a bola e passa para o posicionamento do cobrador
        var now = performance.now();
        if (G.lastBallTap && now - G.lastBallTap < 380) {
          G.lastBallTap = 0;
          confirmBall();
          e.preventDefault();
          return;
        }
        G.lastBallTap = now;
        G.drag = { type: 'ball', ox: bb.x - p.x, oy: bb.y - p.y };
        canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
        return;
      }
    }
    if (G.state === 'aim' && G.human[G.turn] && !G.aiBusy) {
      var best = null, bd = 1e9;
      G.world.bodies.forEach(function (b) {
        if (b.isBall || b.team !== G.turn) return;
        if (G.penaltyKicker && b !== G.penaltyKicker) return;
        var d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < b.r + tol && d < bd) { bd = d; best = b; }
      });
      // um botão que já foi posicionado é puxado para cobrar (o outro ainda pode ser posicionado)
      if (best && G.setPiece && G.placeMode && !(G.placed && G.placed.indexOf(best) >= 0)) {
        // modo posicionar: arrasta o botão até perto da bola
        G.drag = { type: 'place', body: best, ox: best.x - p.x, oy: best.y - p.y, moved: false };
        canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
      } else if (best) {
        G.drag = { type: 'flick', body: best, px: p.x, py: p.y };
        canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    } else if (G.state === 'prepare' && G.human[G.prep.def]) {
      var k = G.world.keepers[G.prep.def];
      if (Math.abs(p.x - k.x) < (k.ang ? k.hy : k.hx) + tol && Math.abs(p.y - k.y) < k.hy + tol) {
        G.drag = { type: 'keeper', ox: k.x - p.x, oy: k.y - p.y };
        canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    }
  }

  function onMove(e) {
    if (!G.drag) return;
    var p = pointerPos(e);
    if (G.drag.type === 'flick') { G.drag.px = p.x; G.drag.py = p.y; }
    else if (G.drag.type === 'ball') {
      var bv2 = validBall(G.turn, p.x + G.drag.ox, p.y + G.drag.oy);
      if (bv2) { G.world.ball.x = bv2.x; G.world.ball.y = bv2.y; }
    }
    else if (G.drag.type === 'wall') {
      var wbd = G.drag.body, wv = validWall(wbd, p.x + G.drag.ox, p.y + G.drag.oy);
      if (wv) { wbd.x = wv.x; wbd.y = wv.y; G.drag.moved = true; }
    }
    else if (G.drag.type === 'place') {
      var pb = G.drag.body, v = validPlace(pb, p.x + G.drag.ox, p.y + G.drag.oy);
      if (v) { pb.x = v.x; pb.y = v.y; G.drag.moved = true; }
    }
    else if (G.state === 'prepare') {
      var def = G.prep.def, k = G.world.keepers[def];
      var c = clampKeeper(def, { x: p.x + G.drag.ox, y: p.y + G.drag.oy }, k.ang);
      if (!keeperOverlaps(k, c.x, c.y)) { k.x = c.x; k.y = c.y; }
      else if (!keeperOverlaps(k, k.x, c.y)) k.y = c.y;
      else if (!keeperOverlaps(k, c.x, k.y)) k.x = c.x;
    }
    e.preventDefault();
  }

  function onUp(e) {
    var d = G.drag;
    G.drag = null;
    if (d && d.type === 'wall') {
      if (d.moved && G.wall && G.wall.moved.indexOf(d.body) < 0) G.wall.moved.push(d.body);
      updateHUD();
      return;
    }
    if (d && d.type === 'place') {
      if (d.moved) {
        if (G.placed.indexOf(d.body) < 0) G.placed.push(d.body);
        var max = placeMax();
        if (G.placed.length >= max) {
          G.placeMode = false;
          toast((max > 1 ? 'Jogadores posicionados.' : 'Cobrador posicionado.') + ' Agora puxe um botão para cobrar.', 2000);
        } else {
          toast('Jogador ' + G.placed.length + '/' + max + ' posicionado. Pode mover mais ' + (max - G.placed.length) + ' (ou já cobrar).', 2200);
        }
        updateHUD();
      }
      return;
    }
    if (!d || d.type !== 'flick' || G.state !== 'aim') return;
    var b = d.body, dx = b.x - d.px, dy = b.y - d.py, len = Math.hypot(dx, dy);
    if (G.peteleco) { dx = -dx; dy = -dy; }   // peteleco: joga para onde o dedo foi
    var frac = Math.min(len, F.MAXPULL * F.EXT_PULL) / F.MAXPULL, power = Math.min(1, frac);
    if (power < 0.06) return;
    flick(b, dx / len * power * F.MAXV, dy / len * power * F.MAXV, { extreme: frac >= F.EXT_AT });
  }

  /* ---------- HUD ---------- */
  function fillScoreboard() {
    for (var t = 0; t < 2; t++) {
      var tm = G.teams[t], el = $('sb' + t);
      el.querySelector('.sb-name').textContent = tm.short;
      el.querySelector('.sb-full').textContent = tm.name;
      var chip = el.querySelector('.sb-chip');
      chip.width = chip.height = 64;
      var c = chip.getContext('2d');
      c.clearRect(0, 0, 64, 64);
      R.drawButton(c, 30, 30, 26, tm, 0, 0);
    }
    FB.Tec.placar(G.teams[0]);
    $('goalTarget').textContent = G.cfg.label || (G.cfg.goals < 99 ? 'Meta: ' + G.cfg.goals + ' gols' : '');
    updateClock();
  }

  function updateHUD() {
    if (!G.teams[0]) return;
    $('sc0').textContent = G.score[0];
    $('sc1').textContent = G.score[1];
    if (G.shootout) $('goalTarget').textContent = 'Pênaltis: ' + G.shootout.goals[0] + ' × ' + G.shootout.goals[1];
    var tm = G.teams[G.turn];
    var tl = $('turnLabel');
    tl.textContent = 'Vez: ' + tm.name + (G.human[G.turn] ? '' : ' (IA)');
    tl.style.setProperty('--tc', tm.colors[0]);
    $('sb0').classList.toggle('active', G.turn === 0);
    $('sb1').classList.toggle('active', G.turn === 1);
    var n = Math.min(3, G.touches + 1), dots = '';
    for (var i = 1; i <= 3; i++) dots += '<i class="' + (i <= G.touches ? 'used' : (i === n ? 'cur' : '')) + '"></i>';
    $('touchLabel').innerHTML = '<span>Toque ' + n + '/3</span><span class="dots">' + dots + '</span>';

    var humanTurn = G.human[G.turn];
    var prepBtn = $('btnPrep'), box = $('prepBox'), hint = $('hint'), lobBtn = $('btnLob');
    prepBtn.classList.add('hidden'); box.classList.add('hidden');
    var wbox = $('wallBox');
    wbox.classList.toggle('hidden', G.state !== 'wall' || !G.wall);
    // a pergunta (Sim/Não) aparece no meio da tela no celular; ao arrumar a barreira volta para baixo
    wbox.classList.toggle('ask', G.state === 'wall' && !!G.wall && G.human[G.wall.def] && !G.wall.active);
    if (G.state === 'wall' && G.wall) {
      var dn = G.teams[G.wall.def].name, hum = G.human[G.wall.def];
      $('btnWallYes').classList.toggle('hidden', !hum || G.wall.active);
      $('btnWallNo').classList.toggle('hidden', !hum || G.wall.active);
      $('btnWallDone').classList.toggle('hidden', !hum || !G.wall.active);
      $('wallText').textContent = !hum ? dn + ' está arrumando a barreira…'
        : !G.wall.active ? 'Falta! ' + dn + ', quer arrumar a barreira (na distância legal)?'
        : 'Arraste até ' + WALL_MAX + ' botões para a barreira, fora do círculo vermelho (' + G.wall.moved.length + '/' + WALL_MAX + ').';
    }
    lobBtn.classList.toggle('hidden', !(G.state === 'aim' && humanTurn && !G.aiBusy));
    lobBtn.classList.toggle('on', !!G.lob);
    lobBtn.textContent = G.lob ? '⤴ Bola alta: LIGADA' : '⤴ Bola alta';
    var petBtn = $('btnPet');
    petBtn.classList.toggle('hidden', !(G.state === 'aim' && humanTurn && !G.aiBusy));
    petBtn.classList.toggle('on', !!G.peteleco);
    petBtn.textContent = G.peteleco ? '👆 Peteleco: LIGADO' : '👆 Peteleco';
    var placeBtn = $('btnPlace');
    placeBtn.classList.toggle('hidden', !(G.state === 'aim' && humanTurn && G.setPiece && !G.aiBusy));
    placeBtn.classList.toggle('on', !!G.placeMode);
    var pm = placeMax();
    placeBtn.textContent = (pm > 1 ? '✋ Posicionar jogadores (' + (G.placed ? G.placed.length : 0) + '/' + pm + ')' : '✋ Posicionar cobrador') + (G.placeMode ? ': LIGADO' : '');
    if (document.body.classList.contains('phone')) placeBtn.textContent = '✋ Mover' + (pm > 1 ? ' ' + (G.placed ? G.placed.length : 0) + '/' + pm : '');   // celular: texto curto para caber
    hint.textContent = '';
    if (G.state === 'aim') {
      if (G.announced) {
        hint.innerHTML = '<b class="shoot">⚽ CHUTE A GOL!</b> ' + (!humanTurn ? 'IA vai chutar…'
          : G.placeMode ? 'Primeiro arraste o cobrador até a bola (ou desligue "Posicionar"), depois puxe e solte.' : 'Puxe um botão e solte.');
      } else if (humanTurn) {
        // Prepare-se disponível em qualquer jogada (inclusive lateral, escanteio e falta durante o posicionamento)
        prepBtn.classList.remove('hidden');
        var can = ballInAttack(G.turn);
        var nd = noDirect();
        if (nd) can = false;
        prepBtn.disabled = !can || G.aiBusy;
        prepBtn.title = nd ? 'Lateral e escanteio não podem ir direto para o gol' : can ? 'Avisar que vai chutar a gol' : 'Só pode chutar a gol com a bola no campo de ataque';
        if (G.gkBall === G.turn) hint.textContent = 'Bola da defesa: arraste a BOLA para qualquer lugar da grande área. Duplo clique na bola para soltar e posicionar o cobrador.';
        else if (nd) hint.textContent = (G.placeMode ? (G.placed && G.placed.length ? 'Arraste mais 1 jogador para a área amarela, ou puxe o botão posicionado para cobrar. ' : 'Arraste até 2 botões seus para a área amarela perto da bola. ') : 'Puxe um botão e solte. ') + 'Na ' + (G.restart === 'lateral' ? 'lateral' : 'cobrança de escanteio') + ' não pode chutar direto para o gol.';
        else if (G.placeMode && G.placed && G.placed.length > 0) hint.textContent = 'Arraste mais ' + (placeMax() - G.placed.length) + ' jogador para a área amarela, ou puxe o botão já posicionado para cobrar.';
        else if (G.placeMode) hint.textContent = (placeMax() > 1 ? 'Arraste até 2 botões seus para a área amarela perto da bola.' : 'Arraste um botão seu até perto da bola (área amarela) para cobrar.') + (can ? ' Vai chutar a gol? Prepare-se.' : '');
        else hint.textContent = can ? 'Puxe um botão para trás e solte. Vai finalizar? Clique em Prepare-se.' : 'Puxe um botão para trás e solte (arraste e solte).';
      } else {
        hint.textContent = G.teams[G.turn].name + ' (IA) está pensando…';
      }
    } else if (G.state === 'prepare') {
      box.classList.remove('hidden');
      var defHuman = G.human[G.prep.def];
      $('btnReady').classList.toggle('hidden', !defHuman);
      $('btnTilt').classList.toggle('hidden', !defHuman);
      $('prepText').textContent = defHuman ? 'Goleiro do ' + G.teams[G.prep.def].name + ': arraste para posicionar' : 'Goleiro do ' + G.teams[G.prep.def].name + ' se posicionando…';
      $('prepTimer').textContent = Math.ceil(G.prep.t);
      placeBehind(box, 1 - G.prep.def);
    } else if (G.state === 'moving') {
      hint.textContent = '';
    }
    // liberado: vai para trás do gol adversário; bloqueado (bola na defesa): fica no lugar de sempre
    placePrep(!prepBtn.classList.contains('hidden') && !prepBtn.disabled);
  }

  // Prepare-se liberado: um pouco atrás do gol adversário; bloqueado: no lugar de sempre
  function placePrep(mid) {
    var btn = $('btnPrep'), par = mid ? $('hud') : document.querySelector('.side-right');
    if (btn.parentNode !== par) par.appendChild(btn);
    btn.classList.toggle('mid', mid);
    btn.style.left = btn.style.top = '';
    if (mid) placeBehind(btn, G.turn);
  }
  // coloca o elemento atrás do gol que o time "att" ataca, sem tapar goleiro, botões, placar nem os outros comandos
  function placeBehind(el, att) {
    if (!G.view || !G.world) return;
    var v = G.view, s = v.s, hw = el.offsetWidth / 2, hh = el.offsetHeight / 2, gx = att === 0 ? W : 0, out = att === 0 ? 1 : -1;
    var g = toScreen(gx, H / 2), ux = v.portrait ? 0 : out, uy = v.portrait ? -out : 0;   // direção para fora do campo
    var half = v.portrait ? hh : hw, near = Math.max(4, F.GD * s * 0.5);
    var tx = g.x + ux * (near + half), ty = g.y + uy * (near + half);
    var obs = [];
    function rect(l, t, r, b, c) { obs.push({ l: l, t: t, r: r, b: b, c: c }); }
    ['.hud-top .icon-btn', '.sb-team', '.sb-score', '#goalTarget', '#clock', '#turnLabel', '#touchLabel', '#hint', '#btnLob', '#btnPet', '#btnPlace'].forEach(function (q) {
      Array.prototype.forEach.call(document.querySelectorAll(q), function (e) { var b = e.getBoundingClientRect(); if (b.width) rect(b.left, b.top, b.right, b.bottom, 900); });
    });
    function disc(x, y, r, c) { var p = toScreen(x, y); r *= s; rect(p.x - r, p.y - r, p.x + r, p.y + r, c); }
    G.world.bodies.forEach(function (b) { disc(b.x, b.y, b.r, b.isBall ? 900 : b.team === G.turn ? 600 : 200); });
    var k = G.world.keepers[1 - att]; disc(k.x, k.y, k.hy, 900);
    var a = toScreen(0, 0), z = toScreen(W, H);
    rect(Math.min(a.x, z.x), Math.min(a.y, z.y), Math.max(a.x, z.x), Math.max(a.y, z.y), 500);   // dentro das linhas do campo
    var best = null, bc = 1e9, sw = window.innerWidth, sh = window.innerHeight;
    for (var o = -90; o <= 90; o += 3) for (var d = -320; d <= 320; d += 8) {
      var x = tx + ux * o + (v.portrait ? d : 0), y = ty + uy * o + (v.portrait ? 0 : d);
      x = Math.max(hw + 3, Math.min(sw - hw - 3, x)); y = Math.max(hh + 3, Math.min(sh - hh - 3, y));
      var cost = Math.abs(o) + Math.abs(d) * 0.6;
      for (var i = 0; i < obs.length; i++) { var r = obs[i]; if (x + hw > r.l + 1 && x - hw < r.r - 1 && y + hh > r.t + 1 && y - hh < r.b - 1) cost += r.c; }
      if (cost < bc) { bc = cost; best = { x: x, y: y }; }
    }
    if (best) { el.style.left = best.x + 'px'; el.style.top = best.y + 'px'; }
  }

  var toastHideTimer = null;
  function toast(msg, ms) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2000);
  }

  /* ---------- efeitos ---------- */
  function confetti(side, team, big) {
    var gx = side === 'L' ? 0 : W, p = toScreen(gx, H / 2), cols = G.teams[team].colors.concat(['#ffffff', '#ffd400']);
    var n = big ? 260 : 170;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 150 + Math.random() * 520;
      G.particles.push({
        x: big ? Math.random() * window.innerWidth : p.x, y: big ? -20 : p.y,
        vx: big ? (Math.random() - 0.5) * 120 : Math.cos(a) * sp, vy: big ? 60 + Math.random() * 200 : Math.sin(a) * sp - 220,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, c: cols[i % cols.length],
        life: big ? 4 + Math.random() * 2 : 2 + Math.random() * 1.2, w: 5 + Math.random() * 6
      });
    }
  }

  /* ---------- laço ---------- */
  function frame(ts) {
    var dt = Math.min(0.033, (ts - last) / 1000 || 0);
    last = ts;
    if (G.running && !G.paused) tick(dt);
    if (G.particles.length) tickParticles(dt);
    render();
    requestAnimationFrame(frame);
  }

  function updateClock() {
    var el = $('clock');
    if (G.clock === null || G.clock === undefined) { el.textContent = ''; return; }
    var s = Math.ceil(G.clock), txt = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
    var stopped = G.ballDead && !G.timeUp && G.state !== 'over' && !G.cfg.direct;
    if (stopped) txt = '⏸ ' + txt;
    if (el.textContent !== txt) el.textContent = txt;
    el.classList.toggle('stopped', stopped);
    el.classList.toggle('low', !stopped && G.clock <= 10 && G.clock > 0);
  }

  function tick(dt) {
    if (G.slowT > 0) { G.slowT -= dt; G.timeScale = G.slowT > 0 ? 0.3 : 1; }
    // cronômetro: só corre com a bola em jogo
    // relógio corrido (cfg.direct): não para nunca, nem com bola parada ou gol
    var live = G.cfg.direct ? (G.state !== 'over' && G.state !== 'wait') : (!G.ballDead && (G.state === 'aim' || G.state === 'moving' || G.state === 'prepare'));
    if (G.clock !== null && !G.timeUp && !G.shootout && live) {
      var before = Math.ceil(G.clock);
      G.clock = Math.max(0, G.clock - dt);
      var now = Math.ceil(G.clock);
      if (now !== before && now <= 10 && now > 0) S.click();
      if (G.clock <= 0) { G.timeUp = true; toast('Fim de tempo!', 2000); }
    }
    // tempo acabou: termina assim que a jogada em andamento parar
    // pênalti marcado: deixa bater mesmo com o tempo esgotado
    if (G.timeUp && !G.shootout && !G.penaltyKicker && (G.state === 'aim' || G.state === 'prepare')) endOfTime();
    for (var kt = 0; kt < 2; kt++) if (G.kDown[kt] > 0) G.kDown[kt] = Math.max(0, G.kDown[kt] - dt);
    updateClock();
    if (G.state === 'moving' || G.state === 'goal') {
      G.world.update(dt * G.timeScale, 8);
      if (G.state === 'moving') {
        if (G.move && G.move.first === 'opp') onFoul();
        else if (G.world.goal) onGoal(G.world.goal);
        else if (G.world.out) onOut();
        else if (!G.world.moving()) resolveMove();
      }
    }
    if (G.state === 'goal') { G.goalT -= dt; if (G.goalT <= 0) afterGoal(); }
    if (G.state === 'prepare') {
      var pr = G.prep;
      if (pr.anim) {
        var a = pr.anim, k = G.world.keepers[pr.def];
        a.t += dt;
        var u = Math.min(1, a.t / a.dur), e = u * u * (3 - 2 * u);
        k.x = a.fx + (a.tx - a.fx) * e; k.y = a.fy + (a.ty - a.fy) * e;
        if (a.t >= a.dur + a.wait) { endPrepare(); return; }
      }
      pr.t -= dt;
      var el = $('prepTimer'), sec = Math.max(0, Math.ceil(pr.t));
      if (el.textContent !== String(sec)) { el.textContent = sec; if (sec <= 3 && sec > 0) S.click(); }
      if (pr.t <= 0) endPrepare();
    }
    if (G.aiAim) {
      var ai = G.aiAim;
      ai.t += dt;
      if (ai.t >= ai.dur) {
        G.aiAim = null; G.aiBusy = false;
        if (G.state === 'aim') flick(ai.body, ai.vx, ai.vy, { lob: ai.lob, extreme: ai.extreme });
      }
    }
  }

  function tickParticles(dt) {
    var ps = G.particles;
    for (var i = ps.length - 1; i >= 0; i--) {
      var p = ps[i];
      p.vy += 420 * dt; p.vx *= 0.99; p.vy *= 0.99;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt;
      if (p.life <= 0 || p.y > window.innerHeight + 40) ps.splice(i, 1);
    }
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!G.world) { return; }
    ctx.drawImage(fieldLayer, 0, 0);
    applyView(ctx);
    var w = G.world, rot = textRot(), now = performance.now() / 1000;

    // área permitida do goleiro durante o Prepare-se
    if (G.state === 'prepare' && G.human[G.prep.def]) {
      var d = G.prep.def, x0 = d === 0 ? 0 : W - F.SA_D;
      ctx.save();
      ctx.fillStyle = 'rgba(255,230,80,0.12)';
      ctx.fillRect(x0, F.SA_Y1, F.SA_D, F.SA_Y2 - F.SA_Y1);
      ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,230,80,0.9)';
      ctx.strokeRect(x0, F.SA_Y1, F.SA_D, F.SA_Y2 - F.SA_Y1);
      ctx.restore();
    }

    // bola da defesa: grande área destacada (onde a bola pode ser colocada)
    if (G.state === 'aim' && G.gkBall === G.turn && G.human[G.turn]) {
      ctx.save();
      // só a parte da grande área longe do goleiro (de 100 até a linha da área)
      var gw = F.BA_D - 100, gx0 = G.turn === 0 ? 100 : W - F.BA_D;
      ctx.fillStyle = 'rgba(120,200,255,0.12)';
      ctx.fillRect(gx0, F.BA_Y1, gw, F.BA_Y2 - F.BA_Y1);
      ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(140,210,255,0.9)';
      ctx.strokeRect(gx0, F.BA_Y1, gw, F.BA_Y2 - F.BA_Y1);
      ctx.beginPath(); ctx.arc(w.ball.x, w.ball.y, F.BALLR + 6, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // falta perto do gol: círculo onde o adversário não pode ficar
    if (G.foulCircle && (G.restart === 'falta' || G.restart === 'lateral') && (G.state === 'aim' || G.state === 'prepare') && !G.wall) {
      ctx.save();
      ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,90,90,0.7)';
      ctx.beginPath(); ctx.arc(G.foulCircle.x, G.foulCircle.y, WALL_D, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // barreira: círculo da distância mínima da bola
    if (G.state === 'wall' && G.wall && G.wall.active && G.human[G.wall.def]) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,60,60,0.10)';
      ctx.beginPath(); ctx.arc(w.ball.x, w.ball.y, WALL_D, 0, Math.PI * 2); ctx.fill();
      ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,80,80,0.9)'; ctx.stroke();
      ctx.restore();
    }

    // área onde o cobrador pode ser colocado
    if (G.state === 'aim' && G.placeMode && G.setPiece && G.human[G.turn]) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,230,80,0.10)';
      ctx.beginPath(); ctx.arc(w.ball.x, w.ball.y, PLACE_R, 0, Math.PI * 2); ctx.fill();
      ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,230,80,0.85)'; ctx.stroke();
      ctx.restore();
    }

    for (var t = 0; t < 2; t++) {
      var glowK = G.state === 'prepare' && G.prep.def === t && G.human[t] ? 'rgba(255,230,80,' + (0.55 + 0.4 * Math.sin(now * 6)) + ')' : null;
      // queda: cai rápido (0,25 s), fica no chão e levanta no último meio segundo
      var kd = G.kDown[t] || 0, fall = kd > 0 ? Math.min(1, (KDOWN - kd) / 0.25, kd / 0.5) : 0;
      R.drawKeeper(ctx, w.keepers[t], G.teams[t], { glow: glowK, fall: fall, side: t === 0 ? 1 : -1, t: now });
    }
    var showGlow = G.state === 'aim' && G.human[G.turn] && !G.aiBusy && !G.drag;
    var glow = 'rgba(255,255,255,' + (0.25 + 0.25 * Math.sin(now * 5)) + ')';
    for (var i = 0; i < w.bodies.length; i++) {
      var b = w.bodies[i];
      if (b.isBall) continue;
      var g = null;
      if (showGlow && b.team === G.turn) g = glow;
      if (G.state === 'wall' && G.wall && G.wall.active && b.team === G.wall.def && G.human[b.team])
        g = G.wall.moved.indexOf(b) >= 0 ? 'rgba(255,80,80,0.95)' : glow;
      if (G.drag && G.drag.body === b) g = 'rgba(255,255,255,0.9)';
      if (G.aiAim && G.aiAim.body === b) g = 'rgba(255,255,255,0.8)';
      R.drawButton(ctx, b.x, b.y, b.r, G.teams[b.team], b.num, rot, { glow: g });
    }
    R.drawTrail(ctx, w.ball);
    R.drawBall(ctx, w.ball);
    $('btnPrep').classList.toggle('off', !!G.drag);   // some enquanto o jogador está puxando um botão

    if (G.drag && G.drag.type === 'flick') {
      var db = G.drag.body, len = Math.hypot(db.x - G.drag.px, db.y - G.drag.py);
      // peteleco: o dedo vai para frente; a mira é a mesma do estilingue, espelhada
      var apx = G.peteleco ? 2 * db.x - G.drag.px : G.drag.px, apy = G.peteleco ? 2 * db.y - G.drag.py : G.drag.py;
      R.drawAim(ctx, db, apx, apy, Math.min(len, F.MAXPULL * F.EXT_PULL) / F.MAXPULL, G.view.s);
    } else if (G.aiAim) {
      var a = G.aiAim, sp = Math.hypot(a.vx, a.vy), pw = sp / F.MAXV, grow = Math.min(1, a.t / (a.dur * 0.8));
      var pl = Math.max(F.MAXPULL * pw * grow, 2);
      R.drawAim(ctx, a.body, a.body.x - a.vx / sp * pl, a.body.y - a.vy / sp * pl, pw * grow, G.view.s);
    }

    if (G.particles.length) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      G.particles.forEach(function (p) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, p.life);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.w * 0.3, p.w, p.w * 0.6);
        ctx.restore();
      });
    }
  }

  /* ---------- pausa ---------- */
  function pause(on) {
    if (!G.running || G.state === 'over') return;
    G.paused = on;
    $('pause').classList.toggle('hidden', !on);
    $('btnSound').textContent = S.isOn() ? '🔊 Som: ligado' : '🔇 Som: desligado';
    $('btnBateria').textContent = FB.Bateria.rotulo();
    $('btnTatica').disabled = !!G.shootout;
  }

  function quit() {
    FB.Bateria.parar();
    G.running = false; G.session++; G.world = null; G.paused = false; G.particles = [];
    $('hud').classList.add('hidden');
    $('pause').classList.add('hidden');
    $('over').classList.add('hidden');
  }

  // peteleco: em vez de puxar para trás, encosta no botão e arrasta para frente (bom quando está colado na madeira)
  function togglePeteleco() {
    if (!G.running || G.paused) return;
    S.init(); S.click();
    G.peteleco = !G.peteleco;
    try { localStorage.setItem('fb-peteleco', G.peteleco ? '1' : '0'); } catch (e) { }
    toast(G.peteleco ? 'Peteleco ligado: encoste no botão e arraste para FRENTE, para onde quer jogar.' : 'Peteleco desligado: puxe o botão para trás (estilingue).', 2400);
    updateHUD();
  }

  function toggleLob() {
    if (!G.running || G.paused || G.state !== 'aim' || !G.human[G.turn] || G.aiBusy) return;
    S.init(); S.click();
    G.lob = !G.lob;
    updateHUD();
  }

  /* ---------- posição do campo ---------- */
  var ORIENT = { auto: ['AUTO', 'Campo: automático'], h: ['▭ H', 'Campo: horizontal'], v: ['▯ V', 'Campo: vertical'] };
  try { G.orient = localStorage.getItem('fb-orient') || 'auto'; } catch (e) { G.orient = 'auto'; }
  if (!ORIENT[G.orient]) G.orient = 'auto';
  function syncOrient() {
    $('btnOrient').textContent = ORIENT[G.orient][0];
    $('btnOrient2').textContent = ORIENT[G.orient][1];
  }
  function cycleOrient() {
    G.orient = G.orient === 'auto' ? 'h' : G.orient === 'h' ? 'v' : 'auto';
    try { localStorage.setItem('fb-orient', G.orient); } catch (e) { }
    G.drag = null;
    syncOrient();
    resize();
    toast(ORIENT[G.orient][1], 1200);
  }

  /* ---------- tela cheia ---------- */
  function toggleFullscreen() {
    var d = document, el = d.documentElement;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) {
        (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      } else {
        var p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
        if (p && p.catch) p.catch(function () { toast('Este navegador não deixou abrir em tela cheia.', 2500); });
      }
    } catch (e) { toast('Este navegador não deixou abrir em tela cheia.', 2500); }
  }
  function syncFullscreen() {
    var on = !!(document.fullscreenElement || document.webkitFullscreenElement);
    $('btnFull').textContent = on ? '✕' : '⛶';
    $('btnFull').title = on ? 'Sair da tela cheia (F)' : 'Tela cheia (F)';
    $('btnFullMenu').textContent = on ? '✕ Sair da tela cheia' : '⛶ Tela cheia';
    setTimeout(resize, 60);
  }

  function init() {
    canvas = $('game'); ctx = canvas.getContext('2d');
    fieldLayer = document.createElement('canvas'); fieldCtx = fieldLayer.getContext('2d');
    resize();
    window.addEventListener('resize', function () { resize(); updateHUD(); });
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', function () { G.drag = null; });
    $('btnPrep').addEventListener('click', function () { S.init(); if (G.human[G.turn]) beginPrepare(); });
    $('btnReady').addEventListener('click', function () { if (G.state === 'prepare' && G.human[G.prep.def]) endPrepare(); });
    $('btnTilt').addEventListener('click', tiltKeeper);
    document.addEventListener('keydown', function (e) { if (e.key === 'g' || e.key === 'G') tiltKeeper(); });
    $('btnPause').addEventListener('click', function () { pause(true); });
    $('btnResume').addEventListener('click', function () { pause(false); });
    $('btnTatica').addEventListener('click', function () { S.click(); abrirTatica(); });
    $('btnBateria').addEventListener('click', function () { S.init(); FB.Bateria.trocar(); pause(true); });
    $('btnSound').addEventListener('click', function () { S.toggle(); pause(true); });
    $('btnQuit').addEventListener('click', function () {
      // no torneio volta para a tela do torneio (a partida abandonada não conta)
      if (typeof G.cfg.onContinue === 'function') { var f = G.cfg.onContinue; quit(); f(); }
      else { quit(); FB.Menu.show(); }
    });
    $('btnRematch').addEventListener('click', function () {
      if (typeof G.cfg.onContinue === 'function') { var f = G.cfg.onContinue; quit(); f(); }
      else start(G.cfg);
    });
    $('btnMenu').addEventListener('click', function () { quit(); FB.Menu.show(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && G.running && !document.fullscreenElement) pause(!G.paused);
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    });
    $('btnLob').addEventListener('click', toggleLob);
    $('btnPlace').addEventListener('click', togglePlace);
    $('btnWallYes').addEventListener('click', function () { if (G.state === 'wall' && G.wall) { S.click(); G.wall.active = true; updateHUD(); } });
    $('btnWallNo').addEventListener('click', function () { S.click(); finishWall(); });
    $('btnWallDone').addEventListener('click', function () { S.click(); finishWall(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'a' || e.key === 'A') toggleLob(); if ((e.key === 'p' || e.key === 'P') && G.running) togglePeteleco(); });
    $('btnPet').addEventListener('click', togglePeteleco);
    try { G.peteleco = localStorage.getItem('fb-peteleco') === '1'; } catch (e) { }
    $('btnOrient').addEventListener('click', cycleOrient);
    $('btnOrient2').addEventListener('click', cycleOrient);
    $('btnTema').addEventListener('click', function () { S.click(); FB.Tema.trocar(); });
    document.addEventListener('keydown', function (e) { if ((e.key === 'v' || e.key === 'V') && G.running) cycleOrient(); });
    syncOrient();
    $('btnFull').addEventListener('click', toggleFullscreen);
    $('btnFullMenu').addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    var el = document.documentElement;
    if (!(el.requestFullscreen || el.webkitRequestFullscreen)) {
      // aparelho sem suporte (ex.: iPhone): esconde os botões
      Array.prototype.forEach.call(document.querySelectorAll('.fs-btn'), function (b) { b.classList.add('hidden'); });
    }
    requestAnimationFrame(frame);
  }

  // troca de tema: redesenha campo, placar e comandos
  G.redraw = function () { resize(); if (G.running && G.teams[0]) { fillScoreboard(); updateHUD(); } };
  G.init = init; G.start = start; G.maybeAI = maybeAI; G.updateHUD = updateHUD;
  return G;
})();
