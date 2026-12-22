/* Desenho: campo (feltro + giz + moldura de madeira), botões, goleiros, bola e mira */
window.FB = window.FB || {};
FB.R = (function () {
  var F = FB.F, W = F.W, H = F.H, TAU = Math.PI * 2;

  function hexToRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, amt) {
    var c = hexToRgb(hex), t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    return 'rgb(' + Math.round(c[0] + (t - c[0]) * p) + ',' + Math.round(c[1] + (t - c[1]) * p) + ',' + Math.round(c[2] + (t - c[2]) * p) + ')';
  }
  function lum(hex) { var c = hexToRgb(hex); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }

  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  /* ---------- campo ---------- */
  function drawField(ctx) {
    var M = F.M, FR = F.FRAME, r = rng(7);
    // moldura de madeira
    var x0 = -M - FR, y0 = -M - FR, ww = W + 2 * (M + FR), hh = H + 2 * (M + FR);
    var g = ctx.createLinearGradient(x0, y0, x0 + ww, y0 + hh);
    g.addColorStop(0, '#33485e'); g.addColorStop(0.5, '#142030'); g.addColorStop(1, '#25374a');
    ctx.fillStyle = g; roundRect(ctx, x0, y0, ww, hh, 10); ctx.fill();
    ctx.save(); roundRect(ctx, x0, y0, ww, hh, 10); ctx.clip();
    ctx.strokeStyle = 'rgba(160,210,255,0.05)'; ctx.lineWidth = 1.2;
    for (var i = 0; i < 30; i++) {
      var yy = y0 + r() * hh, xx = x0 + r() * ww;
      ctx.beginPath(); ctx.moveTo(x0, yy);
      ctx.bezierCurveTo(xx, yy + (r() - 0.5) * 12, xx + 200, yy + (r() - 0.5) * 12, x0 + ww, yy + (r() - 0.5) * 8);
      ctx.stroke();
    }
    ctx.restore();
    // borda interna (chanfro)
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
    ctx.strokeRect(-M - 1.5, -M - 1.5, W + 2 * M + 3, H + 2 * M + 3);
    // fita de luz na moldura, em trechos, e parafusos nos cantos
    ctx.save();
    ctx.strokeStyle = '#2ff3ff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.shadowColor = '#19d3ff'; ctx.shadowBlur = 16;
    ctx.setLineDash([150, 22]);
    var q = M + FR * 0.5;
    line(ctx, -M + 14, -q, W + M - 14, -q); line(ctx, -M + 14, H + q, W + M - 14, H + q);
    line(ctx, -q, -M + 14, -q, H + M - 14); line(ctx, W + q, -M + 14, W + q, H + M - 14);
    ctx.restore();
    [[-q, -q], [W + q, -q], [-q, H + q], [W + q, H + q]].forEach(function (c) {
      ctx.fillStyle = '#9fb4c6'; dot(ctx, c[0], c[1], 6); ctx.fillStyle = '#1b2937'; dot(ctx, c[0], c[1], 3);
    });

    // feltro verde
    ctx.fillStyle = '#1f7d45';
    ctx.fillRect(-M, -M, W + 2 * M, H + 2 * M);
    // faixas de "corte"
    for (var k = 0; k < 10; k++) {
      if (k % 2) { ctx.fillStyle = 'rgba(0,20,40,0.13)'; ctx.fillRect(k * 100, -M, 100, H + 2 * M); }
    }
    // textura do tecido
    for (var s = 0; s < 9000; s++) {
      ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(-M + r() * (W + 2 * M), -M + r() * (H + 2 * M), 1.6, 1.6);
    }
    // vinheta
    var vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 700);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = vg; ctx.fillRect(-M, -M, W + 2 * M, H + 2 * M);
    // sombra interna da moldura
    ctx.save();
    ctx.beginPath(); ctx.rect(-M, -M, W + 2 * M, H + 2 * M); ctx.clip();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 12;
    ctx.strokeRect(-M - 6, -M - 6, W + 2 * M + 12, H + 2 * M + 12);
    ctx.restore();

    // linhas de giz
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(120,250,255,0.75)'; ctx.shadowBlur = 7;
    ctx.strokeRect(0, 0, W, H);
    line(ctx, W / 2, 0, W / 2, H);
    circle(ctx, W / 2, H / 2, F.CC); ctx.stroke();
    dot(ctx, W / 2, H / 2, 5);
    // áreas
    ctx.strokeRect(0, F.BA_Y1, F.BA_D, F.BA_Y2 - F.BA_Y1);
    ctx.strokeRect(W - F.BA_D, F.BA_Y1, F.BA_D, F.BA_Y2 - F.BA_Y1);
    ctx.strokeRect(0, F.SA_Y1, F.SA_D, F.SA_Y2 - F.SA_Y1);
    ctx.strokeRect(W - F.SA_D, F.SA_Y1, F.SA_D, F.SA_Y2 - F.SA_Y1);
    dot(ctx, F.PEN, H / 2, 4); dot(ctx, W - F.PEN, H / 2, 4);
    var th = Math.acos((F.BA_D - F.PEN) / 90);
    ctx.beginPath(); ctx.arc(F.PEN, H / 2, 90, -th, th); ctx.stroke();
    ctx.beginPath(); ctx.arc(W - F.PEN, H / 2, 90, Math.PI - th, Math.PI + th); ctx.stroke();
    dot(ctx, F.PEN + 90, H / 2, 3); dot(ctx, W - F.PEN - 90, H / 2, 3);   // marca do pênalti na meia-lua
    // escanteios
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W, 0, 16, Math.PI / 2, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, H, 16, -Math.PI / 2, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(W, H, 16, Math.PI, Math.PI * 1.5); ctx.stroke();
    ctx.restore();

    drawGoal(ctx, 0, -1);
    drawGoal(ctx, W, 1);
  }

  function drawGoal(ctx, gx, side) {
    var GD = F.GD, y1 = F.GY1, y2 = F.GY2, xb = gx + side * GD;
    // bloco de madeira atrás da rede (até a moldura)
    var xe = gx + side * F.M;
    ctx.fillStyle = '#1c2b3b';
    ctx.fillRect(Math.min(xb, xe), y1, Math.abs(xe - xb), y2 - y1);
    ctx.strokeStyle = 'rgba(47,243,255,0.5)'; ctx.lineWidth = 2;
    ctx.strokeRect(Math.min(xb, xe), y1, Math.abs(xe - xb), y2 - y1);
    ctx.save();
    // fundo da rede
    ctx.fillStyle = 'rgba(4,16,32,0.8)';
    ctx.fillRect(Math.min(gx, xb), y1, GD, y2 - y1);
    // rede
    ctx.beginPath(); ctx.rect(Math.min(gx, xb), y1, GD, y2 - y1); ctx.clip();
    ctx.strokeStyle = 'rgba(150,240,255,0.55)'; ctx.lineWidth = 1;
    for (var d = -200; d < 200; d += 9) {
      line(ctx, gx + d, y1, gx + d + 160, y1 + 160 * 1);
      line(ctx, gx + d, y2, gx + d + 160, y2 - 160);
    }
    ctx.restore();
    // armação branca
    ctx.save();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 6; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3;
    ctx.beginPath(); ctx.moveTo(gx, y1); ctx.lineTo(xb, y1); ctx.lineTo(xb, y2); ctx.lineTo(gx, y2); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    dot(ctx, gx, y1, F.POSTR); dot(ctx, gx, y2, F.POSTR);
  }

  // travessão: barra branca no alto, de uma trave à outra (a sombra no chão mostra a altura)
  function drawBars(ctx) {
    [0, W].forEach(function (gx) {
      var y1 = F.GY1, y2 = F.GY2;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 6; line(ctx, gx + 6, y1 + 7, gx + 6, y2 + 7);
      ctx.strokeStyle = '#8f979c'; ctx.lineWidth = 9; line(ctx, gx, y1, gx, y2);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6.5; line(ctx, gx, y1, gx, y2);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8f979c'; ctx.lineWidth = 1.5;
      [y1, y2].forEach(function (y) { circle(ctx, gx, y, F.POSTR + 1.5); ctx.fill(); ctx.stroke(); });
      ctx.restore();
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function line(ctx, a, b, c, d) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function dot(ctx, x, y, r) { circle(ctx, x, y, r); ctx.fill(); }

  /* ---------- botão ---------- */
  function paintPattern(ctx, r, team) {
    var c = team.colors, c0 = c[0], c1 = c[1] || c[0], c2 = c[2] || c1, i, w;
    ctx.fillStyle = c0; ctx.fillRect(-r, -r, 2 * r, 2 * r);
    switch (team.pat) {
      case 'stripes':
        w = r * 0.4; ctx.fillStyle = c1;
        for (i = -3; i <= 3; i += 2) ctx.fillRect(i * w - w / 2, -r, w, 2 * r);
        break;
      case 'tri':
        w = r * 0.36;
        for (i = -3; i <= 3; i++) { ctx.fillStyle = [c0, c1, c2][(i + 3) % 3]; ctx.fillRect(i * w - w / 2, -r, w, 2 * r); }
        break;
      case 'hoops':
        w = r * 0.4; ctx.fillStyle = c1;
        for (i = -3; i <= 3; i += 2) ctx.fillRect(-r, i * w - w / 2, 2 * r, w);
        break;
      case 'sash':
        ctx.save(); ctx.rotate(-Math.PI / 4); ctx.fillStyle = c1; ctx.fillRect(-2 * r, -r * 0.3, 4 * r, r * 0.6); ctx.restore();
        break;
      case 'band':
        if (c[2]) { ctx.fillStyle = c2; ctx.fillRect(-r * 0.42, -r, r * 0.84, 2 * r); }
        ctx.fillStyle = c1; ctx.fillRect(-r * 0.3, -r, r * 0.6, 2 * r);
        break;
      case 'hband':
        if (c[2]) {
          ctx.fillStyle = c1; ctx.fillRect(-r, -r * 0.36, 2 * r, r * 0.24);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(-r, -r * 0.12, 2 * r, r * 0.24);
          ctx.fillStyle = c2; ctx.fillRect(-r, r * 0.12, 2 * r, r * 0.24);
        } else { ctx.fillStyle = c1; ctx.fillRect(-r, -r * 0.25, 2 * r, r * 0.5); }
        break;
      case 'halves':
        ctx.fillStyle = c1; ctx.fillRect(0, -r, r, 2 * r);
        break;
    }
  }

  // cor da luz do botão: a mais viva do time, clareada se for escura
  function neonOf(team) {
    var best = team.colors[0], bs = -1;
    team.colors.forEach(function (h) { var c = hexToRgb(h), s = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]); if (s > bs + 40) { bs = s; best = h; } });
    if (bs < 30) return '#dff6ff';
    return shade(best, lum(best) < 0.3 ? 0.3 : 0.12);
  }

  // o botão é desenhado uma vez por tamanho e guardado (fica leve no celular)
  var sprites = {}, nSprites = 0, BOX = 1.35;
  function drawButton(ctx, x, y, r, team, num, rot, opts) {
    var tr = ctx.getTransform(), px = Math.max(8, Math.round(r * Math.hypot(tr.a, tr.b) * 1.5));
    var key = [team.short, team.colors.join(), team.pat, team.txt, num || 0, rot ? 1 : 0, px].join('|'), sp = sprites[key];
    if (!sp) {
      if (nSprites > 400) { sprites = {}; nSprites = 0; }
      sp = document.createElement('canvas'); sp.width = sp.height = Math.ceil(px * BOX * 2);
      var c = sp.getContext('2d'); c.scale(px, px); c.translate(BOX, BOX);
      paintDisc(c, team, num, rot);
      sprites[key] = sp; nSprites++;
    }
    var h = sp.width / px / 2 * r;
    ctx.drawImage(sp, x - BOX * r, y - BOX * r, 2 * h, 2 * h);
    if (opts && opts.glow) {
      ctx.lineWidth = r * 0.14; ctx.strokeStyle = opts.glow;
      circle(ctx, x, y, r + r * 0.2); ctx.stroke();
    }
  }

  // disco de raio 1: sombra, aro de metal, anel de luz na cor do time, rosto com o uniforme e brilho de vidro
  function paintDisc(ctx, team, num, rot) {
    var neon = neonOf(team), g;
    ctx.fillStyle = 'rgba(0,0,0,0.42)'; circle(ctx, 0.15, 0.2, 1.02); ctx.fill();
    ctx.fillStyle = '#0a121b'; circle(ctx, 0.04, 0.09, 1); ctx.fill();
    g = ctx.createLinearGradient(-0.7, -0.7, 0.7, 0.7);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#93a8b8'); g.addColorStop(0.6, '#2d3c4a'); g.addColorStop(1, '#a9bccb');
    ctx.fillStyle = g; circle(ctx, 0, 0, 1); ctx.fill();
    ctx.fillStyle = '#08101a'; circle(ctx, 0, 0, 0.95); ctx.fill();
    ctx.save();
    ctx.lineWidth = 0.12; ctx.strokeStyle = neon; ctx.shadowColor = neon; ctx.shadowBlur = 8;
    for (var i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, 0.875, i * TAU / 4 + 0.1, (i + 1) * TAU / 4 - 0.1); ctx.stroke(); }
    ctx.restore();
    ctx.save();
    ctx.rotate(rot || 0);
    ctx.save();
    circle(ctx, 0, 0, 0.8); ctx.clip();
    paintPattern(ctx, 0.8, team);
    if (team.pat === 'ring') { ctx.lineWidth = 0.17; ctx.strokeStyle = team.colors[1]; circle(ctx, 0, 0, 0.7); ctx.stroke(); }
    g = ctx.createRadialGradient(-0.25, -0.35, 0.05, 0, 0, 0.82);
    g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.26)');
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
    // reflexo de vidro na metade de cima
    g = ctx.createLinearGradient(0, -0.79, 0, -0.1);
    g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -0.52, 0.6, 0.34, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // sigla e número (fonte desenhada grande e reduzida: alguns navegadores não aceitam letra menor que 1 px)
    ctx.scale(0.01, 0.01);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    var txt = team.txt; ctx.strokeStyle = lum(txt) > 0.5 ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.75)'; ctx.fillStyle = txt;
    ctx.font = '900 53px "Arial Black", Arial, sans-serif'; ctx.lineWidth = 12;
    ctx.strokeText(team.short, 0, num ? -9 : 0, 140); ctx.fillText(team.short, 0, num ? -9 : 0, 140);
    if (num) { ctx.font = '800 38px Arial, sans-serif'; ctx.lineWidth = 9; ctx.strokeText(String(num), 0, 44); ctx.fillText(String(num), 0, 44); }
    ctx.restore();
  }

  // rastro de luz da bola quando ela vai rápido
  var trail = [];
  function drawTrail(ctx, ball) {
    var now = performance.now(), l = trail[trail.length - 1], z = ball.z || 0, x = ball.x - z * 0.15, y = ball.y - z * 0.2;
    if (l && Math.hypot(l.x - x, l.y - y) > 140) trail = [];
    if (Math.hypot(ball.vx, ball.vy) > 220) trail.push({ x: x, y: y, t: now });
    while (trail.length && now - trail[0].t > 260) trail.shift();
    ctx.save(); ctx.lineCap = 'butt';
    for (var i = 1; i < trail.length; i++) {
      var k = 1 - (now - trail[i].t) / 260;
      ctx.strokeStyle = 'rgba(90,245,255,' + (0.55 * k).toFixed(3) + ')'; ctx.lineWidth = 3 + 11 * k;
      line(ctx, trail[i - 1].x, trail[i - 1].y, trail[i].x, trail[i].y);
    }
    ctx.restore();
  }

  function drawKeeper(ctx, k, team, opts) {
    opts = opts || {};
    var f = opts.fall || 0;
    if (f > 0) {
      // goleiro caído: tomba de lado (gira e "deita"), com sombra maior e estrelinhas de tontura
      var sd = opts.side || 1;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,' + (0.25 * f) + ')';
      ctx.beginPath(); ctx.ellipse(k.x + sd * 6 * f, k.y + 4, k.hx * 2.4, k.hy * 1.15, 0, 0, TAU); ctx.fill();
      ctx.translate(k.x + sd * 5 * f, k.y);
      ctx.rotate(sd * f * 0.75);
      ctx.scale(1 + 0.6 * f, 1 - 0.08 * f);
      ctx.translate(-k.x, -k.y);
      drawKeeper(ctx, k, team, { glow: opts.glow });
      ctx.restore();
      return;
    }
    var x = k.x - k.hx, y = k.y - k.hy, w = k.hx * 2, h = k.hy * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    roundRect(ctx, x + 3, y + 4, w, h, 3); ctx.fill();
    ctx.fillStyle = shade(team.gk, -0.4);
    roundRect(ctx, x + 1, y + 2, w, h, 3); ctx.fill();
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, shade(team.gk, 0.25)); g.addColorStop(1, shade(team.gk, -0.12));
    ctx.fillStyle = g; roundRect(ctx, x, y, w, h, 3); ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = neonOf(team); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x + 2, y + 5, w * 0.28, h - 10);
    // pontas com a cor do time
    ctx.fillStyle = team.colors[0];
    ctx.fillRect(x + 1, y + 1, w - 2, 4);
    ctx.fillRect(x + 1, y + h - 5, w - 2, 4);
    // texto ao longo do bloco
    ctx.save();
    ctx.translate(k.x, k.y); ctx.rotate(Math.PI / 2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tc = lum(team.gk) > 0.5 ? '#111' : '#fff';
    ctx.fillStyle = tc;
    ctx.font = '900 ' + (k.hx * 1.25) + 'px "Arial Black", Arial, sans-serif';
    ctx.fillText(team.short, -k.hy * 0.25, 0);
    ctx.font = '800 ' + (k.hx * 1.2) + 'px Arial, sans-serif';
    ctx.fillText('1', k.hy * 0.68, 0);
    ctx.restore();
    if (opts.glow) {
      ctx.lineWidth = 3; ctx.strokeStyle = opts.glow;
      roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 5); ctx.stroke();
    }
  }

  function star(ctx, x, y, r, c) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.stroke();
  }

  /* ---------- torcida: pequenas arquibancadas em volta do tabuleiro ---------- */
  // home: 0 ou 1 = time da casa (maioria da torcida com as cores dele); null = campo neutro (meio a meio)
  function drawCrowd(ctx, teams, home) {
    var M = F.M, FR = F.FRAME, gap = 16, D = 240, step = 27;
    var ox0 = -M - FR - gap, ox1 = W + M + FR + gap, oy0 = -M - FR - gap, oy1 = H + M + FR + gap;
    var seed = 1;
    (teams[0].name + teams[1].name).split('').forEach(function (ch) { seed = (seed * 31 + ch.charCodeAt(0)) % 2147483646; });
    var r = rng(seed + 11);
    // fundo do estádio
    ctx.fillStyle = '#081220';
    ctx.fillRect(ox0 - D - 400, oy0 - D - 400, (ox1 - ox0) + 2 * D + 800, (oy1 - oy0) + 2 * D + 800);
    var pHome = home === 0 || home === 1 ? 0.78 : 0.5;
    function fanColor(sideTeam) {
      // cada lado da arquibancada tem um pouco mais do time daquele lado, mas a casa domina
      var p = home === 0 || home === 1 ? (home === 0 ? pHome : 1 - pHome) : 0.5;
      p += sideTeam === 0 ? 0.08 : sideTeam === 1 ? -0.08 : 0;
      var tm = r() < p ? teams[0] : teams[1];
      var cs = tm.colors.concat(tm.colors[0]);
      return r() < 0.07 ? '#e8e8e8' : cs[Math.floor(r() * cs.length)];
    }
    var skins = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
    // uma arquibancada: retângulo com degraus paralelos ao campo; "out" = direção para fora (afastando do campo)
    function stand(x, y, w, h, horizontal, out, sideTeam) {
      ctx.fillStyle = '#2c3036'; ctx.fillRect(x, y, w, h);
      var len = horizontal ? h : w, rows = Math.floor(len / step);
      for (var i = 0; i < rows; i++) {
        var o = i * step;
        ctx.fillStyle = i % 2 ? '#3d4249' : '#363a41';
        if (horizontal) ctx.fillRect(x, out < 0 ? y + h - o - step : y + o, w, step - 2);
        else ctx.fillRect(out < 0 ? x + w - o - step : x + o, y, step - 2, h);
      }
      // torcedores
      var across = horizontal ? w : h;
      for (var j = 0; j < rows; j++) {
        var c0 = j * step + step / 2;
        for (var a = 9; a < across - 9; a += 17) {
          if (r() < 0.12) continue;   // lugar vazio
          var px = horizontal ? x + a + (r() - 0.5) * 4 : (out < 0 ? x + w - c0 : x + c0);
          var py = horizontal ? (out < 0 ? y + h - c0 : y + c0) : y + a + (r() - 0.5) * 4;
          // corpo (camisa) e cabeça vistos de cima; a cabeça fica um pouco para trás (olhando o campo)
          var hx = horizontal ? 0 : out * 3, hy = horizontal ? out * 3 : 0;
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath(); ctx.ellipse(px + 1.5, py + 2, 8, 6.5, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = fanColor(sideTeam);
          ctx.beginPath(); ctx.ellipse(px, py, horizontal ? 8.5 : 6.5, horizontal ? 6.5 : 8.5, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = skins[Math.floor(r() * skins.length)];
          ctx.beginPath(); ctx.arc(px + hx, py + hy, 4.2, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(30,20,10,0.75)';   // cabelo
          ctx.beginPath(); ctx.arc(px + hx * 1.25, py + hy * 1.25, 3, 0, TAU); ctx.fill();
        }
      }
      // fundo mais escuro (profundidade)
      var gx0 = horizontal ? x : (out < 0 ? x + w : x), gy0 = horizontal ? (out < 0 ? y + h : y) : y;
      var gx1 = horizontal ? x : (out < 0 ? x : x + w), gy1 = horizontal ? (out < 0 ? y : y + h) : y;
      var gr = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
      // bandeirões do time da casa (ou um de cada no neutro)
      for (var b = 0; b < 2; b++) {
        var tm = home === 0 || home === 1 ? (r() < 0.8 ? teams[home] : teams[1 - home]) : teams[b];
        var bw = 70, bh = 34, pos = 0.25 + b * 0.45 + r() * 0.1;
        var fx = horizontal ? x + w * pos : (out < 0 ? x + w - 80 : x + 40), fy = horizontal ? (out < 0 ? y + h - 80 : y + 40) : y + h * pos;
        ctx.save(); ctx.translate(fx, fy); if (!horizontal) ctx.rotate(Math.PI / 2);
        var n = tm.colors.length;
        for (var s = 0; s < n; s++) { ctx.fillStyle = tm.colors[s]; ctx.fillRect(-bw / 2 + s * bw / n, -bh / 2, bw / n + 0.5, bh); }
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    }
    // lados: em cima e embaixo (comprimento do campo); esquerda (atrás do gol do time 0) e direita (time 1)
    stand(ox0, oy0 - D, ox1 - ox0, D, true, -1, null);
    stand(ox0, oy1, ox1 - ox0, D, true, 1, null);
    stand(ox0 - D, oy0, D, oy1 - oy0, false, -1, 0);
    stand(ox1, oy0, D, oy1 - oy0, false, 1, 1);
  }

  function drawBall(ctx, ball) {
    // bola no alto: sombra fica no chão, bola maior e deslocada
    var z = ball.z || 0;
    ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.15, 0.4 - z / 200) + ')';
    circle(ctx, ball.x + 3 + z * 0.35, ball.y + 3.5 + z * 0.45, ball.r * (1 + z / 160)); ctx.fill();
    var b = z > 0 ? { x: ball.x - z * 0.15, y: ball.y - z * 0.2, r: ball.r * (1 + z / 70), angle: ball.angle } : ball;
    var g = ctx.createRadialGradient(b.x - b.r * 0.4, b.y - b.r * 0.4, 1, b.x, b.y, b.r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#e9e9e9'); g.addColorStop(1, '#9a9a9a');
    ctx.fillStyle = g; circle(ctx, b.x, b.y, b.r); ctx.fill();
    // gomos girando
    ctx.save();
    circle(ctx, b.x, b.y, b.r); ctx.clip();
    ctx.translate(b.x, b.y); ctx.rotate(b.angle * 0.35);
    var off = (b.angle % (TAU)) / TAU * b.r * 2 - b.r;
    ctx.fillStyle = 'rgba(25,25,25,0.85)';
    polygon(ctx, off * 0.4, 0, b.r * 0.38, 5); ctx.fill();
    for (var i = 0; i < 5; i++) {
      var a = i * TAU / 5;
      polygon(ctx, off * 0.4 + Math.cos(a) * b.r * 0.95, Math.sin(a) * b.r * 0.95, b.r * 0.28, 5); ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    circle(ctx, b.x, b.y, b.r); ctx.stroke();
  }
  function polygon(ctx, x, y, r, n) {
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * TAU / n;
      if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  }

  // mira estilo estilingue: elástico até o dedo + seta e linha guia na direção do toque
  function drawAim(ctx, b, px, py, power, scale) {
    var dx = b.x - px, dy = b.y - py, len = Math.hypot(dx, dy);
    if (len < 1) return;
    var ux = dx / len, uy = dy / len;
    var extreme = power >= F.EXT_AT - 1e-6;
    var red = power >= F.RED - 1e-6;
    power = Math.min(1, power);
    var pulse = 0.5 + 0.5 * Math.sin(performance.now() / 70);
    var col = extreme ? 'rgb(255,' + Math.round(20 + 60 * pulse) + ',' + Math.round(80 + 60 * pulse) + ')'
      : red ? 'rgb(255,40,40)'
      : power < 0.5 ? 'rgb(' + Math.round(80 + 350 * power) + ',230,90)'
      : 'rgb(255,' + Math.round(230 - 400 * (power - 0.5)) + ',60)';
    var lw = Math.max(2, 2.2 / scale);
    // elástico
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = lw;
    var pl = Math.min(len, F.MAXPULL * F.EXT_PULL);
    line(ctx, b.x, b.y, b.x - ux * pl, b.y - uy * pl);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    circle(ctx, b.x - ux * pl, b.y - uy * pl, Math.max(5, 5 / scale)); ctx.fill();
    // linha guia
    ctx.setLineDash([10, 9]); ctx.lineWidth = lw;
    var gl = 140 + 380 * power + (extreme ? 120 : 0);
    var grad = ctx.createLinearGradient(b.x, b.y, b.x + ux * gl, b.y + uy * gl);
    grad.addColorStop(0, col); grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    line(ctx, b.x + ux * b.r, b.y + uy * b.r, b.x + ux * gl, b.y + uy * gl);
    ctx.setLineDash([]);
    // seta
    var al = b.r + 18 + 70 * power + (extreme ? 25 : 0), ax = b.x + ux * al, ay = b.y + uy * al;
    ctx.strokeStyle = col; ctx.lineWidth = lw * 2.2; ctx.lineCap = 'round';
    line(ctx, b.x + ux * (b.r + 4), b.y + uy * (b.r + 4), ax, ay);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(ax + ux * 14, ay + uy * 14);
    ctx.lineTo(ax - uy * 9, ay + ux * 9);
    ctx.lineTo(ax + uy * 9, ay - ux * 9);
    ctx.closePath(); ctx.fill();
    // anel de força
    ctx.lineWidth = lw * 1.6; ctx.strokeStyle = col;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 8, -Math.PI / 2, -Math.PI / 2 + TAU * power); ctx.stroke();
    if (extreme) {
      // vermelho extremo: anel duplo brilhando
      ctx.shadowColor = 'rgba(255,0,60,0.9)'; ctx.shadowBlur = 14;
      ctx.lineWidth = lw * 2.4;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 16 + 4 * pulse, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  return {
    shade: shade, lum: lum, drawField: drawField, drawCrowd: drawCrowd,drawButton: drawButton, drawKeeper: drawKeeper,
    drawBall: drawBall, drawBars: drawBars, drawTrail: drawTrail, drawAim: drawAim, roundRect: roundRect
  };
})();
