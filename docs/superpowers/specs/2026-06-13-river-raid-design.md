# Design — River Raid (estilo Atari) no navegador

**Data:** 2026-06-13
**Status:** aprovado pelo usuário (requisitos levantados em sessão de brainstorming)

## 1. Contexto e objetivo

Construir um clone do **River Raid** (Activision, Atari 2600, 1982) que rode
**localmente no navegador**, abrindo direto um `index.html` — sem etapa de build e sem
servidor. Projeto novo (diretório vazio).

Decisões confirmadas:
- **Escopo:** fiel ao clássico — rio com scroll vertical contínuo, gestão de combustível
  (postos), pontes como checkpoints, inimigos variados, game over por colisão ou falta de
  combustível.
- **Tecnologia:** Vanilla JS + Canvas 2D, zero dependências.
- **Visual:** pixel art moderno (sprites desenhados por código via grades de pixels;
  paleta colorida; sem arquivos de imagem externos).
- **Extras (todos):** efeitos sonoros (Web Audio API), placar + recorde persistente
  (localStorage), telas de início/game over, suporte a toque/mobile.

**Critério de sucesso:** abrir `index.html` com duplo-clique e jogar de ponta a ponta
(mover, atirar, abastecer, destruir pontes, morrer e dar respawn, game over com recorde)
tanto no desktop (teclado) quanto no celular (toque).

## 2. Restrição técnica: `file://` sem ES modules

Como o requisito é abrir o arquivo direto (`file://`), **não** usaremos `import`/`export`
(ES modules são bloqueados por CORS em `file://`). O código é dividido em vários `.js`
carregados como **scripts clássicos** (`<script src>`), cada um anexando seu conteúdo ao
namespace global único `window.RR`. Mantém arquivos pequenos e focados e ainda permite
duplo-clique. (Servir com `python3 -m http.server` é opcional, não necessário.)

## 3. Arquitetura e módulos

```
atari-river-raid/
├── index.html        # canvas, HUD, botões de toque; carrega os scripts em ordem
├── styles.css        # layout responsivo; image-rendering: pixelated; escala inteira
├── src/
│   ├── config.js     # RR.config — constantes (dimensões, velocidades, cores, pontos, fuel)
│   ├── input.js      # RR.input — estado unificado de teclado + toque
│   ├── audio.js      # RR.audio — efeitos via Web Audio (tiro, explosão, motor, alerta)
│   ├── sprites.js    # RR.sprites — grades de pixels + helper de desenho
│   ├── world.js      # RR.world — geração procedural do rio, scroll, colisão com margens
│   ├── entities.js   # RR.entities — player, balas, inimigos, postos, pontes, explosões
│   └── game.js       # RR.Game — máquina de estados, loop, spawn, colisão, HUD, persistência
└── README.md         # como jogar e controles
```

Ordem de carregamento: `config → input → audio → sprites → world → entities → game`.
`game.js` faz o bootstrap no `DOMContentLoaded`.

**Responsabilidade de cada módulo (interface clara):**
- `config`: objeto de constantes puras; sem lógica. Consumido por todos.
- `input`: expõe `state` (`left/right/up/down/fire/start`) e flags de borda (`firePressed`);
  registra listeners de teclado e toque. Não conhece o jogo.
- `audio`: expõe `shoot()`, `explosion()`, `setEngine(speed)`, `lowFuel()`, `setMuted(b)`;
  cria o `AudioContext` no primeiro gesto do usuário.
- `sprites`: expõe definições de pixels e `draw(ctx, sprite, x, y, frame)`; sem estado de jogo.
- `world`: expõe `reset()`, `update(scroll)`, `bankAt(yWorld)` (retorna `{left,right,island?}`),
  `collidesTerrain(box)` e `draw(ctx, camera)`. Não conhece entidades.
- `entities`: fábricas + `update`/`draw` de cada tipo; recebem dados do mundo/jogo via parâmetros.
- `game`: orquestra tudo (estado, spawn, colisões, pontuação, fuel, vidas, telas).

## 4. Modelo de coordenadas e câmera

- Resolução lógica do canvas: **192 × 256** (retrato). Os 24 px inferiores são o HUD;
  o playfield útil tem 192 × 232.
- O avião avança ao longo de uma coordenada de mundo `worldY` crescente. A câmera
  acompanha o avião e mostra a janela `[cameraY, cameraY + playfieldH]`; ao avançar, a
  câmera cresce e terreno novo entra pelo topo da tela. As fatias do rio e as entidades
  guardam sua posição em `worldY`; a conversão para a tela é
  `screenY = playfieldH - (worldY - cameraY)`, de modo que pontos mais à frente aparecem
  mais acima.
- O avião fica fixo perto da base do playfield; a sensação de voo vem do scroll do mundo.

## 5. Mecânicas (valores concretos no `config`)

**Avião (player)** — sprite ~16×16, hitbox menor (~12×10).
- ←/→ movem na horizontal (clamp dentro do canvas).
- ↑ acelera / ↓ desacelera a **velocidade de scroll** entre `SCROLL_MIN = 40 px/s` e
  `SCROLL_MAX = 150 px/s` (padrão `SCROLL_BASE = 80`). O tom do motor segue a velocidade.
- Espaço atira: cadência `FIRE_COOLDOWN = 0.25 s`; bala a `BULLET_SPEED = 280 px/s` para cima.
- Morre por: colisão com margem (terra), com inimigo, com ponte não destruída, ou fuel = 0.

**Rio procedural (`world.js`)**
- Lista de fatias verticais (passo `SLICE_H = 4 px`), cada uma com `leftBank`/`rightBank`.
- Largura varia suavemente via passeio aleatório com clamp: `WIDTH_MIN = 56`,
  `WIDTH_MAX = 150`. Em trechos estreitos surgem **ilhas** (um bloco central que divide o
  rio em dois canais) — característica do original.
- Fatias geradas sob demanda no topo conforme o mundo rola; descartadas ao sair pela base.
- Colisão: a hitbox do avião é testada contra `leftBank`/`rightBank`/ilha nas fatias que
  ele ocupa.

**Pontes (checkpoints)** — atravessam todo o rio em intervalos (`BRIDGE_DIST = 1800 px` de
mundo, somando dificuldade). Bloqueiam a passagem; precisam ser **destruídas por tiro**.
Destruir = +500 pts, marca o `lastCheckpointWorldY` (respawn) e incrementa o nível de
dificuldade da próxima seção.

**Combustível** — `FUEL_MAX = 100`; dreno `FUEL_DRAIN = 4/s` (~25 s por tanque). Postos no
rio reabastecem `FUEL_REFILL = 30/s` enquanto o avião passa por cima. Atirar no posto dá
+80 pts e o destrói (não reabastece) — fiel ao original. Aviso (visual piscante + beep)
quando `fuel < FUEL_LOW = 25%`. Fuel = 0 → perde vida.

**Inimigos** (spawn conforme dificuldade) e **pontuação**:
- Navio — move horizontal sobre a água — **30**
- Helicóptero — move horizontal, hélice animada — **60**
- Posto de combustível (se atirado) — **80**
- Jato — rápido — **100**
- Ponte — **500**
- Colidir com qualquer inimigo = perde vida.

**Vidas / respawn / pontuação** — `LIVES_START = 3`. Ao morrer: explosão, decrementa vida,
respawn no `lastCheckpointWorldY` (última ponte cruzada; ou início) com `fuel = FUEL_MAX`.
Game over quando vidas = 0. **Recorde** em `localStorage["RR.highscore"]`, exibido nas
telas START e GAMEOVER.

**Progressão de dificuldade** — a cada ponte: aumenta taxa e velocidade de spawn de
inimigos e reduz a largura média do rio (até pisos mínimos), de forma incremental.

## 6. Loop e estados

- Estados: `START → PLAYING → GAMEOVER`, com `PAUSED` (tecla P) opcional.
- Loop: `requestAnimationFrame` com **timestep fixo** (acumulador, `STEP = 1/60 s`) para
  física determinística; render uma vez por frame. Clamp do acumulador para evitar
  "espiral da morte" em abas inativas.
- Telas START e GAMEOVER desenhadas no próprio canvas (título pixelado, instruções de
  controle, pontuação/recorde, "Pressione Espaço / toque para jogar").

## 7. Renderização (pixel art moderno)

- Canvas lógico 192×256 escalado por CSS para caber na viewport mantendo proporção, com
  `image-rendering: pixelated` e preferência por **escala inteira** — look pixelado nítido.
- Sprites como grades de pixels (mapa de cores por índice) em `sprites.js`, desenhados com
  blocos `fillRect`. Paleta colorida; animação por frames onde fizer sentido (hélice do
  helicóptero, explosão em 3–4 frames, leve oscilação da água).
- HUD (faixa inferior): pontuação, ícones de vidas (mini-avião) e medidor de combustível
  estilo barra (verde→vermelho), piscando no nível baixo.

## 8. Áudio (Web Audio API, sem arquivos)

`audio.js` sintetiza tudo com osciladores/ruído: tiro (blip curto), explosão (ruído branco
com decay), motor (oscilador em loop com tom proporcional à velocidade de scroll), alerta
de combustível baixo (beep intermitente). O `AudioContext` é criado/retomado no primeiro
gesto do usuário (política de autoplay). Mudo via tecla **M** e botão na tela.

## 9. Input (teclado + toque)

`input.js` expõe um estado unificado consumido por `game.js`:
- **Teclado:** ←/→ direção, ↑ acelerar, ↓ desacelerar, Espaço atirar, Enter/Espaço
  iniciar/reiniciar, **P** pausar, **M** mudo. `preventDefault` nas setas/espaço para não
  rolar a página.
- **Toque (mobile):** botões em HTML/CSS sobre o canvas (←, →, acelerar, atirar) com
  `touchstart/touchend` (suporte multitoque para mover e atirar ao mesmo tempo). Toque em
  qualquer lugar avança as telas START/GAMEOVER.

## 10. Tratamento de erros / robustez

- `localStorage` pode lançar (modo privado): leitura/escrita do recorde dentro de
  `try/catch`, com fallback em memória.
- `AudioContext` indisponível/bloqueado: o jogo funciona mudo sem quebrar.
- Aba inativa: clamp do acumulador de tempo evita avanços gigantes ao voltar o foco.
- Geração do rio sempre garante `WIDTH_MIN` jogável (o avião sempre cabe).

## 11. Verificação (teste end-to-end)

- Abrir `index.html` direto no navegador (duplo-clique): carrega sem erros no console e
  mostra a tela START.
- Desktop: mover, acelerar/desacelerar, atirar; destruir inimigos (pontuação sobe);
  reabastecer em posto; destruir ponte (checkpoint + dificuldade sobe); morrer por
  terra/inimigo/sem-combustível; respawn na última ponte; game over ao zerar vidas.
- Recorde persiste após recarregar a página.
- Toque (DevTools modo dispositivo / celular real): botões respondem; jogo é jogável.
- Áudio: motor varia com velocidade, tiro, explosão e alerta de combustível tocam.

## 12. Fora de escopo (YAGNI)

Multiplayer, placar online, múltiplos cenários temáticos, gamepad, salvar partida em
andamento, configurações avançadas — não fazem parte desta entrega.
