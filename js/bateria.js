/* Bateria da torcida: surdo, caixa ou completa (surdo + caixa + repique). Sons calculados aqui, sem arquivo de áudio. */
window.FB = window.FB || {};
FB.Bateria = (function () {
  var OPC = [['total', 'Completa'], ['surdo', 'Só surdo'], ['caixa', 'Só caixa'], ['off', 'Desligada']];
  var modo = 'total', tocando = false, timer = null, passo = 0, prox = 0, sons = null, saida = null;
  var PASSO = 60 / 104 / 4;   // semicolcheia a 104 batidas por minuto
  try { var s = localStorage.getItem('fb-bateria'); if (OPC.some(function (o) { return o[0] === s; })) modo = s; } catch (e) { }

  // compassos de 16 passos: 3 de levada e 1 de virada ("tum, tum, tum-tum-tum")
  var SURDO = [{ 0: 0.55, 4: 1, 8: 0.55, 12: 1, 14: 0.45 }, { 0: 1, 4: 1, 8: 1, 10: 1, 12: 1 }];
  var CAIXA = [[1, .25, .3, .8, .25, .3, .8, .25, .3, .25, .9, .25, .8, .25, .3, .4], [1, 0, .2, .2, 1, 0, .2, .2, 1, 0, 1, 0, 1, .3, .5, .7]];
  var REPIQUE = [{ 2: .5, 3: .7, 6: .8, 11: .5, 14: .8 }, { 0: .8, 4: .8, 8: .8, 10: .8, 12: 1 }];

  function som(ac, dur, f) {
    var n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = f(i / ac.sampleRate) * Math.min(1, (n - i) / 200);
    return b;
  }
  function preparar(ac, master) {
    saida = ac.createGain(); saida.gain.value = 0.3; saida.connect(master);
    var ruido = function () { return Math.random() * 2 - 1; }, ant = 0;
    function grave(f0) { return function (t) { return Math.sin(2 * Math.PI * (f0 * t + 1.6 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 6.5) + ruido() * 0.25 * Math.exp(-t * 90); }; }
    sons = {
      grave: som(ac, 0.6, grave(62)), medio: som(ac, 0.45, grave(82)),
      caixa: som(ac, 0.16, function (t) { var r = ruido(), alto = r - ant; ant = r; return alto * 0.45 * Math.exp(-t * 32) + Math.sin(2 * Math.PI * 205 * t) * 0.35 * Math.exp(-t * 45); }),
      repique: som(ac, 0.14, function (t) { return Math.sin(2 * Math.PI * (390 * t + 0.6 * (1 - Math.exp(-t * 60)))) * 0.6 * Math.exp(-t * 34) + ruido() * 0.15 * Math.exp(-t * 80); })
    };
  }
  function bate(ac, buf, vol, t) {
    if (!vol) return;
    var s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(saida); s.start(t);
  }
  function agenda() {
    var a = FB.Sound.audio();
    if (!a || a.ac.state !== 'running' || modo === 'off' || !FB.Sound.isOn() || document.hidden) return;
    var ac = a.ac;
    if (!sons) preparar(ac, a.master);
    if (prox < ac.currentTime) prox = ac.currentTime + 0.05;   // começou agora ou voltou de outra aba
    while (prox < ac.currentTime + 0.25) {
      var c = Math.floor(passo / 16) % 4 === 3 ? 1 : 0, p = passo % 16, v;
      if (modo !== 'caixa' && (v = SURDO[c][p])) bate(ac, v > 0.7 ? sons.grave : sons.medio, v, prox);
      if (modo !== 'surdo') bate(ac, sons.caixa, CAIXA[c][p] * 0.55, prox);
      if (modo === 'total' && (v = REPIQUE[c][p])) bate(ac, sons.repique, v * 0.5, prox);
      passo++; prox += PASSO;
    }
  }
  function tocar() { if (tocando) return; tocando = true; passo = 0; prox = 0; timer = setInterval(agenda, 80); }
  function parar() { tocando = false; clearInterval(timer); }
  function escolher(m) { modo = m; passo = 0; try { localStorage.setItem('fb-bateria', m); } catch (e) { } }
  function rotulo() { return '🥁 Bateria: ' + OPC.filter(function (o) { return o[0] === modo; })[0][1].toLowerCase(); }
  function trocar() { var i = OPC.map(function (o) { return o[0]; }).indexOf(modo); escolher(OPC[(i + 1) % OPC.length][0]); }
  return { get: function () { return modo; }, tocando: function () { return tocando; }, passo: function () { return passo; }, tocar: tocar, parar: parar, escolher: escolher, trocar: trocar, rotulo: rotulo };
})();
