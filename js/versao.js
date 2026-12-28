/* Versão do jogo. A cada atualização: acrescentar uma linha no COMEÇO da lista (o rodapé mostra a primeira). */
window.FB = window.FB || {};
FB.VERSOES = [
  ['1.25', '28/12/2026', 'Cafezinho do Craque: quem gostou do jogo pode pagar um café por Pix, pelo rodapé do menu.'],
  ['1.24', '28/12/2026', 'Crédito "Desenvolvido junto à Consuti Tecnologia" no rodapé, perto da versão.'],
  ['1.23', '24/12/2026', 'Dá para instalar no celular (Android e iPhone) e jogar sem internet. Técnico, troféus e torneios podem ser levados para outro aparelho.'],
  ['1.22', '23/12/2026', 'Cadastro do técnico com desenho, sala de troféus, estatísticas por time, tática na pausa com formação personalizada e bateria da torcida.'],
  ['1.21', '22/12/2026', 'Dois temas para escolher, futurista ou clássico, no menu e na pausa.'],
  ['1.20', '22/12/2026', 'Número da versão no rodapé, com a lista de novidades, e contador de acessos.'],
  ['1.19', '22/12/2026', 'Chute no vermelho extremo um pouco mais fraco: 50% a mais (era 70%).'],
  ['1.18', '22/12/2026', 'Prepare-se atrás do gol adversário, goleiro que gira em diagonal, chute extremo mais forte, sem travessão e sem "Reiniciar partida".'],
  ['1.17', '22/12/2026', 'Logo nova e visual futurista: botões com anel de luz, moldura iluminada e rastro na bola.'],
  ['1.16', '22/12/2026', 'Goleiro um pouco maior, Prepare-se no meio da tela e travessão (que saiu na 1.18).'],
  ['1.15', '22/12/2026', 'Celular: botões e placar sem cortar. Barreira só quando a falta é no campo de ataque.'],
  ['1.14', '22/12/2026', 'Libertadores, Mundial de Clubes, camisa reserva, IA mais inteligente e falta direta para o gol.'],
  ['1.1 a 1.13', '19 e 20/12/2026', 'Criação do jogo: 3 toques, faltas, pênalti, lateral e escanteio, bola alta, peteleco, barreira, juiz, torcida, Brasileirão e Copa do Brasil.']
];
FB.VERSAO = FB.VERSOES[0][0];
(function () {
  document.getElementById('verNum').textContent = 'Versão ' + FB.VERSAO + ' · ' + FB.VERSOES[0][1];
  var ul = document.getElementById('verList');
  FB.VERSOES.forEach(function (v) {
    var li = document.createElement('li'), b = document.createElement('b');
    b.textContent = v[0] + ' (' + v[1] + '): ';
    li.appendChild(b); li.appendChild(document.createTextNode(v[2]));
    ul.appendChild(li);
  });
})();
