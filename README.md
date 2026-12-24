# Futebol de Botão

Jogo de futebol de botão 11 contra 11 para o navegador (PC e celular). É HTML, CSS e JavaScript puro, sem etapa de compilação e sem dependências.

## Jogar no computador
Dê dois cliques em `index.html`.

## Publicar na Vercel
1. No GitHub, crie um repositório novo (ex.: `futebol-de-botao`).
2. Clique em **Add file > Upload files** e arraste **o conteúdo desta pasta**: `index.html`, `vercel.json`, `manifest.json`, `sw.js`, os arquivos de imagem e as pastas `css` e `js`. O `index.html` precisa ficar na raiz do repositório.
3. Na Vercel: **Add New... > Project**, importe o repositório e deixe o **Framework Preset** como **Other**. Não precisa de Build Command nem de variáveis de ambiente.
4. Clique em **Deploy**. Pronto: o jogo abre no endereço `https://<nome>.vercel.app`.

## Estrutura
- `index.html`: telas (menu, HUD, pausa, fim de jogo)
- `css/style.css`: visual
- `js/teams.js`: times (Brasil e Europa) e formações
- `js/physics.js`: física 2D (botões, bola, goleiros, tabelas, traves)
- `js/render.js`: desenho do campo, botões, goleiro, bola e mira
- `js/audio.js`: sons sintetizados (Web Audio API)
- `js/bateria.js`: bateria da torcida (surdo, caixa ou completa)
- `js/tatica.js`: prancheta de formações e tática personalizada
- `sw.js`, `manifest.json` e `js/app.js`: app instalável e uso sem internet (arquivo novo no jogo entra também na lista do `sw.js`)
- `js/tecnico.js`: cadastro do técnico, avatares, troféus e estatísticas (salvos no aparelho)
- `js/ai.js`: IA (simula jogadas e escolhe a melhor; 4 níveis)
- `js/game.js`: regras, turnos, Prepare-se, controles e laço do jogo
- `js/menu.js`: menu inicial
