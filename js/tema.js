/* Tema do jogo: 'futuro' (padrão) ou 'classico'. A escolha fica salva neste aparelho. */
window.FB = window.FB || {};
FB.Tema = (function () {
  var FUTURO = Object.assign({}, FB.R), atual = 'futuro';
  function $(id) { return document.getElementById(id); }
  function aplicar(t) {
    atual = t === 'classico' ? 'classico' : 'futuro';
    Object.assign(FB.R, atual === 'classico' ? FB.R_CLASSICO : FUTURO);
    $('cssFuturo').disabled = atual === 'classico';
    document.querySelector('meta[name="theme-color"]').content = atual === 'classico' ? '#0b2512' : '#06101f';
    $('btnTema').textContent = '🎨 Tema: ' + (atual === 'classico' ? 'clássico' : 'futurista');
  }
  function escolher(t) {
    aplicar(t);
    try { localStorage.setItem('fb-tema', atual); } catch (e) { }
    if (FB.Game && FB.Game.redraw) FB.Game.redraw();   // no meio da partida, troca na hora
  }
  var salvo = null;
  try { salvo = localStorage.getItem('fb-tema'); } catch (e) { }
  aplicar(salvo);
  return { get: function () { return atual; }, escolher: escolher, trocar: function () { escolher(atual === 'classico' ? 'futuro' : 'classico'); } };
})();
