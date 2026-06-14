# River Raid (estilo Atari) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir um clone jogável de River Raid em Vanilla JS + Canvas 2D que abre direto no navegador (`file://`), com rio procedural, combustível, pontes-checkpoint, inimigos, áudio, recorde persistente, telas e suporte a toque.

**Architecture:** Scripts clássicos (sem ES modules, para funcionar em `file://`) que anexam módulos a um namespace global `window.RR`. Lógica pura (geração do rio, colisão, combustível, pontuação, dificuldade, PRNG) fica em `config.js`/`rules.js`/`world.js` e é testada via `node --test` (zero dependências). Render, input, áudio, telas e entidades são integrados em `game.js` com loop de timestep fixo e verificados manualmente no navegador.

**Tech Stack:** HTML5 Canvas 2D, JavaScript ES2017 (sem build, sem libs), Web Audio API, localStorage. Testes: `node:test` + `node:assert` (nativos do Node ≥ 18).

**Spec de referência:** `docs/superpowers/specs/2026-06-13-river-raid-design.md`

---

## Convenções deste plano

**Padrão de módulo (todos os arquivos `src/*.js`).** Cada arquivo é uma IIFE que anexa ao
namespace global. Os módulos de lógica pura (`config`, `rules`, `world`) também exportam via
CommonJS para serem testáveis no Node:

```js
// padrão "pure" (config.js, rules.js, world.js) — testável no Node
(function (root) {
  'use strict';
  /* ...definições... */
  const api = { /* o que o módulo expõe */ };
  root.RR = root.RR || {};
  root.RR.<nome> = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
```

```js
// padrão "browser" (input.js, audio.js, sprites.js, entities.js, game.js)
(function () {
  'use strict';
  const RR = window.RR;
  /* ...definições... */
  RR.<nome> = { /* o que o módulo expõe */ };
})();
```

**Sistema de coordenadas.** Coordenada de mundo `worldY` cresce conforme o avião avança.
A câmera (`cameraY`, mantida em `game.js`) cresce junto. Conversões (em `rules.js`):
- `worldToScreenY(worldY, cameraY, playfieldH) = playfieldH - (worldY - cameraY)`
- `screenToWorldY(screenY, cameraY, playfieldH) = cameraY + playfieldH - screenY`

X de tela == X de mundo (não há câmera horizontal). Terreno/entidades guardam `worldY`;
convertem para tela só ao desenhar.

**Commits.** Cada tarefa termina com um commit. O projeto não é um repo git ainda — a
Task 1 inicializa o git.

---

## File Structure

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Estrutura: `<canvas>`, overlay de botões de toque; carrega os scripts em ordem |
| `styles.css` | Layout responsivo, `image-rendering: pixelated`, escala do canvas, botões de toque |
| `src/config.js` | `RR.config` — constantes puras (dimensões, velocidades, combustível, pontos, cores) |
| `src/rules.js` | `RR.rules` — funções puras: clamp, aabb, fuel, score, dificuldade, PRNG, conversões de coordenada |
| `src/world.js` | `RR.world` — `createWorld()`: geração procedural do rio, colisão com margens, snapshot/restore |
| `src/sprites.js` | `RR.sprites` — definições pixel-grid + `draw(ctx, sprite, x, y)` |
| `src/input.js` | `RR.input` — estado unificado teclado + toque, flags de borda |
| `src/audio.js` | `RR.audio` — efeitos sintetizados (tiro, explosão, motor, alerta), mute |
| `src/entities.js` | `RR.entities` — fábricas + update/draw de player, bala, explosão, navio, helicóptero, jato, posto, ponte |
| `src/game.js` | `RR.Game` — máquina de estados, loop fixo, spawn, colisões, pontuação, combustível, vidas, checkpoint, HUD, persistência, bootstrap |
| `test/rules.test.js` | testes unitários de `rules.js` |
| `test/world.test.js` | testes unitários de `world.js` |
| `package.json` | só `scripts.test` = `node --test test/` (sem dependências) |
| `README.md` | como jogar, controles, como rodar testes |

Ordem de `<script>` em `index.html`: `config → rules → sprites → input → audio → world → entities → game`.

---

## Task 1: Scaffold do projeto + loop vazio

**Files:**
- Create: `index.html`, `styles.css`, `package.json`, `README.md`
- Create: `src/config.js`, `src/rules.js`, `src/sprites.js`, `src/input.js`, `src/audio.js`, `src/world.js`, `src/entities.js`, `src/game.js` (esqueletos)

- [ ] **Step 1: Inicializar git**

Run:
```bash
cd "/Users/dss/Library/Mobile Documents/com~apple~CloudDocs/03-dev/atari-river-raid"
git init
printf "node_modules/\n.DS_Store\n" > .gitignore
```

- [ ] **Step 2: Criar `index.html`**

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <title>River Raid</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div id="stage">
    <canvas id="game" width="192" height="256"></canvas>
    <div id="touch" class="hidden" aria-hidden="true">
      <div class="pad">
        <button id="btn-left" class="tbtn">◀</button>
        <button id="btn-right" class="tbtn">▶</button>
      </div>
      <div class="pad">
        <button id="btn-accel" class="tbtn">▲</button>
        <button id="btn-fire" class="tbtn">●</button>
      </div>
    </div>
  </div>
  <script src="src/config.js"></script>
  <script src="src/rules.js"></script>
  <script src="src/sprites.js"></script>
  <script src="src/input.js"></script>
  <script src="src/audio.js"></script>
  <script src="src/world.js"></script>
  <script src="src/entities.js"></script>
  <script src="src/game.js"></script>
</body>
</html>
```

- [ ] **Step 3: Criar `styles.css`**

```css
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body {
  height: 100%; background: #000; overflow: hidden;
  font-family: monospace; color: #fff;
  display: flex; align-items: center; justify-content: center;
  touch-action: none; -webkit-user-select: none; user-select: none;
}
#stage { position: relative; height: 100%; aspect-ratio: 192 / 256; max-width: 100%; }
#game {
  width: 100%; height: 100%; display: block;
  image-rendering: pixelated; image-rendering: crisp-edges;
  background: #000;
}
/* Botões de toque (ativados via JS só em dispositivos com toque) */
#touch { position: absolute; inset: 0; display: flex; justify-content: space-between;
  align-items: flex-end; padding: 12px; pointer-events: none; }
#touch.hidden { display: none; }
#touch .pad { display: flex; gap: 12px; pointer-events: auto; }
.tbtn {
  width: 56px; height: 56px; border-radius: 50%;
  background: rgba(255,255,255,0.18); border: 2px solid rgba(255,255,255,0.4);
  color: #fff; font-size: 22px; line-height: 1;
}
.tbtn:active { background: rgba(255,255,255,0.4); }
```

- [ ] **Step 4: Criar `package.json`**

```json
{
  "name": "atari-river-raid",
  "version": "1.0.0",
  "description": "River Raid clone em Vanilla JS + Canvas",
  "private": true,
  "scripts": {
    "test": "node --test test/"
  }
}
```

- [ ] **Step 5: Criar esqueletos dos módulos**

`src/config.js`, `src/rules.js`, `src/world.js` (padrão "pure", `api = {}` por enquanto):
```js
(function (root) {
  'use strict';
  const api = {};
  root.RR = root.RR || {};
  root.RR.config = api; // ajuste o nome por arquivo: config / rules / world
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
```

`src/sprites.js`, `src/input.js`, `src/audio.js`, `src/entities.js` (padrão "browser", vazios):
```js
(function () {
  'use strict';
  const RR = window.RR;
  RR.sprites = {}; // ajuste o nome por arquivo
})();
```

`src/game.js` — loop de timestep fixo desenhando uma tela preta + texto:
```js
(function () {
  'use strict';
  const RR = window.RR;
  const STEP = 1 / 60;

  function boot() {
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    let acc = 0, last = performance.now();

    function update(dt) { /* lógica entra aqui nas próximas tasks */ }
    function render() {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fff';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RIVER RAID', canvas.width / 2, 120);
    }
    function frame(now) {
      let delta = (now - last) / 1000; last = now;
      if (delta > 0.25) delta = 0.25; // clamp anti "espiral da morte"
      acc += delta;
      while (acc >= STEP) { update(STEP); acc -= STEP; }
      render();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
```

- [ ] **Step 6: Criar `README.md`**

```markdown
# River Raid (estilo Atari)

Clone do River Raid em Vanilla JS + Canvas. **Abra `index.html` no navegador** (duplo-clique).

## Controles
- **Setas ←/→**: mover · **↑**: acelerar · **↓**: desacelerar · **Espaço**: atirar
- **Enter/Espaço**: iniciar/reiniciar · **P**: pausar · **M**: mudo
- **Mobile**: botões na tela (◀ ▶ ▲ ●)

## Testes (lógica pura)
Requer Node ≥ 18: `npm test`
```

- [ ] **Step 7: Verificar no navegador**

Abrir `index.html` com duplo-clique. Esperado: tela preta com "RIVER RAID" centralizado, sem erros no console (DevTools → Console).

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: scaffold do projeto e loop de timestep fixo"
```

---

## Task 2: `config.js` (constantes) + `rules.js` (lógica pura, TDD)

**Files:**
- Modify: `src/config.js`
- Modify: `src/rules.js`
- Test: `test/rules.test.js`

- [ ] **Step 1: Preencher `src/config.js`**

```js
(function (root) {
  'use strict';
  const config = {
    // canvas lógico
    W: 192, H: 256, HUD_H: 24, PLAYFIELD_H: 232, STEP: 1 / 60,
    // scroll / velocidade de mundo (px/s)
    SCROLL_MIN: 40, SCROLL_BASE: 80, SCROLL_MAX: 150, SCROLL_ACCEL: 110,
    // player
    PLAYER_W: 14, PLAYER_H: 14, PLAYER_HIT_W: 10, PLAYER_HIT_H: 9,
    PLAYER_SPEED: 95, PLAYER_Y: 196, // y de tela (topo do sprite) no playfield
    // tiro
    FIRE_COOLDOWN: 0.25, BULLET_SPEED: 280, BULLET_W: 2, BULLET_H: 6,
    // combustível
    FUEL_MAX: 100, FUEL_DRAIN: 4, FUEL_REFILL: 30, FUEL_LOW: 0.25,
    // rio
    SLICE_H: 4, WIDTH_MIN: 56, WIDTH_MAX: 150, WIDTH_STEP: 6, CENTER_STEP: 4,
    ISLAND_MIN_CHANNEL: 22, ISLAND_START_CHANCE: 0.012, ISLAND_END_CHANCE: 0.05,
    // pontes / dificuldade / vidas
    BRIDGE_DIST: 1800, LIVES_START: 3, RESPAWN_INVULN: 1.5,
    // pontuação
    SCORES: { ship: 30, heli: 60, fuel: 80, jet: 100, bridge: 500 },
    // spawn
    SPAWN_INTERVAL_BASE: 1.4, SPAWN_INTERVAL_MIN: 0.45,
    ENEMY_SPEED_BASE: 35, ENEMY_SPEED_STEP: 6,
    FUEL_SPAWN_CHANCE: 0.22, // chance do spawn ser um posto em vez de inimigo
    // cores
    COLORS: {
      land: '#3a7d2c', landDark: '#2c5f21',
      water: '#1d6fb8', waterDark: '#185f9f',
      bridge: '#caa24a', bridgeDark: '#8c6f2f',
      hud: '#0a0a0a', fuelHi: '#39d353', fuelLo: '#d23b3b',
      text: '#ffffff'
    },
    SEED: 0x9e3779b9
  };
  root.RR = root.RR || {};
  root.RR.config = config;
  if (typeof module !== 'undefined' && module.exports) module.exports = config;
})(typeof window !== 'undefined' ? window : globalThis);
```

- [ ] **Step 2: Escrever testes que falham — `test/rules.test.js`**

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const rules = require('../src/rules.js');

test('clamp limita aos extremos', () => {
  assert.strictEqual(rules.clamp(5, 0, 10), 5);
  assert.strictEqual(rules.clamp(-1, 0, 10), 0);
  assert.strictEqual(rules.clamp(11, 0, 10), 10);
});

test('aabb detecta sobreposição e ausência', () => {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  assert.strictEqual(rules.aabb(a, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.strictEqual(rules.aabb(a, { x: 20, y: 0, w: 5, h: 5 }), false);
  assert.strictEqual(rules.aabb(a, { x: 10, y: 0, w: 5, h: 5 }), false); // encosta, não sobrepõe
});

test('drainFuel nunca abaixo de zero', () => {
  assert.strictEqual(rules.drainFuel(10, 1, 4), 6);
  assert.strictEqual(rules.drainFuel(2, 1, 4), 0);
});

test('refuel satura no máximo', () => {
  assert.strictEqual(rules.refuel(90, 1, 30, 100), 100);
  assert.strictEqual(rules.refuel(50, 0.5, 30, 100), 65);
});

test('isLowFuel respeita a fração', () => {
  assert.strictEqual(rules.isLowFuel(20, 100, 0.25), true);
  assert.strictEqual(rules.isLowFuel(30, 100, 0.25), false);
});

test('scoreFor usa a tabela e cai em 0', () => {
  const scores = { ship: 30, jet: 100 };
  assert.strictEqual(rules.scoreFor('jet', scores), 100);
  assert.strictEqual(rules.scoreFor('desconhecido', scores), 0);
});

test('difficultyParams fica mais difícil e respeita pisos', () => {
  const cfg = { SPAWN_INTERVAL_BASE: 1.4, SPAWN_INTERVAL_MIN: 0.45,
    ENEMY_SPEED_BASE: 35, ENEMY_SPEED_STEP: 6, WIDTH_MIN: 56, WIDTH_MAX: 150 };
  const d0 = rules.difficultyParams(0, cfg);
  const d5 = rules.difficultyParams(5, cfg);
  assert.ok(d5.spawnInterval < d0.spawnInterval);
  assert.ok(d5.enemySpeed > d0.enemySpeed);
  assert.ok(d5.widthMax < d0.widthMax);
  const dBig = rules.difficultyParams(50, cfg);
  assert.ok(dBig.spawnInterval >= cfg.SPAWN_INTERVAL_MIN);
  assert.ok(dBig.widthMax >= cfg.WIDTH_MIN + 20);
});

test('PRNG é determinístico e snapshot/restore reproduz', () => {
  const r = rules.makeRng(123);
  const a = [r(), r(), r()];
  const s = r.state();
  const b = [r(), r()];
  const r2 = rules.makeRng(123);
  assert.deepStrictEqual([r2(), r2(), r2()], a);
  r2.setState(s);
  assert.deepStrictEqual([r2(), r2()], b);
  for (const v of a) { assert.ok(v >= 0 && v < 1); }
});

test('conversões de coordenada são inversas', () => {
  const ph = 232, cam = 500;
  const sy = rules.worldToScreenY(700, cam, ph);
  assert.strictEqual(rules.screenToWorldY(sy, cam, ph), 700);
});
```

- [ ] **Step 3: Rodar os testes e confirmar que falham**

Run: `npm test`
Expected: FAIL — `TypeError: rules.clamp is not a function` (rules ainda vazio).

- [ ] **Step 4: Implementar `src/rules.js`**

```js
(function (root) {
  'use strict';

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function drainFuel(fuel, dt, rate) { return Math.max(0, fuel - rate * dt); }
  function refuel(fuel, dt, rate, max) { return Math.min(max, fuel + rate * dt); }
  function isLowFuel(fuel, max, lowFrac) { return fuel <= max * lowFrac; }
  function scoreFor(type, scores) { return scores[type] || 0; }

  function difficultyParams(level, cfg) {
    return {
      spawnInterval: Math.max(cfg.SPAWN_INTERVAL_MIN, cfg.SPAWN_INTERVAL_BASE - level * 0.12),
      enemySpeed: cfg.ENEMY_SPEED_BASE + level * cfg.ENEMY_SPEED_STEP,
      widthMax: Math.max(cfg.WIDTH_MIN + 20, cfg.WIDTH_MAX - level * 8)
    };
  }

  // PRNG mulberry32: determinístico, estado serializável (para respawn)
  function makeRng(seed) {
    let a = seed >>> 0;
    function rng() {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    rng.state = function () { return a >>> 0; };
    rng.setState = function (s) { a = s >>> 0; };
    return rng;
  }

  function worldToScreenY(worldY, cameraY, playfieldH) { return playfieldH - (worldY - cameraY); }
  function screenToWorldY(screenY, cameraY, playfieldH) { return cameraY + playfieldH - screenY; }

  const api = { clamp, aabb, drainFuel, refuel, isLowFuel, scoreFor,
    difficultyParams, makeRng, worldToScreenY, screenToWorldY };
  root.RR = root.RR || {};
  root.RR.rules = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
```

- [ ] **Step 5: Rodar os testes e confirmar que passam**

Run: `npm test`
Expected: PASS — todos os testes de `rules.test.js` verdes.

- [ ] **Step 6: Commit**

```bash
git add src/config.js src/rules.js test/rules.test.js
git commit -m "feat: config e regras puras (fuel, score, dificuldade, prng) com testes"
```

---

## Task 3: `world.js` — rio procedural, colisão, snapshot (TDD) + desenho

**Files:**
- Modify: `src/world.js`
- Test: `test/world.test.js`

- [ ] **Step 1: Escrever testes que falham — `test/world.test.js`**

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const cfg = require('../src/config.js');
require('../src/rules.js');
const world = require('../src/world.js');

function buildWorld() {
  const w = world.createWorld(cfg, 1234);
  w.ensure(400 / cfg.SLICE_H); // gerar bastante terreno à frente
  return w;
}

test('nextSlice mantém largura dentro de [WIDTH_MIN, widthMax]', () => {
  const r = require('../src/rules.js').makeRng(7);
  let s = { centerX: cfg.W / 2, width: cfg.WIDTH_MAX, island: null };
  for (let i = 0; i < 2000; i++) {
    s = world.nextSlice(s, cfg, r, cfg.WIDTH_MAX);
    assert.ok(s.width >= cfg.WIDTH_MIN - 1e-6, 'largura >= min');
    assert.ok(s.width <= cfg.WIDTH_MAX + 1e-6, 'largura <= max');
    const left = s.centerX - s.width / 2, right = s.centerX + s.width / 2;
    assert.ok(left >= 0 && right <= cfg.W, 'rio dentro da tela');
    if (s.island) {
      assert.ok(s.island.x >= left, 'ilha à direita da margem esq.');
      assert.ok(s.island.x + s.island.w <= right, 'ilha à esq. da margem dir.');
      assert.ok((s.island.x - left) >= cfg.ISLAND_MIN_CHANNEL - 1e-6, 'canal esq. mínimo');
      assert.ok((right - (s.island.x + s.island.w)) >= cfg.ISLAND_MIN_CHANNEL - 1e-6, 'canal dir. mínimo');
    }
  }
});

test('boxHitsTerrain: dentro do rio não colide; sobre a margem colide', () => {
  const w = buildWorld();
  const s = w.sliceAtIndex(20);
  const cx = s.centerX;
  // caixa pequena no centro do rio
  assert.strictEqual(w.boxHitsTerrain({ x: cx - 3, y: 20 * cfg.SLICE_H, w: 6, h: cfg.SLICE_H }), false);
  // caixa fora da margem esquerda
  assert.strictEqual(w.boxHitsTerrain({ x: -5, y: 20 * cfg.SLICE_H, w: 6, h: cfg.SLICE_H }), true);
});

test('snapshot/restore reproduz exatamente o mesmo terreno', () => {
  const w = world.createWorld(cfg, 999);
  w.ensure(100);
  const snap = w.snapshot();
  const before = w.sliceAtIndex(50);
  w.advanceTo(120 * cfg.SLICE_H); // gera mais e descarta antigas
  w.restore(snap);
  const after = w.sliceAtIndex(50);
  assert.deepStrictEqual(after, before);
});
```

- [ ] **Step 2: Rodar e confirmar falha**

Run: `npm test`
Expected: FAIL — `world.createWorld is not a function`.

- [ ] **Step 3: Implementar `src/world.js`**

```js
(function (root) {
  'use strict';
  const RR = (typeof window !== 'undefined' ? window : globalThis).RR;
  const rules = RR.rules;

  function copySlice(s) {
    return { centerX: s.centerX, width: s.width,
      island: s.island ? { x: s.island.x, w: s.island.w } : null };
  }

  function nextSlice(prev, cfg, rng, widthMax) {
    const wMax = widthMax || cfg.WIDTH_MAX;
    let width = prev.width + (rng() * 2 - 1) * cfg.WIDTH_STEP;
    width = rules.clamp(width, cfg.WIDTH_MIN, wMax);
    let centerX = prev.centerX + (rng() * 2 - 1) * cfg.CENTER_STEP;
    const half = width / 2;
    centerX = rules.clamp(centerX, half, cfg.W - half);

    let island = prev.island ? { x: prev.island.x, w: prev.island.w } : null;
    if (!island) {
      if (width >= cfg.WIDTH_MAX - 12 && rng() < cfg.ISLAND_START_CHANCE) {
        const iw = width - 2 * cfg.ISLAND_MIN_CHANNEL;
        if (iw >= 6) island = { x: centerX - iw / 2, w: iw };
      }
    } else if (rng() < cfg.ISLAND_END_CHANCE) {
      island = null;
    }
    if (island) {
      const maxIw = width - 2 * cfg.ISLAND_MIN_CHANNEL;
      if (maxIw < 6) island = null;
      else { island.w = Math.min(island.w, maxIw); island.x = centerX - island.w / 2; }
    }
    return { centerX, width, island };
  }

  function createWorld(cfg, seed) {
    let rng = rules.makeRng(seed);
    let slices = [];      // slices[0] == índice baseIndex
    let baseIndex = 0;
    let cur = { centerX: cfg.W / 2, width: cfg.WIDTH_MAX, island: null };
    let widthMax = cfg.WIDTH_MAX;

    function setWidthMax(w) { widthMax = w; }

    function ensure(uptoIndex) {
      while (baseIndex + slices.length <= uptoIndex) {
        cur = nextSlice(cur, cfg, rng, widthMax);
        slices.push(copySlice(cur));
      }
    }
    function dropBelow(index) {
      while (baseIndex < index && slices.length > 0) { slices.shift(); baseIndex++; }
    }
    function advanceTo(worldYTop) {
      ensure(Math.ceil(worldYTop / cfg.SLICE_H) + 1);
    }
    function sliceAtIndex(i) {
      const k = i - baseIndex;
      return (k >= 0 && k < slices.length) ? slices[k] : null;
    }
    function boxHitsTerrain(box) {
      const i0 = Math.floor(box.y / cfg.SLICE_H);
      const i1 = Math.floor((box.y + box.h) / cfg.SLICE_H);
      for (let i = i0; i <= i1; i++) {
        const s = sliceAtIndex(i);
        if (!s) continue;
        const left = s.centerX - s.width / 2, right = s.centerX + s.width / 2;
        if (box.x < left || box.x + box.w > right) return true;
        if (s.island && box.x < s.island.x + s.island.w && box.x + box.w > s.island.x) return true;
      }
      return false;
    }
    function snapshot() {
      return { slices: slices.map(copySlice), baseIndex, cur: copySlice(cur),
        rngState: rng.state(), widthMax };
    }
    function restore(snap) {
      slices = snap.slices.map(copySlice);
      baseIndex = snap.baseIndex;
      cur = copySlice(snap.cur);
      widthMax = snap.widthMax;
      rng = rules.makeRng(0); rng.setState(snap.rngState);
    }

    return { ensure, dropBelow, advanceTo, sliceAtIndex, boxHitsTerrain,
      snapshot, restore, setWidthMax,
      get baseIndex() { return baseIndex; },
      get slices() { return slices; } };
  }

  const api = { createWorld, nextSlice };
  root.RR = root.RR || {};
  root.RR.world = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
```

- [ ] **Step 4: Rodar e confirmar que passam**

Run: `npm test`
Expected: PASS — `rules.test.js` e `world.test.js` verdes.

- [ ] **Step 5: Adicionar `drawWorld` (render, sem teste unitário)**

Acrescentar dentro da IIFE de `world.js`, antes do `const api`, uma função de desenho e incluí-la no `api`:
```js
  function drawWorld(ctx, w, cameraY, cfg) {
    const C = cfg.COLORS, ph = cfg.PLAYFIELD_H;
    // fundo = terra
    ctx.fillStyle = C.land; ctx.fillRect(0, 0, cfg.W, ph);
    const i0 = Math.floor(cameraY / cfg.SLICE_H);
    const i1 = Math.ceil((cameraY + ph) / cfg.SLICE_H);
    for (let i = i0; i <= i1; i++) {
      const s = w.sliceAtIndex(i);
      if (!s) continue;
      const worldY = i * cfg.SLICE_H;
      const screenY = rules.worldToScreenY(worldY, cameraY, ph) - cfg.SLICE_H;
      const left = s.centerX - s.width / 2;
      // água
      ctx.fillStyle = C.water;
      ctx.fillRect(Math.round(left), Math.round(screenY), Math.round(s.width), cfg.SLICE_H);
      // borda escura nas margens
      ctx.fillStyle = C.landDark;
      ctx.fillRect(Math.round(left) - 2, Math.round(screenY), 2, cfg.SLICE_H);
      ctx.fillRect(Math.round(left + s.width), Math.round(screenY), 2, cfg.SLICE_H);
      // ilha
      if (s.island) {
        ctx.fillStyle = C.land;
        ctx.fillRect(Math.round(s.island.x), Math.round(screenY), Math.round(s.island.w), cfg.SLICE_H);
      }
    }
  }
```
E adicionar `drawWorld` ao objeto `api`.

- [ ] **Step 6: Verificar no navegador (render temporário)**

Em `src/game.js`, dentro de `boot()`, criar `const world = RR.world.createWorld(RR.config, RR.config.SEED);` e em `update` avançar `cameraY += 80*dt; world.advanceTo(cameraY + RR.config.PLAYFIELD_H); world.dropBelow(Math.floor(cameraY/RR.config.SLICE_H)-1);`. Em `render`, chamar `RR.world.drawWorld(ctx, world, cameraY, RR.config)`. Abrir no navegador.
Expected: um rio azul serpenteando sobre fundo verde, rolando para baixo, com margens e ilhas ocasionais. Sem erros no console.

- [ ] **Step 7: Commit**

```bash
git add src/world.js src/game.js test/world.test.js
git commit -m "feat: geração procedural do rio, colisão e snapshot com testes; render do terreno"
```

---

## Task 4: `input.js` — teclado + toque

**Files:**
- Modify: `src/input.js`

- [ ] **Step 1: Implementar `src/input.js`**

```js
(function () {
  'use strict';
  const RR = window.RR;

  const state = { left: false, right: false, up: false, down: false, fire: false };
  let startEdge = false; // borda: start/confirma (Enter/Espaço/toque) consumida uma vez
  let pauseEdge = false, muteEdge = false;

  const KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'fire'
  };

  function onKey(down) {
    return function (e) {
      const act = KEYMAP[e.code];
      if (act) { state[act] = down; e.preventDefault(); }
      if (down && (e.code === 'Enter' || e.code === 'Space')) startEdge = true;
      if (down && e.code === 'KeyP') pauseEdge = true;
      if (down && e.code === 'KeyM') muteEdge = true;
    };
  }
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));

  // Toque: habilita o overlay e liga botões a ações de estado
  function bindTouch() {
    const hasTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    const overlay = document.getElementById('touch');
    if (!hasTouch || !overlay) return;
    overlay.classList.remove('hidden');
    const hold = (id, act) => {
      const el = document.getElementById(id);
      const set = (v) => (ev) => { ev.preventDefault(); state[act] = v; if (v) startEdge = true; };
      el.addEventListener('touchstart', set(true), { passive: false });
      el.addEventListener('touchend', set(false), { passive: false });
      el.addEventListener('touchcancel', set(false), { passive: false });
    };
    hold('btn-left', 'left'); hold('btn-right', 'right');
    hold('btn-accel', 'up'); hold('btn-fire', 'fire');
    // toque em qualquer lugar do canvas também confirma telas
    document.getElementById('game').addEventListener('touchstart', (ev) => {
      ev.preventDefault(); startEdge = true;
    }, { passive: false });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindTouch);
  else bindTouch();

  // consumidores leem flags de borda uma única vez
  function consumeStart() { const v = startEdge; startEdge = false; return v; }
  function consumePause() { const v = pauseEdge; pauseEdge = false; return v; }
  function consumeMute() { const v = muteEdge; muteEdge = false; return v; }

  RR.input = { state, consumeStart, consumePause, consumeMute };
})();
```

- [ ] **Step 2: Verificar no navegador**

Temporariamente, em `render` de `game.js`, desenhar o estado: `ctx.fillText(JSON.stringify(RR.input.state), 96, 240)` e logar `if (RR.input.consumeStart()) console.log('start')`. Abrir no navegador, segurar setas e Espaço.
Expected: o objeto de estado reflete as teclas (left/right/up/down/fire viram `true` ao segurar) e "start" aparece no console ao apertar Enter/Espaço. Remover esse código temporário depois.

- [ ] **Step 3: Commit**

```bash
git add src/input.js
git commit -m "feat: input unificado de teclado e toque"
```

---

## Task 5: `sprites.js` — sistema pixel-grid + sprites

**Files:**
- Modify: `src/sprites.js`

- [ ] **Step 1: Implementar `src/sprites.js` (sistema + sprites)**

Formato: cada sprite é `{ w, h, p: [linhas], pal: {char: cor} }`; `.` = transparente.

```js
(function () {
  'use strict';
  const RR = window.RR;

  function draw(ctx, sprite, x, y) {
    const p = sprite.p, pal = sprite.pal;
    x = Math.round(x); y = Math.round(y);
    for (let r = 0; r < p.length; r++) {
      const line = p[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(x + c, y + r, 1, 1);
      }
    }
  }

  // Avião do jogador (14x14). B=corpo, C=cockpit, J=jato/escapamento
  const player = { w: 14, h: 14, pal: { B: '#e6e6e6', C: '#3aa0ff', J: '#ff8a3a' }, p: [
    '......BB......',
    '......BB......',
    '.....BBBB.....',
    '.....BCCB.....',
    '....BBCCBB....',
    'B...BBCCBB...B',
    'BB.BBBCCBBB.BB',
    'BBBBBBBBBBBBBB',
    'BBBBBBBBBBBBBB',
    '...BBBBBBBB...',
    '....BB..BB....',
    '....BB..BB....',
    '....JB..BJ....',
    '.....J..J.....'
  ]};

  // Navio (16x8). H=casco, D=convés
  const ship = { w: 16, h: 8, pal: { H: '#b0413e', D: '#e0c060' }, p: [
    '................',
    '...DDDD..DDDD...',
    '..HHHHHHHHHHHH..',
    '.HHHHHHHHHHHHHH.',
    '.HHHHHHHHHHHHHH.',
    '..HHHHHHHHHHHH..',
    '...HHHHHHHHHH...',
    '................'
  ]};

  // Helicóptero (14x10) com 2 frames de hélice (R=rotor, B=corpo, G=vidro)
  function heli(frame) {
    const rotor = frame % 2 === 0 ? 'RRRRRRRRRRRRRR' : '..RR......RR..';
    return { w: 14, h: 10, pal: { R: '#cccccc', B: '#2f7d3a', G: '#9fe0ff' }, p: [
      rotor,
      '......B.......',
      '...BBBBBBB....',
      '..BBGGGBBBB...',
      '..BBGGGBBBBBBB',
      '..BBBBBBBB....',
      '...BBBBBB.....',
      '....B...B.....',
      '...BBB.BBB....',
      '..............'
    ]};
  }

  // Jato inimigo (16x8) — F=fuselagem, W=asa
  const jet = { w: 16, h: 8, pal: { F: '#d0d0d0', W: '#8aa0b0' }, p: [
    '.......FF.......',
    '......FFFF......',
    'WWWWWFFFFFFWWWWW',
    'WWWWWFFFFFFWWWWW',
    '......FFFF......',
    '.....F.FF.F.....',
    '................',
    '................'
  ]};

  // Posto de combustível (12x10) — marca "F". T=tanque, F=letra
  const fuel = { w: 12, h: 10, pal: { T: '#d23b3b', F: '#ffffff' }, p: [
    'TTTTTTTTTTTT',
    'TTTTTTTTTTTT',
    'TT.FFFF...TT',
    'TT.F......TT',
    'TT.FFF....TT',
    'TT.F......TT',
    'TT.F......TT',
    'TTTTTTTTTTTT',
    'TTTTTTTTTTTT',
    '.T.T..T.T.T.'
  ]};

  RR.sprites = { draw, player, ship, heli, jet, fuel };
})();
```

- [ ] **Step 2: Verificar no navegador**

Temporariamente em `render`: `RR.sprites.draw(ctx, RR.sprites.player, 90, 100); RR.sprites.draw(ctx, RR.sprites.ship, 40, 60); RR.sprites.draw(ctx, RR.sprites.heli(0), 120, 60); RR.sprites.draw(ctx, RR.sprites.jet, 40, 30); RR.sprites.draw(ctx, RR.sprites.fuel, 130, 100);`. Abrir no navegador.
Expected: os 5 sprites aparecem pixelados e reconhecíveis. Remover o código temporário depois.

- [ ] **Step 3: Commit**

```bash
git add src/sprites.js
git commit -m "feat: sistema de sprites pixel-grid e sprites do jogo"
```

---

## Task 6: `entities.js` — player, bala, explosão

**Files:**
- Modify: `src/entities.js`

- [ ] **Step 1: Implementar player/bala/explosão em `src/entities.js`**

```js
(function () {
  'use strict';
  const RR = window.RR;
  const rules = RR.rules, S = RR.sprites;

  // PLAYER — vive em coordenadas de TELA (x, y); só lê o mundo para colidir
  function createPlayer(cfg) {
    return { x: cfg.W / 2 - cfg.PLAYER_W / 2, y: cfg.PLAYER_Y,
      w: cfg.PLAYER_W, h: cfg.PLAYER_H, fireTimer: 0, alive: true };
  }
  function updatePlayer(p, input, dt, cfg) {
    if (input.left) p.x -= cfg.PLAYER_SPEED * dt;
    if (input.right) p.x += cfg.PLAYER_SPEED * dt;
    p.x = rules.clamp(p.x, 0, cfg.W - p.w);
    if (p.fireTimer > 0) p.fireTimer -= dt;
  }
  function playerHitbox(p, cfg) {
    return { x: p.x + (p.w - cfg.PLAYER_HIT_W) / 2, y: p.y + (p.h - cfg.PLAYER_HIT_H) / 2,
      w: cfg.PLAYER_HIT_W, h: cfg.PLAYER_HIT_H };
  }
  function drawPlayer(ctx, p) { S.draw(ctx, S.player, p.x, p.y); }

  // BALA — em coordenadas de TELA, sobe
  function createBullet(x, y, cfg) { return { x, y, w: cfg.BULLET_W, h: cfg.BULLET_H, dead: false }; }
  function updateBullet(b, dt, cfg) { b.y -= cfg.BULLET_SPEED * dt; if (b.y + b.h < 0) b.dead = true; }
  function drawBullet(ctx, b) { ctx.fillStyle = '#ffd23a'; ctx.fillRect(Math.round(b.x), Math.round(b.y), b.w, b.h); }

  // EXPLOSÃO — anel crescente, ~0.4s
  function createExplosion(x, y) { return { x, y, t: 0, dur: 0.4, dead: false }; }
  function updateExplosion(e, dt) { e.t += dt; if (e.t >= e.dur) e.dead = true; }
  function drawExplosion(ctx, e) {
    const k = e.t / e.dur, r = 2 + k * 9;
    ctx.fillStyle = k < 0.5 ? '#fff3a0' : '#ff7a2a';
    ctx.fillRect(Math.round(e.x - r), Math.round(e.y - r), Math.round(r * 2), Math.round(r * 2));
  }

  RR.entities = { createPlayer, updatePlayer, playerHitbox, drawPlayer,
    createBullet, updateBullet, drawBullet,
    createExplosion, updateExplosion, drawExplosion };
})();
```

- [ ] **Step 2: Integração temporária — mover o avião e morrer na terra**

Em `game.js boot()`: criar `const player = RR.entities.createPlayer(cfg);`. Em `update`: `RR.entities.updatePlayer(player, RR.input.state, dt, cfg);` e calcular hitbox em mundo:
```js
const hb = RR.entities.playerHitbox(player, cfg);
const wy = rules.screenToWorldY(hb.y + hb.h, cameraY, cfg.PLAYFIELD_H);
const worldBox = { x: hb.x, y: wy, w: hb.w, h: hb.h };
if (world.boxHitsTerrain(worldBox)) { /* marcar morte: por ora console.log e reposicionar */ }
```
Em `render`: `RR.entities.drawPlayer(ctx, player);`.

- [ ] **Step 3: Verificar no navegador**

Abrir e mover com ←/→. Esperado: avião desenhado perto da base, move lateralmente, e ao encostar na margem dispara a condição de colisão (ver log/efeito). Sem erros no console.

- [ ] **Step 4: Commit**

```bash
git add src/entities.js src/game.js
git commit -m "feat: entidades player, bala e explosão; colisão player x terreno"
```

---

## Task 7: `entities.js` — inimigos, postos e pontes

**Files:**
- Modify: `src/entities.js`

- [ ] **Step 1: Adicionar fábricas de inimigos/posto/ponte em `entities.js`**

Inimigos vivem em coordenada de MUNDO (`worldY`) e X de tela; movem na horizontal (jato é mais rápido e ocasionalmente vertical). Acrescentar dentro da IIFE e expor no `RR.entities`:

```js
  // tipo: 'ship' | 'heli' | 'jet' | 'fuel' | 'bridge'
  function createEnemy(type, x, worldY, dir, speed) {
    const sizes = { ship: [16, 8], heli: [14, 10], jet: [16, 8], fuel: [12, 10] };
    const [w, h] = sizes[type];
    return { type, x, worldY, w, h, dir, speed, frame: 0, anim: 0, dead: false, scored: false };
  }
  function updateEnemy(e, dt, cfg) {
    // navio/heli/jato deslizam na horizontal e quicam nas margens são tratados no game (precisa do rio);
    // aqui só movemos em X livre e animamos. Limites de rio aplicados pelo game.
    e.x += e.dir * e.speed * dt;
    if (e.x < 0) { e.x = 0; e.dir = 1; }
    if (e.x + e.w > cfg.W) { e.x = cfg.W - e.w; e.dir = -1; }
    e.anim += dt; if (e.anim > 0.12) { e.anim = 0; e.frame ^= 1; }
  }
  function enemyScreenBox(e, cameraY, cfg) {
    const sy = RR.rules.worldToScreenY(e.worldY, cameraY, cfg.PLAYFIELD_H) - e.h;
    return { x: e.x, y: sy, w: e.w, h: e.h };
  }
  function drawEnemy(ctx, e, cameraY, cfg) {
    const b = enemyScreenBox(e, cameraY, cfg);
    if (e.type === 'heli') S.draw(ctx, S.heli(e.frame), b.x, b.y);
    else if (e.type === 'ship') S.draw(ctx, S.ship, b.x, b.y);
    else if (e.type === 'jet') S.draw(ctx, S.jet, b.x, b.y);
    else if (e.type === 'fuel') S.draw(ctx, S.fuel, b.x, b.y);
  }

  // PONTE — atravessa todo o rio em um worldY; precisa ser destruída
  function createBridge(worldY) { return { type: 'bridge', worldY, h: 12, dead: false, scored: false, crossed: false }; }
  function bridgeScreenBox(br, cameraY, cfg) {
    const sy = RR.rules.worldToScreenY(br.worldY, cameraY, cfg.PLAYFIELD_H) - br.h;
    return { x: 0, y: sy, w: cfg.W, h: br.h };
  }
  function drawBridge(ctx, br, cameraY, cfg) {
    const b = bridgeScreenBox(br, cameraY, cfg), C = cfg.COLORS;
    ctx.fillStyle = C.bridge; ctx.fillRect(0, Math.round(b.y), cfg.W, br.h);
    ctx.fillStyle = C.bridgeDark;
    for (let x = 0; x < cfg.W; x += 8) ctx.fillRect(x, Math.round(b.y), 2, br.h);
    ctx.fillRect(0, Math.round(b.y), cfg.W, 2);
    ctx.fillRect(0, Math.round(b.y) + br.h - 2, cfg.W, 2);
  }
```
Adicionar `createEnemy, updateEnemy, enemyScreenBox, drawEnemy, createBridge, bridgeScreenBox, drawBridge` ao objeto `RR.entities`.

- [ ] **Step 2: Verificar no navegador**

Temporariamente em `boot()`, criar 1 de cada inimigo em `worldY = cameraY + 150` e uma ponte, dar `updateEnemy` no `update` e `drawEnemy`/`drawBridge` no `render`.
Expected: navio, helicóptero (hélice animando), jato e posto deslizam na horizontal e quicam; ponte atravessa o rio. Remover código temporário.

- [ ] **Step 3: Commit**

```bash
git add src/entities.js src/game.js
git commit -m "feat: entidades de inimigos, posto de combustível e ponte"
```

---

## Task 8: `game.js` — máquina de estados, gameplay e HUD

Este é o núcleo. Reescrever `src/game.js` integrando tudo. Estados: `START`, `PLAYING`, `PAUSED`, `GAMEOVER`.

**Files:**
- Modify: `src/game.js`

- [ ] **Step 1: Estrutura do jogo e `reset/start`**

```js
(function () {
  'use strict';
  const RR = window.RR;
  const cfg = RR.config, rules = RR.rules, E = RR.entities;
  const STEP = cfg.STEP;

  const G = {
    state: 'START', canvas: null, ctx: null,
    cameraY: 0, scroll: cfg.SCROLL_BASE,
    player: null, bullets: [], enemies: [], bridges: [], explosions: [],
    world: null, fuel: cfg.FUEL_MAX, score: 0, lives: cfg.LIVES_START,
    level: 0, nextBridgeWorldY: cfg.BRIDGE_DIST, spawnTimer: 0,
    checkpoint: null, invuln: 0, highscore: 0
  };

  function newRun() {
    G.world = RR.world.createWorld(cfg, cfg.SEED);
    G.cameraY = 0; G.scroll = cfg.SCROLL_BASE;
    G.player = E.createPlayer(cfg);
    G.bullets = []; G.enemies = []; G.bridges = []; G.explosions = [];
    G.fuel = cfg.FUEL_MAX; G.score = 0; G.lives = cfg.LIVES_START;
    G.level = 0; G.nextBridgeWorldY = cfg.BRIDGE_DIST; G.spawnTimer = 0; G.invuln = 0;
    G.world.advanceTo(G.cameraY + cfg.PLAYFIELD_H);
    G.checkpoint = makeCheckpoint();
    G.state = 'PLAYING';
  }
  function makeCheckpoint() {
    return { worldSnap: G.world.snapshot(), cameraY: G.cameraY,
      level: G.level, nextBridgeWorldY: G.nextBridgeWorldY, score: G.score };
  }
  function restoreCheckpoint() {
    const c = G.checkpoint;
    G.world.restore(c.worldSnap);
    G.cameraY = c.cameraY; G.level = c.level;
    G.nextBridgeWorldY = c.nextBridgeWorldY;
    G.scroll = cfg.SCROLL_BASE; G.fuel = cfg.FUEL_MAX;
    G.bullets = []; G.enemies = []; G.bridges = []; G.explosions = [];
    G.player = E.createPlayer(cfg); G.invuln = cfg.RESPAWN_INVULN;
    G.world.advanceTo(G.cameraY + cfg.PLAYFIELD_H);
  }
```

- [ ] **Step 2: `update` — scroll, combustível, spawn, colisões, vidas**

```js
  function update(dt) {
    if (G.state !== 'PLAYING') return;
    const input = RR.input.state;

    // velocidade de scroll (acelera/desacelera)
    if (input.up) G.scroll = rules.clamp(G.scroll + cfg.SCROLL_ACCEL * dt, cfg.SCROLL_MIN, cfg.SCROLL_MAX);
    else if (input.down) G.scroll = rules.clamp(G.scroll - cfg.SCROLL_ACCEL * dt, cfg.SCROLL_MIN, cfg.SCROLL_MAX);
    else G.scroll += (cfg.SCROLL_BASE - G.scroll) * Math.min(1, dt * 2); // volta suave ao base
    RR.audio.setEngine(G.scroll, cfg);

    G.cameraY += G.scroll * dt;
    G.world.advanceTo(G.cameraY + cfg.PLAYFIELD_H);
    G.world.dropBelow(Math.floor(G.cameraY / cfg.SLICE_H) - 1);

    // combustível
    G.fuel = rules.drainFuel(G.fuel, dt, cfg.FUEL_DRAIN);
    if (G.invuln > 0) G.invuln -= dt;

    // player + colisão com terreno
    E.updatePlayer(G.player, input, dt, cfg);
    const hb = E.playerHitbox(G.player, cfg);
    const wyBottom = rules.screenToWorldY(hb.y + hb.h, G.cameraY, cfg.PLAYFIELD_H);
    const worldBox = { x: hb.x, y: wyBottom, w: hb.w, h: hb.h };
    if (G.invuln <= 0 && G.world.boxHitsTerrain(worldBox)) return killPlayer();

    // tiro
    if (input.fire && G.player.fireTimer <= 0) {
      G.bullets.push(E.createBullet(G.player.x + G.player.w / 2 - cfg.BULLET_W / 2, G.player.y, cfg));
      G.player.fireTimer = cfg.FIRE_COOLDOWN;
      RR.audio.shoot();
    }
    for (const b of G.bullets) E.updateBullet(b, dt, cfg);

    // spawn de pontes por distância
    if (G.cameraY + cfg.PLAYFIELD_H >= G.nextBridgeWorldY &&
        !G.bridges.some(br => br.worldY === G.nextBridgeWorldY)) {
      G.bridges.push(E.createBridge(G.nextBridgeWorldY));
    }

    // spawn de inimigos/postos por tempo (dificuldade)
    const dp = rules.difficultyParams(G.level, cfg);
    G.world.setWidthMax(dp.widthMax);
    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0) { spawnOne(dp); G.spawnTimer = dp.spawnInterval; }
    for (const e of G.enemies) E.updateEnemy(e, dt, cfg);

    collisions();
    cleanup();
  }
```

- [ ] **Step 3: `spawnOne`, `collisions`, `cleanup`, `killPlayer`**

```js
  function spawnOne(dp) {
    const topWorldY = G.cameraY + cfg.PLAYFIELD_H + 8; // logo acima do topo
    const idx = Math.floor(topWorldY / cfg.SLICE_H);
    const s = G.world.sliceAtIndex(idx);
    if (!s) return;
    const left = s.centerX - s.width / 2;
    const isFuel = Math.random() < cfg.FUEL_SPAWN_CHANCE;
    let type;
    if (isFuel) type = 'fuel';
    else { const r = Math.random(); type = r < 0.5 ? 'ship' : (r < 0.8 ? 'heli' : 'jet'); }
    const w = E.createEnemy(type, 0, topWorldY, Math.random() < 0.5 ? -1 : 1,
      type === 'jet' ? dp.enemySpeed * 1.8 : dp.enemySpeed).w;
    const e = E.createEnemy(type, left + Math.random() * Math.max(1, s.width - w), topWorldY,
      Math.random() < 0.5 ? -1 : 1, type === 'jet' ? dp.enemySpeed * 1.8 : dp.enemySpeed);
    G.enemies.push(e);
  }

  function collisions() {
    const phb = E.playerHitbox(G.player, cfg);
    // balas x inimigos / pontes
    for (const b of G.bullets) {
      for (const e of G.enemies) {
        if (e.dead) continue;
        if (rules.aabb(b, E.enemyScreenBox(e, G.cameraY, cfg))) {
          b.dead = true; e.dead = true;
          G.score += rules.scoreFor(e.type, cfg.SCORES);
          G.explosions.push(E.createExplosion(e.x + e.w / 2, b.y));
          RR.audio.explosion();
        }
      }
      for (const br of G.bridges) {
        if (br.dead) continue;
        if (rules.aabb(b, E.bridgeScreenBox(br, G.cameraY, cfg))) {
          b.dead = true; br.dead = true;
          G.score += rules.scoreFor('bridge', cfg.SCORES);
          G.explosions.push(E.createExplosion(b.x, b.y));
          RR.audio.explosion();
          G.level += 1;
          G.nextBridgeWorldY += cfg.BRIDGE_DIST;
          G.checkpoint = makeCheckpoint(); // novo ponto de respawn pós-ponte
        }
      }
    }
    if (G.invuln > 0) return;
    // player x posto (reabastece) / inimigos / ponte não destruída
    for (const e of G.enemies) {
      if (e.dead) continue;
      const eb = E.enemyScreenBox(e, G.cameraY, cfg);
      if (!rules.aabb(phb, eb)) continue;
      if (e.type === 'fuel') { G.fuel = rules.refuel(G.fuel, STEP, cfg.FUEL_REFILL, cfg.FUEL_MAX); }
      else return killPlayer();
    }
    for (const br of G.bridges) {
      if (br.dead) continue;
      if (rules.aabb(phb, E.bridgeScreenBox(br, G.cameraY, cfg))) return killPlayer();
    }
    if (G.fuel <= 0) return killPlayer();
  }

  function killPlayer() {
    G.explosions.push(E.createExplosion(G.player.x + G.player.w / 2, G.player.y + G.player.h / 2));
    RR.audio.explosion();
    G.lives -= 1;
    if (G.lives <= 0) { endGame(); return; }
    restoreCheckpoint();
  }

  function cleanup() {
    G.bullets = G.bullets.filter(b => !b.dead);
    G.enemies = G.enemies.filter(e => !e.dead && e.worldY > G.cameraY - 16);
    G.bridges = G.bridges.filter(br => !br.dead && br.worldY > G.cameraY - 16);
    for (const e of G.explosions) E.updateExplosion(e, STEP);
    G.explosions = G.explosions.filter(e => !e.dead);
  }
```

- [ ] **Step 4: `render` + HUD**

```js
  function render() {
    const ctx = G.ctx;
    // playfield
    RR.world.drawWorld(ctx, G.world, G.cameraY, cfg);
    for (const br of G.bridges) E.drawBridge(ctx, br, G.cameraY, cfg);
    for (const e of G.enemies) E.drawEnemy(ctx, e, G.cameraY, cfg);
    for (const b of G.bullets) E.drawBullet(ctx, b);
    if (!(G.invuln > 0 && Math.floor(G.invuln * 12) % 2)) E.drawPlayer(ctx, G.player); // pisca na invuln
    for (const e of G.explosions) E.drawExplosion(ctx, e);
    drawHud(ctx);
    if (G.state === 'START') drawStart(ctx);
    if (G.state === 'PAUSED') drawCenter(ctx, 'PAUSA');
    if (G.state === 'GAMEOVER') drawGameOver(ctx);
  }

  function drawHud(ctx) {
    const C = cfg.COLORS, y = cfg.PLAYFIELD_H;
    ctx.fillStyle = C.hud; ctx.fillRect(0, y, cfg.W, cfg.HUD_H);
    ctx.fillStyle = C.text; ctx.font = '8px monospace'; ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + G.score, 4, y + 9);
    // vidas
    for (let i = 0; i < G.lives; i++) ctx.fillRect(4 + i * 6, y + 14, 4, 4);
    // barra de combustível
    const bw = 70, bx = cfg.W - bw - 6, by = y + 8;
    const low = rules.isLowFuel(G.fuel, cfg.FUEL_MAX, cfg.FUEL_LOW);
    ctx.strokeStyle = C.text; ctx.strokeRect(bx, by, bw, 8);
    if (!low || Math.floor(performance.now() / 200) % 2) {
      ctx.fillStyle = low ? C.fuelLo : C.fuelHi;
      ctx.fillRect(bx + 1, by + 1, (bw - 2) * (G.fuel / cfg.FUEL_MAX), 6);
    }
    ctx.fillStyle = C.text; ctx.fillText('FUEL', bx, by - 1);
  }
```
(As funções `drawStart`, `drawGameOver`, `drawCenter` são implementadas na Task 10; por ora declare stubs vazios para o jogo rodar.)

- [ ] **Step 5: `boot` + loop + transições de estado**

```js
  function tickState() {
    if (G.state === 'START' && RR.input.consumeStart()) { RR.audio.resume(); newRun(); }
    else if (G.state === 'GAMEOVER' && RR.input.consumeStart()) { RR.audio.resume(); newRun(); }
    else if (G.state === 'PLAYING' && RR.input.consumePause()) G.state = 'PAUSED';
    else if (G.state === 'PAUSED' && RR.input.consumePause()) G.state = 'PLAYING';
    if (RR.input.consumeMute()) RR.audio.toggleMute();
  }

  function endGame() {
    G.state = 'GAMEOVER';
    RR.audio.setEngine(0, cfg);
    saveHighscore();
  }

  function boot() {
    G.canvas = document.getElementById('game');
    G.ctx = G.canvas.getContext('2d');
    G.ctx.imageSmoothingEnabled = false;
    G.highscore = loadHighscore();
    G.world = RR.world.createWorld(cfg, cfg.SEED);
    G.world.advanceTo(cfg.PLAYFIELD_H);
    G.player = E.createPlayer(cfg);
    let acc = 0, last = performance.now();
    function frame(now) {
      let delta = (now - last) / 1000; last = now;
      if (delta > 0.25) delta = 0.25;
      acc += delta;
      tickState();
      while (acc >= STEP) { update(STEP); acc -= STEP; }
      render();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // stubs até a Task 10
  function drawStart(ctx) {}
  function drawGameOver(ctx) {}
  function drawCenter(ctx, t) {}
  function loadHighscore() { return 0; }
  function saveHighscore() {}

  RR.Game = G;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
```

Nota: `RR.audio` ainda não existe — a Task 9 o implementa. Para esta task rodar, adicione **temporariamente** no topo de `game.js boot()`: `if (!RR.audio) RR.audio = { shoot(){}, explosion(){}, setEngine(){}, resume(){}, toggleMute(){} };` (removido na Task 9).

- [ ] **Step 6: Verificar no navegador (gameplay completo, sem áudio/telas)**

Abrir. Apertar Espaço para iniciar. Esperado:
- Avião voa; ←/→ move; ↑/↓ muda a velocidade do scroll.
- Espaço atira; acertar navio/heli/jato/posto remove o alvo e soma pontos (SCORE no HUD sobe: 30/60/100/80).
- Passar por cima do posto **sem atirar** reabastece (barra FUEL sobe).
- Combustível cai com o tempo; barra pisca em vermelho abaixo de 25%.
- Ponte aparece atravessando o rio; destruí-la dá 500, vira checkpoint e o rio estreita aos poucos (dificuldade).
- Bater na margem/inimigo/ponte, ou zerar combustível, perde vida e dá respawn (avião pisca durante a invulnerabilidade); com terreno reproduzido a partir da última ponte.
- Ao zerar as 3 vidas, estado vira GAMEOVER (tela ainda vazia até a Task 10).
- Sem erros no console.

- [ ] **Step 7: Commit**

```bash
git add src/game.js
git commit -m "feat: núcleo do jogo — estados, scroll, spawn, colisões, fuel, vidas, checkpoint e HUD"
```

---

## Task 9: `audio.js` — efeitos via Web Audio

**Files:**
- Modify: `src/audio.js`
- Modify: `src/game.js` (remover o stub temporário de áudio da Task 8)

- [ ] **Step 1: Implementar `src/audio.js`**

```js
(function () {
  'use strict';
  const RR = window.RR;
  let ctx = null, engineOsc = null, engineGain = null, muted = false;

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }
  function resume() { const c = ensureCtx(); if (c && c.state === 'suspended') c.resume(); startEngine(); }

  function blip(freq, dur, type, vol) {
    const c = ensureCtx(); if (!c || muted) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  }
  function shoot() { blip(880, 0.08, 'square', 0.15); }

  function explosion() {
    const c = ensureCtx(); if (!c || muted) return;
    const dur = 0.35, n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const g = c.createGain(); g.gain.value = 0.4;
    src.connect(g).connect(c.destination); src.start();
  }

  function startEngine() {
    const c = ensureCtx(); if (!c || engineOsc) return;
    engineOsc = c.createOscillator(); engineGain = c.createGain();
    engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 70;
    engineGain.gain.value = muted ? 0 : 0.05;
    engineOsc.connect(engineGain).connect(c.destination); engineOsc.start();
  }
  function setEngine(scroll, cfg) {
    if (!engineOsc) return;
    const k = cfg ? (scroll - cfg.SCROLL_MIN) / (cfg.SCROLL_MAX - cfg.SCROLL_MIN) : 0;
    engineOsc.frequency.value = 55 + Math.max(0, Math.min(1, k)) * 60;
    engineGain.gain.value = muted ? 0 : (scroll <= 0 ? 0 : 0.05);
  }
  function lowFuel() { blip(440, 0.15, 'triangle', 0.18); }
  function toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = muted ? 0 : 0.05; return muted; }
  function isMuted() { return muted; }

  RR.audio = { resume, shoot, explosion, setEngine, lowFuel, toggleMute, isMuted };
})();
```

- [ ] **Step 2: Disparar alerta de combustível baixo no `game.js`**

Em `update`, após calcular o combustível, adicionar um beep periódico:
```js
    if (rules.isLowFuel(G.fuel, cfg.FUEL_MAX, cfg.FUEL_LOW) && G.fuel > 0) {
      G._lowBeep = (G._lowBeep || 0) - dt;
      if (G._lowBeep <= 0) { RR.audio.lowFuel(); G._lowBeep = 0.6; }
    }
```
Remover o stub temporário `if (!RR.audio) RR.audio = {...}` adicionado na Task 8.

- [ ] **Step 3: Verificar no navegador**

Abrir, iniciar (o `resume()` no início destrava o áudio). Esperado: zumbido de motor que muda de tom com ↑/↓; "blip" ao atirar; ruído de explosão ao destruir alvo/morrer; beep intermitente com combustível baixo. Tecla **M** silencia/religa. Sem erros no console.

- [ ] **Step 4: Commit**

```bash
git add src/audio.js src/game.js
git commit -m "feat: áudio sintetizado (motor, tiro, explosão, alerta) e mute"
```

---

## Task 10: Telas START/GAMEOVER, recorde (localStorage), pausa

**Files:**
- Modify: `src/game.js` (substituir os stubs `drawStart`/`drawGameOver`/`drawCenter`/`loadHighscore`/`saveHighscore`)

- [ ] **Step 1: Implementar persistência do recorde (com try/catch)**

```js
  function loadHighscore() {
    try { return parseInt(localStorage.getItem('RR.highscore') || '0', 10) || 0; }
    catch (e) { return 0; }
  }
  function saveHighscore() {
    if (G.score > G.highscore) {
      G.highscore = G.score;
      try { localStorage.setItem('RR.highscore', String(G.highscore)); } catch (e) {}
    }
  }
```

- [ ] **Step 2: Implementar as telas**

```js
  function drawCenter(ctx, t) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, cfg.W, cfg.PLAYFIELD_H);
    ctx.fillStyle = cfg.COLORS.text; ctx.textAlign = 'center'; ctx.font = '14px monospace';
    ctx.fillText(t, cfg.W / 2, cfg.PLAYFIELD_H / 2);
  }
  function drawStart(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, cfg.W, cfg.PLAYFIELD_H);
    ctx.fillStyle = cfg.COLORS.text; ctx.textAlign = 'center';
    ctx.font = '18px monospace'; ctx.fillText('RIVER RAID', cfg.W / 2, 70);
    ctx.font = '8px monospace';
    ctx.fillText('Setas: mover   Up/Down: velocidade', cfg.W / 2, 110);
    ctx.fillText('Espaco: atirar   P: pausa   M: som', cfg.W / 2, 124);
    ctx.fillText('RECORDE: ' + G.highscore, cfg.W / 2, 150);
    if (Math.floor(performance.now() / 500) % 2)
      ctx.fillText('ESPACO / TOQUE p/ jogar', cfg.W / 2, 180);
  }
  function drawGameOver(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, 0, cfg.W, cfg.PLAYFIELD_H);
    ctx.fillStyle = cfg.COLORS.text; ctx.textAlign = 'center';
    ctx.font = '16px monospace'; ctx.fillText('GAME OVER', cfg.W / 2, 80);
    ctx.font = '9px monospace';
    ctx.fillText('SCORE: ' + G.score, cfg.W / 2, 110);
    ctx.fillText('RECORDE: ' + G.highscore, cfg.W / 2, 126);
    if (Math.floor(performance.now() / 500) % 2)
      ctx.fillText('ESPACO / TOQUE p/ recomecar', cfg.W / 2, 160);
  }
```

- [ ] **Step 3: Verificar no navegador**

Abrir. Esperado: tela inicial com título, instruções, recorde e "ESPAÇO/TOQUE p/ jogar" piscando. Jogar, perder; surge GAME OVER com SCORE e RECORDE. Bater o recorde, recarregar a página (F5): o recorde persiste. **P** pausa/despausa mostrando "PAUSA".

- [ ] **Step 4: Commit**

```bash
git add src/game.js
git commit -m "feat: telas de inicio/game over/pausa e recorde persistente em localStorage"
```

---

## Task 11: Toque/mobile + polimento de escala

**Files:**
- Modify: `src/game.js` (controle de velocidade no toque), possivelmente `styles.css`

- [ ] **Step 1: No mobile, acelerar com o botão e ter velocidade base sem segurar**

O botão "▲" já mapeia para `input.up`. Garantir que, sem segurar nada, a velocidade volta ao base (já implementado na Task 8). Sem mudança de código necessária além de confirmar — se o botão "▲" não estiver acelerando, revisar `bindTouch` na Task 4.

- [ ] **Step 2: Verificar responsividade e toque (emulação de dispositivo)**

Abrir no navegador, DevTools → Toggle device toolbar (modo celular, ex. iPhone). Recarregar. Esperado:
- Overlay de toque visível (◀ ▶ ▲ ●); botões respondem (mover, acelerar, atirar) com multitoque (mover e atirar juntos).
- Canvas escala mantendo a proporção 192:256, nitidez pixelada, sem barras de rolagem.
- Tocar na tela inicial começa o jogo; tocar no game over recomeça.

- [ ] **Step 3: Ajustes finos (se necessário)**

Se os botões cobrirem demais o playfield em telas pequenas, reduzir `.tbtn` para `48px` em `styles.css` via media query:
```css
@media (max-height: 500px) { .tbtn { width: 44px; height: 44px; font-size: 18px; } }
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: polimento de controles de toque e escala responsiva"
```

---

## Task 12: Verificação end-to-end + README final

**Files:**
- Modify: `README.md` (se algo mudou)

- [ ] **Step 1: Rodar a suíte de testes**

Run: `npm test`
Expected: PASS — todos os testes de `rules.test.js` e `world.test.js` verdes.

- [ ] **Step 2: Checklist manual no navegador (desktop)**

Abrir `index.html` por duplo-clique (protocolo `file://`) e validar, sem erros no console:
- [ ] Tela START aparece e inicia com Espaço.
- [ ] Mover (←/→), acelerar/desacelerar (↑/↓) com som de motor variando.
- [ ] Atirar destrói navio(30)/heli(60)/jato(100)/posto(80); pontuação sobe.
- [ ] Reabastecer voando sobre o posto (sem atirar).
- [ ] Combustível baixo: barra pisca vermelho + beep; zerar = perde vida.
- [ ] Ponte: destruir dá 500, vira checkpoint, dificuldade sobe (rio estreita / mais inimigos).
- [ ] Morrer por terra/inimigo/ponte/sem-combustível → respawn na última ponte (invuln piscando).
- [ ] 3 mortes → GAME OVER; recomeçar com Espaço.
- [ ] Recorde persiste após F5.
- [ ] P pausa; M muda o som.

- [ ] **Step 3: Checklist manual no mobile (emulação)**

- [ ] Botões de toque visíveis e funcionais; jogo jogável só com toque.
- [ ] Escala correta mantendo proporção.

- [ ] **Step 4: Commit final**

```bash
git add -A
git commit -m "docs: verificação end-to-end e ajustes finais do README"
```

---

## Self-Review (autor do plano)

**Spec coverage:**
- Rio procedural + scroll + colisão margens → Task 3. Ilhas → `nextSlice` (Task 3).
- Combustível (dreno/refill/alerta) → `rules` (Task 2) + integração (Task 8) + beep (Task 9).
- Pontes-checkpoint + dificuldade progressiva → Task 8 (`collisions`/`difficultyParams`).
- Inimigos (navio/heli/jato) + pontuação clássica → Task 7 + Task 8 (SCORES em `config`).
- Vidas + respawn na última ponte → `checkpoint`/`restoreCheckpoint` (Task 8), com PRNG serializável (Task 2) e snapshot do mundo (Task 3).
- Loop timestep fixo + estados START/PLAYING/PAUSED/GAMEOVER → Task 1 + Task 8.
- Pixel art moderno (192×256, escala pixelada) → Task 1 (`styles.css`) + sprites Task 5.
- Áudio (motor/tiro/explosão/alerta) → Task 9.
- Input teclado + toque → Task 4 + Task 11.
- Telas + recorde localStorage (try/catch) → Task 10.
- Robustez (audio ausente, localStorage falha, clamp de dt, largura mínima jogável) → Tasks 1/9/10/2-3.

**Placeholder scan:** Os "stubs" de `drawStart`/`drawGameOver`/`loadHighscore`/`saveHighscore` e o stub de `RR.audio` são intencionais e explicitamente substituídos/removidos nas Tasks 9–10 (não são lacunas do plano). Códigos temporários de verificação são sempre marcados para remoção.

**Type consistency:** Nomes conferidos entre tasks — `RR.world.createWorld`, `world.boxHitsTerrain`, `world.advanceTo`, `world.dropBelow`, `world.snapshot/restore`, `world.setWidthMax`, `world.sliceAtIndex`, `world.drawWorld`; `RR.rules.{clamp,aabb,drainFuel,refuel,isLowFuel,scoreFor,difficultyParams,makeRng,worldToScreenY,screenToWorldY}`; `RR.entities.{createPlayer,updatePlayer,playerHitbox,drawPlayer,createBullet,updateBullet,drawBullet,createExplosion,updateExplosion,drawExplosion,createEnemy,updateEnemy,enemyScreenBox,drawEnemy,createBridge,bridgeScreenBox,drawBridge}`; `RR.audio.{resume,shoot,explosion,setEngine,lowFuel,toggleMute,isMuted}`; `RR.input.{state,consumeStart,consumePause,consumeMute}`. Consistentes.
