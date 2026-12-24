/* App instalável: funcionamento sem internet e convite para instalar (Android/PC pelo navegador; iPhone com o passo a passo) */
window.FB = window.FB || {};
FB.App = (function () {
  var $ = function (id) { return document.getElementById(id); }, pedido = null;
  var noSite = /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname);   // não vale no arquivo aberto no computador
  var instalado = navigator.standalone === true || ['standalone', 'fullscreen'].some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches && !document.fullscreenElement; });
  var iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var dispensado = false;
  try { dispensado = localStorage.getItem('fb-instalar') === 'nao'; } catch (e) { }

  function mostrar() { $('instalar').classList.toggle('hidden', !noSite || instalado || dispensado || !(pedido || iphone)); }
  function passos() {
    var d = document.createElement('div'); d.className = 'modal'; d.id = 'passos';
    d.innerHTML = '<div class="card"><h2>Instalar no iPhone</h2><ol><li>Abra este site no <b>Safari</b> (se você veio pelo WhatsApp ou Instagram, copie o link e abra lá).</li>' +
      '<li>Toque em <b>Compartilhar</b>, o quadrado com a seta para cima. Se ele não aparecer, toque antes nos três pontinhos.</li><li>Escolha <b>Adicionar à Tela de Início</b> e confirme em <b>Adicionar</b>.</li></ol>' +
      '<p class="cd-nota">Já tem técnico aqui? O app instalado começa vazio. Antes, toque em "Meu técnico" e em "Levar para outro aparelho" para copiar o código; depois cole no app.</p>' +
      '<button class="big">Entendi</button></div>';
    d.querySelector('button').onclick = function () { d.remove(); };
    document.body.appendChild(d);
  }

  $('btnInstalar').onclick = function () {
    if (!pedido) return passos();
    var p = pedido; pedido = null;
    p.prompt();
    p.userChoice.then(mostrar, mostrar);
  };
  $('btnInstalarNao').onclick = function () { dispensado = true; try { localStorage.setItem('fb-instalar', 'nao'); } catch (e) { } mostrar(); };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); pedido = e; mostrar(); });
  window.addEventListener('appinstalled', function () { instalado = true; mostrar(); });
  mostrar();

  if (noSite && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () { });   // sem isso o jogo só não abre offline
  }
  // pede ao navegador para não apagar os troféus quando faltar espaço
  function guardarDados() { try { if (noSite && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { }); } catch (e) { } }
  return { guardarDados: guardarDados };
})();
