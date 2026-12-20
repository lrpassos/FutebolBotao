/* Catálogo de times e formações táticas */
window.FB = window.FB || {};
(function () {
  // pat: solid | stripes | tri | hoops | sash | band | hband | ring | halves
  // colors[0] = cor principal; txt = cor das iniciais; gk = cor do bloco do goleiro
  function T(name, short, colors, pat, txt, gk) {
    return { name: name, short: short, colors: colors, pat: pat, txt: txt || '#ffffff', gk: gk || '#f4f4f4' };
  }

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
})();
