/* Motor de física 2D: discos (botões e bola), goleiros retangulares fixos, tabelas e traves */
window.FB = window.FB || {};
(function () {
  // M = faixa de feltro entre as linhas e a madeira (espaço para cobrar lateral/escanteio)
  var W = 1000, H = 640, M = 65, GD = 40, GY1 = 250, GY2 = 390;

  var F = FB.F = {
    W: W, H: H, M: M, GD: GD, GY1: GY1, GY2: GY2,
    BR: 22, BALLR: 9,            // raio do botão e da bola
    KHX: 9, KHY: 27,            // meia largura / meia altura do goleiro
    PEN: 110,                    // marca do pênalti
    SA_D: 55, SA_Y1: 185, SA_Y2: 455,   // pequena área
    FOUL_MIN: 120,               // batida mínima (velocidade de impacto) para ser falta; abaixo disso é só encostinho
    GK_X: 125,                  // tiro de meta / bola da defesa: longe do goleiro, com espaço para o cobrador atrás
    BA_D: 160, BA_Y1: 115, BA_Y2: 525,  // grande área
    CC: 90,                      // raio do círculo central
    FRAME: 26,                   // espessura da moldura de madeira
    MAXV: 1150,                  // velocidade máxima de um toque
    MAXPULL: 170                 // puxada máxima (unidades do campo)
  };
  F.BX0 = -M - F.FRAME; F.BX1 = W + M + F.FRAME;
  F.BY0 = -M - F.FRAME; F.BY1 = H + M + F.FRAME;

  // Tabelas (segmentos). O gol é um "bolso" atrás da linha de fundo.
  var SEGS = [
    [-M, -M, W + M, -M], [-M, H + M, W + M, H + M],
    [-M, -M, -M, GY1], [-M, GY2, -M, H + M],
    [0, GY1, -M, GY1], [-GD, GY1, -GD, GY2], [-M, GY2, 0, GY2],
    [W + M, -M, W + M, GY1], [W + M, GY2, W + M, H + M],
    [W, GY1, W + M, GY1], [W + GD, GY1, W + GD, GY2], [W + M, GY2, W, GY2]
  ];
  var POSTS = [[0, GY1], [0, GY2], [W, GY1], [W, GY2]];
  var POSTR = 5;
  F.SEGS = SEGS; F.POSTS = POSTS; F.POSTR = POSTR;

  // atrito: [amortecimento exponencial, desaceleração constante]
  var FRIC_BTN = [2.2, 600], FRIC_BALL = [1.5, 250], FRIC_AIR = [0.5, 0];
  var GRAV = 1800, AIR_H = 9;   // gravidade da bola alta; acima dessa altura não bate nos botões
  F.GRAV = GRAV; F.AIR_H = AIR_H;

  function makeBody(x, y, r, m, team, num, isBall) {
    return { x: x, y: y, vx: 0, vy: 0, r: r, m: m, im: 1 / m, team: team, num: num, isBall: !!isBall, angle: 0, z: 0, vz: 0 };
  }

  function World() {
    this.bodies = [];
    this.ball = null;
    this.keepers = [null, null];
    this.goal = null;
    this.out = null;        // bola saiu: 'side' (lateral) ou 'end' (linha de fundo)
    this.lastTouch = -1;    // time que tocou na bola por último
    this.onContact = null;
  }

  World.prototype.clone = function () {
    var w = new World();
    var idx = this.bodies.indexOf(this.ball);
    w.bodies = this.bodies.map(function (b) { return Object.assign({}, b); });
    w.ball = w.bodies[idx];
    w.keepers = this.keepers.map(function (k) { return k ? Object.assign({}, k) : null; });
    w.goal = this.goal;
    w.out = this.out;
    w.lastTouch = this.lastTouch;
    return w;
  };

  World.prototype.moving = function () {
    for (var i = 0; i < this.bodies.length; i++) {
      var b = this.bodies[i];
      if (b.vx !== 0 || b.vy !== 0) return true;
    }
    return this.ball ? (this.ball.z > 0 || this.ball.vz !== 0) : false;
  };

  World.prototype.stopAll = function () {
    for (var i = 0; i < this.bodies.length; i++) { var b = this.bodies[i]; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; }
  };

  function staticCircle(w, b, cx, cy, cr, e, kind, obj) {
    var dx = b.x - cx, dy = b.y - cy, rr = b.r + cr, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return;
    var d = Math.sqrt(d2), nx, ny;
    if (d < 1e-6) { nx = 0; ny = -1; d = 0; } else { nx = dx / d; ny = dy / d; }
    var ov = rr - d;
    b.x += nx * ov; b.y += ny * ov;
    var vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      if (w.onContact) w.onContact(b, kind, -vn, obj);
    }
  }

  // goleiro inclinado: gira a bola para o "lado reto" do goleiro, calcula a batida e desgira
  function keeperHit(w, b, k) {
    if (!k.ang) return keeperBox(w, b, k);
    var dx = b.x - k.x, dy = b.y - k.y;
    if (Math.hypot(dx, dy) > k.hx + k.hy + b.r) return;
    var c = Math.cos(k.ang), s = Math.sin(k.ang), vx = b.vx, vy = b.vy;
    b.x = k.x + dx * c + dy * s; b.y = k.y - dx * s + dy * c;
    b.vx = vx * c + vy * s; b.vy = -vx * s + vy * c;
    keeperBox(w, b, k);
    dx = b.x - k.x; dy = b.y - k.y; vx = b.vx; vy = b.vy;
    b.x = k.x + dx * c - dy * s; b.y = k.y + dx * s + dy * c;
    b.vx = vx * c - vy * s; b.vy = vx * s + vy * c;
  }
  function keeperBox(w, b, k) {
    var cx = Math.max(k.x - k.hx, Math.min(b.x, k.x + k.hx));
    var cy = Math.max(k.y - k.hy, Math.min(b.y, k.y + k.hy));
    var dx = b.x - cx, dy = b.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= b.r * b.r) return;
    var nx, ny, ov;
    if (d2 < 1e-9) {
      // centro dentro do retângulo: sai pelo lado de menor penetração
      var px = k.hx - Math.abs(b.x - k.x), py = k.hy - Math.abs(b.y - k.y);
      if (px < py) { nx = b.x < k.x ? -1 : 1; ny = 0; ov = px + b.r; }
      else { nx = 0; ny = b.y < k.y ? -1 : 1; ov = py + b.r; }
    } else {
      var d = Math.sqrt(d2); nx = dx / d; ny = dy / d; ov = b.r - d;
    }
    b.x += nx * ov; b.y += ny * ov;
    var vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      var e = b.isBall ? 0.6 : 0.4;
      b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      if (b.isBall) w.lastTouch = k.team;
      if (w.onContact) w.onContact(b, 'keeper', -vn, k);
    }
  }

  function segHit(w, b, s) {
    var x1 = s[0], y1 = s[1], x2 = s[2], y2 = s[3];
    var dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    var t = ((b.x - x1) * dx + (b.y - y1) * dy) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var cx = x1 + dx * t, cy = y1 + dy * t;
    var ex = b.x - cx, ey = b.y - cy, d2 = ex * ex + ey * ey;
    if (d2 >= b.r * b.r) return;
    var d = Math.sqrt(d2), nx, ny;
    if (d < 1e-6) { nx = -dy; ny = dx; var l = Math.hypot(nx, ny); nx /= l; ny /= l; d = 0; } else { nx = ex / d; ny = ey / d; }
    var ov = b.r - d;
    b.x += nx * ov; b.y += ny * ov;
    var vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      var e = b.isBall ? 0.68 : 0.5;
      b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      if (w.onContact) w.onContact(b, 'wall', -vn, null);
    }
  }

  // toque muito forte: divide o passo para nada atravessar moldura, trave ou goleiro
  World.prototype.step = function (dt) {
    var m = 0, bs = this.bodies;
    for (var i = 0; i < bs.length; i++) m = Math.max(m, Math.abs(bs[i].vx) + Math.abs(bs[i].vy));
    var n = Math.min(6, Math.max(1, Math.ceil(m * dt / 6)));
    for (i = 0; i < n; i++) this.stepOnce(dt / n);
  };
  World.prototype.stepOnce = function (dt) {
    var bs = this.bodies, n = bs.length, i, j, b;
    // bola no alto (toque por cima): gravidade e quique
    var bl = this.ball;
    if (bl && (bl.z > 0 || bl.vz !== 0)) {
      bl.vz -= GRAV * dt; bl.z += bl.vz * dt;
      if (bl.z <= 0) {
        bl.z = 0;
        bl.vx *= 0.72; bl.vy *= 0.72;   // perde força ao cair no feltro
        if (bl.vz < -90) { bl.vz = -bl.vz * 0.35; if (this.onContact) this.onContact(bl, 'land', -bl.vz, null); }
        else bl.vz = 0;
      }
    }
    // atrito do feltro + integração
    for (i = 0; i < n; i++) {
      b = bs[i];
      if (b.vx !== 0 || b.vy !== 0) {
        var f = b.isBall ? (b.z > 0 ? FRIC_AIR : FRIC_BALL) : FRIC_BTN;
        var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        var ns = sp * Math.exp(-f[0] * dt) - f[1] * dt;
        if (ns <= 2) { b.vx = 0; b.vy = 0; }
        else {
          var k = ns / sp; b.vx *= k; b.vy *= k;
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.isBall) b.angle += ns * dt / b.r;
        }
      }
    }
    // disco x disco (colisão elástica com restituição)
    for (i = 0; i < n; i++) {
      var a = bs[i], am = a.vx !== 0 || a.vy !== 0;
      for (j = i + 1; j < n; j++) {
        b = bs[j];
        if (!am && b.vx === 0 && b.vy === 0) continue;
        if ((a.isBall && a.z > AIR_H) || (b.isBall && b.z > AIR_H)) continue;   // bola alta passa por cima
        var dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 === 0) continue;
        var d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = rr - d, tim = a.im + b.im;
        a.x -= nx * ov * a.im / tim; a.y -= ny * ov * a.im / tim;
        b.x += nx * ov * b.im / tim; b.y += ny * ov * b.im / tim;
        var vr = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vr < 0) {
          var e = (a.isBall || b.isBall) ? 0.88 : 0.8;
          var jj = -(1 + e) * vr / tim;
          a.vx -= jj * a.im * nx; a.vy -= jj * a.im * ny;
          b.vx += jj * b.im * nx; b.vy += jj * b.im * ny;
          if (a.isBall) this.lastTouch = b.team; else if (b.isBall) this.lastTouch = a.team;
          if (this.onContact) this.onContact(a, b, -vr, null);
        }
      }
    }
    // objetos fixos
    for (i = 0; i < n; i++) {
      b = bs[i];
      if (b.vx === 0 && b.vy === 0) continue;
      for (j = 0; j < 2; j++) if (this.keepers[j]) keeperHit(this, b, this.keepers[j]);
      for (j = 0; j < POSTS.length; j++) staticCircle(this, b, POSTS[j][0], POSTS[j][1], POSTR, b.isBall ? 0.75 : 0.5, 'post', null);
      for (j = 0; j < SEGS.length; j++) segHit(this, b, SEGS[j]);
    }
    // gol: bola inteira atrás da linha, entre as traves
    var ball = this.ball;
    if (!this.goal && ball.y > GY1 && ball.y < GY2) {
      if (ball.x < -ball.r) this.goal = 'L';
      else if (ball.x > W + ball.r) this.goal = 'R';
    }
    // bola saiu (passou inteira da linha)
    if (!this.goal && !this.out) {
      if (ball.y < -ball.r || ball.y > H + ball.r) this.out = 'side';
      else if (ball.x < -ball.r || ball.x > W + ball.r) this.out = 'end';
    }
  };

  // Resultado da bola fora: quem cobra, o quê e onde fica a bola.
  // mover = time que fez a jogada (usado se ninguém tocou na bola).
  function outResult(w, mover) {
    var ball = w.ball, last = w.lastTouch >= 0 ? w.lastTouch : mover, c = 6;
    if (w.out === 'side') {
      // lateral: bola em cima da linha lateral
      return { team: 1 - last, kind: 'lateral', x: Math.max(c, Math.min(W - c, ball.x)), y: ball.y < 0 ? 0 : H };
    }
    var def = ball.x < W / 2 ? 0 : 1;     // dono da linha de fundo (gol da esquerda = time 0)
    if (last === def) {
      // escanteio: bola na marca da bandeirinha
      return { team: 1 - def, kind: 'escanteio', x: def === 0 ? c : W - c, y: ball.y < H / 2 ? c : H - c };
    }
    return { team: def, kind: 'tiro', x: def === 0 ? F.GK_X : W - F.GK_X, y: H / 2 };
  }

  // Põe a bola parada no ponto e afasta botões que estejam em cima dela
  function placeBall(w, x, y) {
    var b = w.ball;
    w.stopAll();
    b.x = x; b.y = y; b.vx = b.vy = 0;
    w.out = null; w.goal = null;
    for (var pass = 0; pass < 3; pass++) {
      w.bodies.forEach(function (o) {
        if (o === b) return;
        var dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy), need = o.r + b.r + 4;
        if (d >= need) return;
        if (d < 0.01) { dx = W / 2 - b.x; dy = H / 2 - b.y; d = Math.hypot(dx, dy) || 1; }
        o.x = b.x + dx / d * need; o.y = b.y + dy / d * need;
        o.x = Math.max(-M + o.r, Math.min(W + M - o.r, o.x));
        o.y = Math.max(-M + o.r, Math.min(H + M - o.r, o.y));
      });
    }
  }
  // Faixa vermelha da puxada (>= 80%): toque 20% mais forte
  // Vermelho extremo: puxar além do máximo (até 125%); a partir de 115% o toque sai 70% mais forte
  F.RED = 0.8; F.BOOST = 1.2;
  F.EXT_PULL = 1.25; F.EXT_AT = 1.15; F.BOOST_X = 1.7;
  FB.boostVel = function (vx, vy, extreme) {
    var k = extreme ? F.BOOST_X : (Math.hypot(vx, vy) / F.MAXV >= F.RED - 1e-6 ? F.BOOST : 1);
    return { vx: vx * k, vy: vy * k };
  };
  // toque por cima: a bola sobe e passa por cima dos botões
  FB.applyLob = function (ball) {
    var sp = Math.hypot(ball.vx, ball.vy);
    ball.vx *= 0.85; ball.vy *= 0.85;
    ball.vz = 140 + sp * 0.2; ball.z = 0.5;
  };
  FB.outResult = outResult;
  FB.placeBall = placeBall;

  World.prototype.update = function (dt, sub) {
    sub = sub || 8;
    var h = dt / sub;
    for (var i = 0; i < sub; i++) this.step(h);
  };

  FB.World = World;
  FB.makeBody = makeBody;
})();
