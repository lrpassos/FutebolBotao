/* Cafezinho do Craque: doação por Pix, só no menu. O QR Code (pix-qr.svg) é este mesmo código; se mudar um, refazer o outro. */
window.FB = window.FB || {};
FB.Cafe = (function () {
  var PIX = '00020126580014br.gov.bcb.pix01361d489809-2c6d-4cfd-b345-2b5568af098e5204000053039865802BR5925LUIZ ROGERIO P DOS SANTOS6014CRUZ DAS ALMAS62070503***6304EE59';
  var XICARA = '<svg class="xicara" viewBox="0 0 64 64" aria-hidden="true"><g class="fumaca" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round">' +
    '<path d="M22 24c-4-4 4-7 0-12"/><path d="M31 24c-4-4 4-7 0-12"/><path d="M40 24c-4-4 4-7 0-12"/></g>' +
    '<g class="corpo"><path d="M48 33h4a6 6 0 0 1 0 13h-6" fill="none" stroke="#fff" stroke-width="4"/><path d="M12 29h38v12a14 14 0 0 1-14 14H26a14 14 0 0 1-14-14z" fill="#fff"/>' +
    '<ellipse cx="31" cy="30" rx="18" ry="4" fill="#6b3a1c"/><circle cx="31" cy="43" r="6" fill="#1f9e45"/><circle cx="31" cy="43" r="2.5" fill="#ffe14d"/></g>' +
    '<path d="M8 59h46" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';

  function abrir() {
    var d = document.createElement('div'); d.className = 'modal'; d.id = 'cafe';
    d.innerHTML = '<div class="card small" role="dialog" aria-modal="true" aria-labelledby="cfTitulo">' + XICARA + '<h2 id="cfTitulo">Cafezinho do Craque</h2>' +
      '<p>Gostou do jogo? Pague um café, com o valor que quiser.</p>' +
      '<img src="pix-qr.svg" alt="QR Code do Pix" width="190" height="190">' +
      '<textarea readonly rows="4" aria-label="Código Pix Copia e Cola"></textarea>' +
      '<button class="big" type="button">Copiar código Pix</button><p class="cf-msg" role="status">No celular, copie o código e cole no app do banco, em Pix Copia e Cola.</p>' +
      '<button class="ghost wide" type="button">Fechar</button></div>';
    document.body.appendChild(d);
    var t = d.querySelector('textarea'), msg = d.querySelector('.cf-msg'), copiar = d.querySelector('.big');
    t.value = PIX;
    function fechar() { document.removeEventListener('keydown', tecla, true); d.remove(); }
    function tecla(e) { e.stopPropagation(); if (e.key === 'Escape') fechar(); }   // sem os atalhos do jogo
    document.addEventListener('keydown', tecla, true);
    d.querySelector('.ghost').onclick = fechar;
    copiar.onclick = function () {
      function certo() { msg.textContent = 'Código copiado! Cole no app do banco, em Pix Copia e Cola. Obrigado! 💚'; }
      function manual() {
        t.focus(); t.select(); t.setSelectionRange(0, t.value.length);
        var foi = false; try { foi = document.execCommand('copy'); } catch (e) { }
        if (foi) certo(); else msg.textContent = 'O navegador não deixou copiar sozinho. Segure no código selecionado e toque em Copiar.';
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(PIX).then(certo, manual); else manual();
    };
    copiar.focus();
  }

  var b = document.getElementById('btnCafe');
  b.innerHTML = XICARA + '<span>Gostou? Pague um cafezinho</span>';
  b.onclick = abrir;
  return { abrir: abrir };
})();
