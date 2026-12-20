/* IA: testa jogadas possíveis simulando a física e escolhe a melhor (com erro conforme a dificuldade) */
window.FB = window.FB || {};
FB.AI = (function () {
  var F = FB.F, W = F.W, H = F.H;

  var P = {
    facil:   { nA: 0.13,  nP: 0.22, frac: 0.35, top: 6, kErr: 55, ann: 240, skipAnn: 0.35, think: 750, noLob: true },
    medio:   { nA: 0.055, nP: 0.10, frac: 0.6,  top: 3, kErr: 26, ann: 320, skipAnn: 0.1,  think: 650 },
    dificil: { nA: 0.024, nP: 0.05, frac: 0.85, top: 1, kErr: 11, ann: 380, skipAnn: 0,    think: 550, smart: true },
    super:   { nA: 0.009, nP: 0.02, frac: 1,    top: 1, kErr: 3,  ann: 430, skipAnn: 0,    think: 500, smart: true, expert: true }
  };

  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) * 1.15; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dirOf(t) { return t === 0 ? 1 : -1; }
  function goalX(t) { return t === 0 ? W : 0; }       // gol que o time t ataca
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  function candidates(g, p) {
    var w = g.world, t = g.turn, ball = w.ball, dir = dirOf(t), gx = goalX(t);
    var mine = w.bodies.filter(function (b) { return !b.isBall && b.team === t; })
      .sort(function (a, b) { return dist(a, ball) - dist(b, ball); })
      .slice(0, p.smart ? 6 : 4);
    if (g.penaltyKicker) mine = [g.penaltyKicker];
    var targets = [], i, j;
    if (g.announced) {
      [F.GY1 + 12, F.GY1 + 30, H / 2, F.GY2 - 30, F.GY2 - 12].forEach(function (y) { targets.push({ x: gx + dir * 25, y: y }); });
    } else {
      var dxs = [110, 220, 340], dys = [-150, 0, 150];
      for (i = 0; i < dxs.length; i++) for (j = 0; j < dys.length; j++)
        targets.push({ x: clamp(ball.x + dir * dxs[i], 30, W - 30), y: clamp(ball.y + dys[j], 30, H - 30) });
      w.bodies.filter(function (b) { return !b.isBall && b.team === t && (b.x - ball.x) * dir > -40 && dist(b, ball) < 450; })
        .sort(function (a, b) { return dist(a, ball) - dist(b, ball); })
        .slice(0, 4)
        .forEach(function (m) { targets.push({ x: m.x + dir * 40, y: m.y, mate: m }); });
    }
    var powers = g.announced ? [0.8, 0.92, 1] : [0.4, 0.65, 0.9];
    var out = [];
    mine.forEach(function (b) {
      targets.forEach(function (T) {
        if (T.mate === b) return;
        var dx = T.x - ball.x, dy = T.y - ball.y, dl = Math.hypot(dx, dy);
        if (dl < 1) return;
        dx /= dl; dy /= dl;
        var cx = ball.x - dx * (b.r + ball.r), cy = ball.y - dy * (b.r + ball.r);
        var ux = cx - b.x, uy = cy - b.y, ul = Math.hypot(ux, uy);
        if (ul < 1) return;
        ux /= ul; uy /= ul;
        if (ux * dx + uy * dy < 0.35) return;
        powers.forEach(function (pw) {
          var c = { b: w.bodies.indexOf(b), vx: ux * pw * F.MAXV, vy: uy * pw * F.MAXV };
          out.push(c);
          // bola alta (passa por cima dos botões) nos toques mais fortes
          if (pw >= 0.65 && !p.noLob) out.push(Object.assign({}, c, { lob: true }));
          // chute a gol no vermelho extremo
          if (g.announced && pw === 1) out.push(Object.assign({}, c, { extreme: true }));
        });
      });
    });
    // como uma pessoa: o botão mais perto da bola sempre é considerado, mesmo sem ângulo perfeito
    // (empurra a bola de frente ou raspando de um lado)
    mine.slice(0, g.penaltyKicker ? 1 : 2).forEach(function (b) {
      var bx = ball.x - b.x, by = ball.y - b.y, bl = Math.hypot(bx, by) || 1, base = Math.atan2(by, bx);
      [-0.18, 0, 0.18].forEach(function (off) {
        [0.45, 0.7, 0.9].forEach(function (pw) {
          var a = base + off * Math.min(1, 120 / bl);
          out.push({ b: w.bodies.indexOf(b), vx: Math.cos(a) * pw * F.MAXV, vy: Math.sin(a) * pw * F.MAXV, near: true });
        });
      });
    });
    var near = out.filter(function (c) { return c.near; }), rest = shuffle(out.filter(function (c) { return !c.near; }));
    // os lances do mais próximo nunca são descartados; dos outros, só uma parte (conforme a dificuldade)
    return near.concat(rest.slice(0, Math.max(8, Math.round(rest.length * p.frac))));
  }

  function simulate(g, c) {
    var w = g.world.clone(), t = g.turn, shooter = w.bodies[c.b];
    var rec = { first: null, touched: false, keeper: false, minGoal: 1e9 };
    w.onContact = function (a, b, s, obj) {
      if (typeof b === 'string') { if (b === 'keeper' && a.isBall && obj.team !== t) rec.keeper = true; return; }
      var ball = a.isBall ? a : (b.isBall ? b : null);
      if (ball) {
        var o = ball === a ? b : a;
        if (o.team === t) rec.touched = true;
        if (o === shooter && !rec.first) { rec.first = 'ball'; if (c.lob) FB.applyLob(ball); }
      } else if (a === shooter || b === shooter) {
        var other = a === shooter ? b : a;
        if (other.team !== t && !rec.first && s >= F.FOUL_MIN) rec.first = 'opp';
      }
    };
    var bv = FB.boostVel(c.vx, c.vy, !!c.extreme);
    shooter.vx = bv.vx; shooter.vy = bv.vy;
    var dt = 1 / 200, time = 0, n = 0, gx = goalX(t);
    while (time < 3.5) {
      w.step(dt); time += dt; n++;
      var bl = w.ball, gd = Math.abs(bl.x - gx) + Math.max(0, Math.abs(bl.y - H / 2) - 60);
      if (gd < rec.minGoal) rec.minGoal = gd;
      if (w.goal || w.out) break;
      if (n % 10 === 0 && !w.moving()) break;
    }
    return { w: w, rec: rec, lob: !!c.lob, reach: dist(g.world.bodies[c.b], g.world.ball) };
  }

  function minDistTeam(w, p, team) {
    var m = 1e9;
    for (var i = 0; i < w.bodies.length; i++) {
      var b = w.bodies[i];
      if (!b.isBall && b.team === team) m = Math.min(m, dist(b, p));
    }
    return m;
  }

  // existe botão meu atrás da bola, em boa linha com o gol adversário?
  function behindScore(w, t) {
    var ball = w.ball, gx = goalX(t), best = 0;
    var gdx = gx - ball.x, gdy = H / 2 - ball.y, gl = Math.hypot(gdx, gdy) || 1;
    w.bodies.forEach(function (b) {
      if (b.isBall || b.team !== t) return;
      var dx = ball.x - b.x, dy = ball.y - b.y, d = Math.hypot(dx, dy) || 1;
      var cos = (dx * gdx + dy * gdy) / (d * gl);
      if (cos > 0.5 && d < 260) best = Math.max(best, 160 - d * 0.5 + cos * 40);
    });
    return best;
  }

  function score(g, p, sim) {
    var w = sim.w, r = sim.rec, t = g.turn, o = 1 - t, ball = w.ball;
    var ownGoal = t === 0 ? 'L' : 'R', oppGoal = t === 0 ? 'R' : 'L';
    if (w.goal === ownGoal) return -1e5;
    if (w.goal === oppGoal) return ((g.announced || !g.cfg.ruleShot) && !(g.noDirect && g.noDirect())) ? 1e5 : -2500;
    if (r.first === 'opp') return -3000 - Math.random();
    if (!r.touched) return -4000 - Math.random();
    if (w.out) {
      var res = FB.outResult(w, t);
      if (res.team !== t) return (res.kind === 'escanteio' ? -2600 : -1800) - Math.random();
      return (res.kind === 'escanteio' ? 350 : 60) + Math.random();   // saiu no adversário: a posse fica comigo
    }
    var prog = t === 0 ? ball.x / W : (W - ball.x) / W;
    var dOpp = minDistTeam(w, ball, o), dMine = minDistTeam(w, ball, t);
    var s = prog * 400;
    var continues = !g.announced && g.touches + 1 < 3;
    if (g.announced) {
      s += -r.minGoal * 4 + dOpp * 0.4;
      if (p.expert) s += behindScore(w, t) * 0.3;   // rebote a favor
    } else if (continues) {
      s += clamp(dOpp - dMine, -200, 200) * 1.5;
      if (p.smart) s += behindScore(w, t) * 1.2;
      if (p.expert) {
        // terminar perto do gol com chance de chute no próximo toque
        var dg = t === 0 ? W - ball.x : ball.x;
        if (dg < P.super.ann) s += 120;
      }
    } else {
      s += dOpp * 1.2 + prog * 200;
    }
    if (prog < 0.25) s -= 300;
    if (sim.lob) s -= 90;   // bola alta só quando compensa
    // botão longe da bola = jogada arriscada (o erro de mira cresce com a distância): prefere o mais próximo
    s -= Math.max(0, sim.reach - 60) * (g.announced ? 0.5 : 1.1);
    return s + Math.random() * 2;
  }

  function plan(g, cb) {
    var p = P[g.cfg.diff] || P.medio;
    var cands = candidates(g, p), res = [], i = 0, token = g.session;
    function chunk() {
      if (token !== g.session) return;
      var end = Math.min(cands.length, i + 8);
      for (; i < end; i++) res.push({ c: cands[i], s: score(g, p, simulate(g, cands[i])) });
      if (i < cands.length) setTimeout(chunk, 0);
      else finish();
    }
    function finish() {
      res.sort(function (a, b) { return b.s - a.s; });
      var pick = res[Math.floor(Math.random() * Math.min(p.top, res.length))].c;
      var ang = Math.atan2(pick.vy, pick.vx) + gauss() * p.nA;
      var sp = Math.min(F.MAXV, Math.hypot(pick.vx, pick.vy) * (1 + gauss() * p.nP));
      cb({ b: pick.b, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, lob: !!pick.lob, extreme: !!pick.extreme });
    }
    setTimeout(chunk, 0);
  }

  function shouldAnnounce(g) {
    var p = P[g.cfg.diff] || P.medio, t = g.turn, w = g.world, ball = w.ball;
    if (!g.ballInAttack(t)) return false;
    if (g.noDirect && g.noDirect()) return false;   // lateral/escanteio: não pode direto ao gol
    var dgoal = t === 0 ? W - ball.x : ball.x;
    var gx = goalX(t), gdx = gx - ball.x, gdy = H / 2 - ball.y, gl = Math.hypot(gdx, gdy) || 1;
    var shooter = w.bodies.some(function (b) {
      if (b.isBall || b.team !== t) return false;
      var dx = ball.x - b.x, dy = ball.y - b.y, d = Math.hypot(dx, dy) || 1;
      return d < 280 && (dx * gdx + dy * gdy) / (d * gl) > 0.45;
    });
    if (!shooter) return false;
    if (Math.random() < p.skipAnn) return false;
    if (dgoal < p.ann) return true;
    if (g.touches === 2 && dgoal < p.ann * 1.5) return true;
    return false;
  }

  // onde a IA coloca o goleiro quando o adversário pede "Prepare-se"
  function keeperSpot(g, def) {
    var p = P[g.cfg.diff] || P.medio, ball = g.world.ball;
    var gl = def === 0 ? 0 : W, side = def === 0 ? 1 : -1;
    var kx = gl + side * (p.smart ? 32 : 16);
    var tt = (kx - gl) / ((ball.x - gl) || 1);
    var y = H / 2 + (ball.y - H / 2) * tt + gauss() * p.kErr;
    return { x: kx, y: y };
  }

  function thinkTime(g) { return (P[g.cfg.diff] || P.medio).think; }

  return { plan: plan, shouldAnnounce: shouldAnnounce, keeperSpot: keeperSpot, thinkTime: thinkTime };
})();
