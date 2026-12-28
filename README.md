<div align="center">

<img src="docs/banner.jpg" alt="Futebol de Botão: puxa, mira, solta... é gol!" width="100%">

<br><br>

<a href="https://futebolbotao.vercel.app/"><img src="docs/jogar.png" alt="Jogar agora" width="340"></a>

**[futebolbotao.vercel.app](https://futebolbotao.vercel.app/)**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript_puro-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

![App instalável](https://img.shields.io/badge/📲_app-Android_e_iPhone-2ff3ff?style=flat-square&labelColor=06101f)
![Sem internet](https://img.shields.io/badge/✈️_joga-sem_internet-5be37d?style=flat-square&labelColor=06101f)
![Dependências](https://img.shields.io/badge/📦_dependências-zero-ff8a1f?style=flat-square&labelColor=06101f)
![Times](https://img.shields.io/badge/👕_times-90-ffe14d?style=flat-square&labelColor=06101f)

### O futebol de botão da infância, agora no celular e no computador.

**11 contra 11, regra dos 3 toques, torcida na arquibancada e bateria tocando.**

</div>

<br>

<img src="docs/partida.jpg" alt="Lance de ataque: um botão sendo puxado como estilingue em direção à bola" width="100%">

## ⚽ Como se joga

Puxe o botão para trás, como um estilingue, mire e solte. Quanto mais puxar, mais forte. Seu time tem **até 3 toques** seguidos na bola e, antes de chutar a gol, precisa avisar: **Prepare-se!** O adversário ganha 10 segundos para posicionar o goleiro.

```mermaid
flowchart TD
    A([👆 Puxa e solta]) --> B{Tocou<br>na bola?}
    B -- Não --> T([🔁 Vez do adversário])
    B -- "Bateu antes<br>no adversário" --> F([🟨 Falta])
    B -- Sim --> C{Já foram<br>3 toques?}
    C -- Sim --> T
    C -- Não --> D{Vai chutar<br>a gol?}
    D -- Não --> A
    D -- Sim --> P([📣 Prepare-se!]) --> G([🧤 Goleiro em 10 s]) --> S([🚀 Chute])
    style A fill:#17c2f2,color:#03203a
    style P fill:#ff8a1f,color:#2a0f00
    style S fill:#5be37d,color:#04270f
    style F fill:#ffe14d,color:#2a1a00
    style T fill:#c8102e,color:#ffffff
```

> [!TIP]
> Quando a mira fica **vermelha**, o toque sai 20% mais forte. Puxando mais um pouco, ela pisca no **vermelho extremo**: 50% mais forte!

## ✨ O que tem no jogo

| | |
|---|---|
| 🎯 **Jogadas** | Bola alta por cima da marcação, peteleco para botão colado na madeira e goleiro que gira na diagonal |
| 📏 **Regras de verdade** | Falta, pênalti, barreira, lateral, escanteio, tiro de meta, prorrogação e disputa de pênaltis |
| 🤖 **Computador que pensa** | Simula as jogadas antes de escolher, em 4 níveis: Fácil, Médio, Difícil e Muito difícil |
| 👥 **Dois jogadores** | Desafie alguém no mesmo aparelho |
| 📋 **Prancheta** | Cinco formações prontas ou a sua, arrastando os jogadores, até no meio da partida |
| 🥁 **Bateria da torcida** | Surdo, caixa ou completa, com sons criados pelo próprio jogo |
| 🎨 **Dois temas** | Futurista, com luz neon, ou clássico, com moldura de madeira |

<table>
  <tr>
    <td width="50%"><img src="docs/gol.jpg" alt="Comemoração de gol no tema futurista"></td>
    <td width="50%"><img src="docs/classico.jpg" alt="Campo no tema clássico, com moldura de madeira"></td>
  </tr>
  <tr>
    <td align="center"><b>🌃 Futurista</b></td>
    <td align="center"><b>🪵 Clássico</b></td>
  </tr>
</table>

## 🏆 Do Brasileirão ao Mundial

<img src="docs/tacas.jpg" alt="As taças do Brasileirão, da Copa do Brasil, da Libertadores e do Mundial" width="100%">

Um torneio abre a porta do outro, e o progresso fica salvo:

```mermaid
flowchart LR
    BR([🇧🇷 Brasileirão]) -- 3 primeiros --> LI([🏆 Libertadores])
    CB([🥇 Copa do Brasil]) -- finalistas --> LI
    LI -- campeão --> MU([🌎 Mundial de Clubes])
    style BR fill:#1f9e45,color:#ffffff
    style CB fill:#1572b6,color:#ffffff
    style LI fill:#ffe14d,color:#2a1a00
    style MU fill:#2ff3ff,color:#03203a
```

A taça muda de cor conforme a dificuldade. Vale a **mais fácil** usada no torneio, então não adianta baixar o nível só na final. 😏

| 🟤 Bronze | ⚪ Prata | 🟡 Ouro | 💎 Diamante |
|:---:|:---:|:---:|:---:|
| Fácil | Médio | Difícil | Muito difícil |

## 🧢 Escolha o seu técnico

<img src="docs/tecnicos.jpg" alt="Os 12 desenhos de técnico: seis pessoas e seis animais" width="100%">

São 12 personagens, com a roupa nas cores do seu time. O técnico aparece no placar, comemora os gols e guarda as conquistas na **sala de troféus**, com estatísticas de cada time.

<table>
  <tr>
    <td width="66%"><img src="docs/trofeus.jpg" alt="Sala de troféus com as taças conquistadas"></td>
    <td width="34%"><img src="docs/tatica.jpg" alt="Prancheta de tática com os jogadores posicionados"></td>
  </tr>
  <tr>
    <td align="center"><b>🏆 Sala de troféus</b></td>
    <td align="center"><b>📋 Prancheta</b></td>
  </tr>
</table>

<sub>Telas reais do jogo, com conquistas de exemplo.</sub>

## 📲 Instale no celular

<img src="docs/celular-jogo.jpg" alt="Partida no celular em pé" width="230" align="right">

**Android**
1. Abra [futebolbotao.vercel.app](https://futebolbotao.vercel.app/) no Chrome.
2. Toque em **📲 Instalar o jogo**, no menu.

**iPhone**
1. Abra [futebolbotao.vercel.app](https://futebolbotao.vercel.app/) no Safari.
2. Toque em **Compartilhar**.
3. Escolha **Adicionar à Tela de Início**.

Pronto: tela cheia, ícone próprio e jogo **até sem internet**.

> [!IMPORTANT]
> Técnico, troféus e torneios ficam salvos no aparelho. Para trocar de celular ou fazer um backup, abra **Meu técnico** e toque em **📤 Levar para outro aparelho**.

<br clear="right">

## ⌨️ Atalhos no computador

| Tecla | O que faz |
|:---:|---|
| <kbd>A</kbd> | Bola alta |
| <kbd>P</kbd> | Peteleco |
| <kbd>G</kbd> | Girar o goleiro |
| <kbd>V</kbd> | Campo automático, horizontal ou vertical |
| <kbd>F</kbd> | Tela cheia |
| <kbd>Esc</kbd> | Pausar |

## 🛠️ Para quem gosta de código

Sem framework, sem compilação e sem biblioteca. A física, os desenhos, a inteligência do computador e até o som do surdo foram feitos em JavaScript puro.

**Rodar no computador:** baixe a pasta e dê dois cliques em `index.html`.

<details>
<summary><b>📁 Estrutura do projeto</b></summary>
<br>

| Arquivo | Função |
|---|---|
| `index.html` | Telas: menu, partida, pausa e fim de jogo |
| `css/style.css` | Visual base e tema clássico |
| `css/futuro.css` | Tema futurista |
| `js/teams.js` | Times, cores, camisa reserva e formações |
| `js/physics.js` | Física: botões, bola, goleiros, tabelas e traves |
| `js/ai.js` | Computador: simula jogadas e escolhe a melhor |
| `js/game.js` | Regras, turnos, Prepare-se e controles |
| `js/comp.js` | Brasileirão, Copa do Brasil, Libertadores e Mundial |
| `js/tecnico.js` | Técnico, troféus, estatísticas e troca de aparelho |
| `js/tatica.js` | Prancheta e formação personalizada |
| `js/audio.js` e `js/bateria.js` | Efeitos e bateria, criados com Web Audio |
| `js/render.js` e `js/render-classico.js` | Desenho do campo em cada tema |
| `js/tema.js` | Troca de tema |
| `js/menu.js` e `js/main.js` | Menu e início do jogo |
| `js/versao.js` | Número da versão e novidades |
| `js/cafe.js` e `pix-qr.svg` | Cafezinho do Craque (Pix) |
| `js/app.js`, `sw.js` e `manifest.json` | App instalável e uso sem internet |
| `docs/` | Imagens deste README |

Arquivo novo no jogo também precisa entrar na lista do `sw.js`, para funcionar sem internet.

</details>

<details>
<summary><b>🚀 Publicar a sua cópia na Vercel</b></summary>
<br>

1. Crie um repositório no GitHub e envie o conteúdo desta pasta, com o `index.html` na raiz.
2. Na Vercel, clique em **Add New... > Project** e importe o repositório.
3. Em **Framework Preset**, escolha **Other**. Não precisa de Build Command nem de variáveis de ambiente.
4. Clique em **Deploy**.

</details>

---

<div align="center">

### ☕ Cafezinho do Craque

Gostou do jogo? Pague um café por Pix, com o valor que quiser.

<img src="pix-qr.svg" width="200" alt="QR Code do Pix">

**Pix Copia e Cola:**

</div>

```text
00020126580014br.gov.bcb.pix01361d489809-2c6d-4cfd-b345-2b5568af098e5204000053039865802BR5925LUIZ ROGERIO P DOS SANTOS6014CRUZ DAS ALMAS62070503***6304EE59
```

<div align="center">

**Feito para matar a saudade da mesa de botão.** 💚

<sub>Projeto de fã, só para diversão. Os times aparecem apenas com cores e iniciais, sem escudos oficiais e sem vínculo com clubes ou federações.</sub>

</div>
