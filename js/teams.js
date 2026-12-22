/* Catálogo de times e formações táticas */
window.FB = window.FB || {};
(function () {
  // pat: solid | stripes | tri | hoops | sash | band | hband | ring | halves
  // colors[0] = cor principal; txt = cor das iniciais; gk = cor do bloco do goleiro
  function T(name, short, colors, pat, txt, gk) {
    return { name: name, short: short, colors: colors, pat: pat, txt: txt || '#ffffff', gk: gk || '#f4f4f4' };
  }

  function A(from, pot, t, pre) { t.from = from; t.pot = pot; t.pre = !!pre; return t; }

  FB.TEAMS = {
    // Série A 2027 (20 clubes): rebaixados em 2026 Botafogo, Internacional, Remo e Chapecoense;
    // promovidos da Série B 2026 Novorizontino, Juventude, Vila Nova e Fortaleza.
    brasil: [
      T('Flamengo', 'FLA', ['#c8102e', '#111111'], 'hoops'),
      T('Palmeiras', 'PAL', ['#006437', '#ffffff'], 'solid'),
      T('Corinthians', 'COR', ['#f2f2f2', '#111111'], 'solid', '#111111', '#222222'),
      T('São Paulo', 'SAO', ['#f2f2f2', '#d50000', '#111111'], 'hband', '#111111'),
      T('Grêmio', 'GRE', ['#0d80bf', '#111111', '#ffffff'], 'tri'),
      T('Cruzeiro', 'CRU', ['#1a3d9c', '#ffffff'], 'solid'),
      T('Atlético-MG', 'CAM', ['#111111', '#f2f2f2'], 'stripes'),
      T('Fluminense', 'FLU', ['#7a1f3d', '#0b6b3a', '#ffffff'], 'tri'),
      T('Vasco', 'VAS', ['#111111', '#f2f2f2'], 'sash'),
      T('Bahia', 'BAH', ['#f2f2f2', '#0050a0', '#d50000'], 'hband', '#0050a0'),
      T('Santos', 'SAN', ['#f2f2f2', '#111111'], 'ring', '#111111', '#222222'),
      T('Athletico-PR', 'CAP', ['#c8102e', '#111111'], 'stripes'),
      T('Bragantino', 'RBB', ['#f2f2f2', '#d50032'], 'ring', '#d50032', '#d50032'),
      T('Coritiba', 'CFC', ['#f2f2f2', '#00543c'], 'hoops', '#00543c', '#00543c'),
      T('Mirassol', 'MIR', ['#ffd400', '#00843d'], 'solid', '#00843d', '#00843d'),
      T('Vitória', 'VIT', ['#c8102e', '#111111'], 'hoops', '#ffffff', '#111111'),
      T('Novorizontino', 'NOV', ['#ffd400', '#111111'], 'band', '#111111', '#111111'),
      T('Juventude', 'JUV', ['#007a3d', '#ffffff'], 'stripes'),
      T('Vila Nova', 'VNO', ['#d50000', '#ffffff'], 'ring'),
      T('Fortaleza', 'FOR', ['#0050a0', '#d50000', '#ffffff'], 'hband')
    ],
    // Outros clubes brasileiros (amistosos e fases anteriores da Copa do Brasil na simulação)
    outros: [
      T('Botafogo', 'BOT', ['#111111', '#f2f2f2'], 'stripes', '#ffffff', '#ffd400'),
      T('Internacional', 'INT', ['#d50000', '#ffffff'], 'solid'),
      T('Ceará', 'CEA', ['#111111', '#f2f2f2'], 'stripes'),
      T('Sport', 'SPT', ['#c8102e', '#111111'], 'hoops', '#ffd400'),
      T('Goiás', 'GOI', ['#006b3f', '#ffffff'], 'solid'),
      T('Criciúma', 'CRI', ['#ffd400', '#111111'], 'stripes', '#111111'),
      T('Atlético-GO', 'ACG', ['#c8102e', '#111111'], 'halves'),
      T('América-MG', 'AME', ['#007a3d', '#111111'], 'band'),
      T('Remo', 'REM', ['#0a2a66', '#ffffff'], 'solid'),
      T('Chapecoense', 'CHA', ['#00843d', '#ffffff'], 'solid'),
      T('Avaí', 'AVA', ['#0050a0', '#ffffff'], 'stripes'),
      T('Paysandu', 'PAY', ['#5bb7e6', '#ffffff'], 'stripes', '#0a2a66')
    ],
    europa: [
      T('Real Madrid', 'RMA', ['#f4f4f4', '#c9a227'], 'ring', '#1b2a6b', '#1b2a6b'),
      T('Barcelona', 'BAR', ['#a50044', '#004d98'], 'stripes', '#ffd400'),
      T('Manchester City', 'MCI', ['#6cabdd', '#ffffff'], 'solid', '#0b2a4a'),
      T('Liverpool', 'LIV', ['#c8102e', '#ffffff'], 'solid'),
      T('Bayern de Munique', 'BAY', ['#dc052d', '#ffffff'], 'halves'),
      T('PSG', 'PSG', ['#004170', '#da291c', '#ffffff'], 'band'),
      T('Arsenal', 'ARS', ['#ef0107', '#ffffff'], 'ring'),
      T('Inter de Milão', 'INT', ['#0068a8', '#111111'], 'stripes'),
      T('Milan', 'MIL', ['#fb090b', '#111111'], 'stripes'),
      T('Juventus', 'JUV', ['#f2f2f2', '#111111'], 'stripes', '#ffd400', '#ffd400'),
      T('Chelsea', 'CHE', ['#034694', '#ffffff'], 'solid'),
      T('Manchester United', 'MUN', ['#da291c', '#111111'], 'solid'),
      T('Atlético de Madrid', 'ATM', ['#cb3524', '#ffffff', '#262f61'], 'stripes'),
      T('Borussia Dortmund', 'BVB', ['#fde100', '#111111'], 'solid', '#111111'),
      T('Benfica', 'BEN', ['#e3001b', '#ffffff'], 'solid'),
      T('Porto', 'POR', ['#00428c', '#ffffff'], 'stripes'),
      T('Ajax', 'AJA', ['#f2f2f2', '#d2122e'], 'band', '#111111')
    ],
    // Libertadores 2027: classificados de fora do Brasil (pot = pote aproximado; pre = vaga da fase preliminar, simulada)
    america: [
      A('ARG', 1, T('Boca Juniors', 'BOC', ['#003f8a', '#ffd400'], 'band', '#ffffff')),
      A('ARG', 1, T('River Plate', 'RIV', ['#f4f4f4', '#d50000'], 'sash', '#111111', '#222222')),
      A('URU', 1, T('Peñarol', 'PEN', ['#ffd400', '#111111'], 'stripes', '#ffffff', '#111111')),
      A('PAR', 1, T('Olimpia', 'OLI', ['#f4f4f4', '#111111'], 'band', '#ffffff', '#222222')),
      A('EQU', 1, T('Independiente del Valle', 'IDV', ['#111111', '#0a4fa3'], 'stripes')),
      A('CHI', 2, T('Colo-Colo', 'COL', ['#f4f4f4', '#111111'], 'solid', '#111111', '#222222')),
      A('CHI', 2, T('Universidad de Chile', 'UCH', ['#0a3a8c', '#d50000'], 'solid')),
      A('COL', 2, T('Junior Barranquilla', 'JUN', ['#d50000', '#f4f4f4', '#0a3a8c'], 'stripes')),
      A('BOL', 2, T('Bolívar', 'BOL', ['#6cb8e6', '#ffffff'], 'solid', '#0a2a66')),
      A('PER', 2, T('Alianza Lima', 'ALI', ['#0a2a66', '#ffffff'], 'stripes')),
      A('ARG', 2, T('Rosario Central', 'ROS', ['#0a3a8c', '#ffd400'], 'stripes')),
      A('ARG', 3, T('Argentinos Juniors', 'ARJ', ['#d50000', '#ffffff'], 'sash')),
      A('PER', 3, T('Universitario', 'UNI', ['#f3e6c0', '#8a1c2b'], 'solid', '#8a1c2b', '#8a1c2b')),
      A('COL', 3, T('Santa Fe', 'SFE', ['#d50000', '#ffffff'], 'hband')),
      A('BOL', 3, T('Always Ready', 'ALW', ['#f4f4f4', '#d50000'], 'sash', '#111111', '#d50000')),
      A('PAR', 3, T('Nacional (PAR)', 'NAP', ['#f4f4f4', '#0a3a8c', '#d50000'], 'hband', '#0a3a8c', '#0a3a8c')),
      A('ARG', 3, T('Belgrano', 'BEL', ['#6cb8e6', '#111111'], 'solid', '#111111')),
      A('ARG', 3, T('Platense', 'PLA', ['#f4f4f4', '#5a3317'], 'band', '#ffffff', '#5a3317')),
      A('URU', 3, T('Liverpool (URU)', 'LIV', ['#111111', '#0a4fa3'], 'halves')),
      A('EQU', 4, T('Macará', 'MAC', ['#6cb8e6', '#ffffff'], 'stripes', '#0a2a66')),
      A('VEN', 4, T('Carabobo', 'CAR', ['#7a1428', '#ffffff'], 'solid')),
      A('VEN', 4, T('Metropolitanos', 'MET', ['#5b2a86', '#ffffff'], 'solid')),
      A('URU', 4, T('Nacional (URU)', 'NAC', ['#f4f4f4', '#0a3a8c', '#d50000'], 'ring', '#0a3a8c', '#d50000'), 1),
      A('COL', 4, T('Atlético Nacional', 'ATN', ['#00843d', '#f4f4f4'], 'stripes'), 1),
      A('PAR', 4, T('Libertad', 'LIB', ['#111111', '#f4f4f4'], 'stripes'), 1),
      A('ARG', 4, T('Independiente Rivadavia', 'IRI', ['#0a3a8c', '#ffffff'], 'solid'), 1),
      A('VEN', 4, T('Deportivo Táchira', 'TAC', ['#ffd400', '#111111'], 'halves', '#ffffff', '#111111'), 1)
    ],
    // Mundial de Clubes: clubes das outras confederações (os que jogaram a edição de 2025)
    mundo: [
      A('ASI', 3, T('Al-Hilal', 'HIL', ['#0a4fa3', '#ffffff'], 'solid')),
      A('ASI', 3, T('Urawa Reds', 'URA', ['#d50000', '#111111'], 'solid')),
      A('NOR', 3, T('Monterrey', 'MTY', ['#0a2a66', '#ffffff'], 'stripes')),
      A('NOR', 3, T('Pachuca', 'PAC', ['#0a3a8c', '#f4f4f4'], 'halves')),
      A('AFR', 3, T('Al Ahly', 'AHL', ['#d50000', '#ffffff'], 'solid')),
      A('AFR', 3, T('Wydad', 'WYD', ['#d50000', '#ffffff'], 'ring')),
      A('NOR', 4, T('Inter Miami', 'MIA', ['#f5b5c8', '#111111'], 'solid', '#111111', '#111111')),
      A('NOR', 4, T('Seattle Sounders', 'SEA', ['#4f9b2f', '#0a3a5c'], 'solid')),
      A('NOR', 4, T('Los Angeles FC', 'LAF', ['#111111', '#c9a227'], 'solid', '#c9a227')),
      A('ASI', 4, T('Al Ain', 'AIN', ['#5b2a86', '#ffffff'], 'solid')),
      A('ASI', 4, T('Ulsan', 'ULS', ['#0a4fa3', '#ffd400'], 'stripes')),
      A('AFR', 4, T('Espérance', 'EST', ['#d50000', '#ffd400'], 'stripes')),
      A('AFR', 4, T('Mamelodi Sundowns', 'SUN', ['#ffd400', '#0a4fa3'], 'solid', '#0a4fa3', '#0a4fa3')),
      A('OCE', 4, T('Auckland City', 'AUC', ['#0a2a66', '#f4f4f4'], 'band'))
    ]
  };

  // Posições em fração: x = profundidade a partir do próprio gol (1 = linha do meio), y = largura (0..1)
  FB.FORMATIONS = {
    '4-4-2': [[.22, .14], [.2, .38], [.2, .62], [.22, .86], [.5, .14], [.48, .38], [.48, .62], [.5, .86], [.76, .38], [.76, .62]],
    '4-3-3': [[.22, .14], [.2, .38], [.2, .62], [.22, .86], [.48, .25], [.45, .5], [.48, .75], [.75, .18], [.77, .5], [.75, .82]],
    '3-5-2': [[.2, .25], [.18, .5], [.2, .75], [.46, .08], [.45, .3], [.42, .5], [.45, .7], [.46, .92], [.76, .38], [.76, .62]],
    '4-2-3-1': [[.22, .14], [.2, .38], [.2, .62], [.22, .86], [.4, .38], [.4, .62], [.6, .18], [.62, .5], [.6, .82], [.77, .5]],
    '5-3-2': [[.24, .08], [.2, .28], [.18, .5], [.2, .72], [.24, .92], [.48, .25], [.46, .5], [.48, .75], [.76, .38], [.76, .62]]
  };

  FB.teamById = function (cat, idx) {
    var list = FB.TEAMS[cat] || FB.TEAMS.brasil;
    return list[idx] || list[0];
  };

  /* ---------- camisa reserva: visitante troca de cor quando os dois times são parecidos ---------- */
  // quanto cada cor aparece no botão, conforme o desenho
  var SHARE = {
    solid: [1], ring: [0.8, 0.2], stripes: [0.55, 0.45], hoops: [0.55, 0.45], halves: [0.5, 0.5],
    tri: [0.34, 0.33, 0.33], sash: [0.65, 0.35], band: [0.65, 0.35], hband: [0.7, 0.15, 0.15]
  };
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  // cor no espaço Lab: a distância entre duas cores fica parecida com o que o olho percebe
  function lab(c) {
    var v = c.map(function (x) { x /= 255; return x > 0.04045 ? Math.pow((x + 0.055) / 1.055, 2.4) : x / 12.92; });
    var f = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    var x = f((v[0] * 0.4124 + v[1] * 0.3576 + v[2] * 0.1805) / 0.95047);
    var y = f(v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722);
    var z = f((v[0] * 0.0193 + v[1] * 0.1192 + v[2] * 0.9505) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  function gap(a, b) { var p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
  function mix(t) {
    var s = SHARE[t.pat] || [1], o = [0, 0, 0], tot = 0;
    s.forEach(function (w, i) { var c = t.colors[i]; if (!c) return; rgb(c).forEach(function (v, k) { o[k] += v * w; }); tot += w; });
    return o.map(function (v) { return v / tot; });
  }
  var NEAR = 38;   // abaixo disso as cores confundem no campo
  FB.kitClash = function (a, b) {
    var m = rgb(b.colors[0]);
    if (gap(rgb(a.colors[0]), m) < NEAR) return true;
    // listrados: a cor do visitante também aparece no mandante e, de longe, os dois ficam iguais
    return a.colors.some(function (c) { return gap(rgb(c), m) < NEAR; }) && gap(mix(a), mix(b)) < 18;
  };
  // devolve o visitante já com a camisa certa (a própria, se não confundir com a do mandante)
  FB.awayKit = function (home, away) {
    if (!home || !away || !FB.kitClash(home, away)) return away;
    var hs = SHARE[home.pat] || [1], best = null, bv = -1;
    // primeiro as outras cores do próprio clube; depois branco e preto; amarelo só em último caso
    var opts = away.colors.slice(1).map(function (c) { return [c, 30]; }).concat([['#f4f4f4', 10], ['#161616', 0], ['#ffd400', -60]]);
    opts.forEach(function (o) {
      var c = rgb(o[0]), d = Math.min(gap(c, rgb(home.colors[0])), gap(c, mix(home)));
      if (d < NEAR) return;
      // cor que também aparece bastante no mandante vale menos
      home.colors.forEach(function (hc, i) { if (i && (hs[i] || 0) >= 0.3 && gap(c, rgb(hc)) < NEAR) d -= 35; });
      var v = Math.min(d, 80) + o[1];
      if (v > bv || best === null) { bv = v; best = o[0]; }
    });
    if (!best) return away;
    // detalhe (aro) e iniciais na cor principal do clube, se der leitura; senão preto ou branco
    var base = rgb(best), trim = away.colors.filter(function (c) { return gap(rgb(c), base) > 45; })[0] || (lab(base)[0] > 55 ? '#111111' : '#ffffff');
    return Object.assign({}, away, { colors: [best, trim], pat: 'ring', txt: trim, alt: true });
  };
  // [time 0, time 1] prontos para o jogo; home: 0 ou 1 = mandante (campo neutro: o time 0 fica com a principal)
  FB.matchKits = function (t0, t1, home) {
    return home === 1 ? [FB.awayKit(t1, t0), t1] : [t0, FB.awayKit(t0, t1)];
  };
})();
