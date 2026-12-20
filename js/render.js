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
    g.addColorStop(0, '#e2c08a'); g.addColorStop(0.5, '#d4a96a'); g.addColorStop(1, '#c79a5b');
    ctx.fillStyle = g; roundRect(ctx, x0, y0, ww, hh, 10); ctx.fill();
    ctx.save(); roundRect(ctx, x0, y0, ww, hh, 10); ctx.clip();
    ctx.strokeStyle = 'rgba(120,75,30,0.22)'; ctx.lineWidth = 1.2;
    for (var i = 0; i < 70; i++) {
      var yy = y0 + r() * hh, xx = x0 + r() * ww;
      ctx.beginPath(); ctx.moveTo(x0, yy);
      ctx.bezierCurveTo(xx, yy + (r() - 0.5) * 12, xx + 200, yy + (r() - 0.5) * 12, x0 + ww, yy + (r() - 0.5) * 8);
      ctx.stroke();
    }
    ctx.restore();
    // borda interna (chanfro)
    ctx.strokeStyle = 'rgba(90,55,20,0.6)'; ctx.lineWidth = 3;
    ctx.strokeRect(-M - 1.5, -M - 1.5, W + 2 * M + 3, H + 2 * M + 3);

    // feltro verde
    ctx.fillStyle = '#2e7a35';
    ctx.fillRect(-M, -M, W + 2 * M, H + 2 * M);
    // faixas de "corte"
    for (var k = 0; k < 10; k++) {
      if (k % 2) { ctx.fillStyle = 'rgba(0,0,0,0.045)'; ctx.fillRect(k * 100, -M, 100, H + 2 * M); }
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
    ctx.shadowColor = 'rgba(255,255,255,0.35)'; ctx.shadowBlur = 2;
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
    ctx.fillStyle = '#c99a5c';
    ctx.fillRect(Math.min(xb, xe), y1, Math.abs(xe - xb), y2 - y1);
    ctx.strokeStyle = 'rgba(90,55,20,0.6)'; ctx.lineWidth = 2;
    ctx.strokeRect(Math.min(xb, xe), y1, Math.abs(xe - xb), y2 - y1);
    ctx.save();
    // fundo da rede
    ctx.fillStyle = 'rgba(20,40,20,0.55)';
    ctx.fillRect(Math.min(gx, xb), y1, GD, y2 - y1);
    // rede
    ctx.beginPath(); ctx.rect(Math.min(gx, xb), y1, GD, y2 - y1); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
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

  // b: {x,y,r,num}; rot: rotação do texto (retrato)
  function drawButton(ctx, x, y, r, team, num, rot, opts) {
    opts = opts || {};
    var c0 = team.colors[0];
    // sombra
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    circle(ctx, x + r * 0.16, y + r * 0.2, r * 1.02); ctx.fill();
    // lateral do disco (espessura)
    ctx.fillStyle = shade(c0, -0.55);
    circle(ctx, x + r * 0.05, y + r * 0.09, r); ctx.fill();
    // face
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot || 0);
    circle(ctx, 0, 0, r); ctx.clip();
    paintPattern(ctx, r, team);
    if (team.pat === 'ring') {
      ctx.lineWidth = r * 0.24; ctx.strokeStyle = team.colors[1];
      circle(ctx, 0, 0, r * 0.86); ctx.stroke();
    }
    // brilho de acrílico
    var g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.05, 0, 0, r * 1.05);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.08)');
    g.addColorStop(0.8, 'rgba(0,0,0,0.05)');
    g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g; ctx.fillRect(-r, -r, 2 * r, 2 * r);
    // emblema (iniciais) + número
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var txt = team.txt, outline = lum(txt) > 0.5 ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.6)';
    ctx.font = '900 ' + (r * 0.56) + 'px "Arial Black", Arial, sans-serif';
    ctx.lineWidth = r * 0.12; ctx.strokeStyle = outline; ctx.lineJoin = 'round';
    ctx.strokeText(team.short, 0, -r * 0.1);
    ctx.fillStyle = txt; ctx.fillText(team.short, 0, -r * 0.1);
    if (num) {
      ctx.font = '800 ' + (r * 0.4) + 'px Arial, sans-serif';
      ctx.lineWidth = r * 0.09;
      ctx.strokeText(String(num), 0, r * 0.52);
      ctx.fillText(String(num), 0, r * 0.52);
    }
    ctx.restore();
    // aro
    ctx.lineWidth = Math.max(1, r * 0.06); ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    circle(ctx, x, y, r); ctx.stroke();
    if (opts.glow) {
      ctx.lineWidth = r * 0.14; ctx.strokeStyle = opts.glow;
      circle(ctx, x, y, r + r * 0.22); ctx.stroke();
    }
  }

  function drawKeeper(ctx, k, team, opts) {
    opts = opts || {};
    var x = k.x - k.hx, y = k.y - k.hy, w = k.hx * 2, h = k.hy * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    roundRect(ctx, x + 3, y + 4, w, h, 3); ctx.fill();
    ctx.fillStyle = shade(team.gk, -0.4);
    roundRect(ctx, x + 1, y + 2, w, h, 3); ctx.fill();
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, shade(team.gk, 0.25)); g.addColorStop(1, shade(team.gk, -0.12));
    ctx.fillStyle = g; roundRect(ctx, x, y, w, h, 3); ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.stroke();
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
    shade: shade, lum: lum, drawField: drawField, drawButton: drawButton, drawKeeper: drawKeeper,
    drawBall: drawBall, drawAim: drawAim, roundRect: roundRect
  };
})();
