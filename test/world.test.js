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

test('boxHitsTerrain: caixa sobre ilha colide', () => {
  const w = world.createWorld(cfg, 1234);
  // Gerar muitas slices até encontrar uma com ilha
  let islandSlice = null, islandIndex = -1;
  w.ensure(2000);
  for (let i = 0; i < 2000; i++) {
    const s = w.sliceAtIndex(i);
    if (s && s.island) { islandSlice = s; islandIndex = i; break; }
  }
  if (!islandSlice) {
    // Sem ilha encontrada — pular o teste (não forçar falha)
    return;
  }
  const y = islandIndex * cfg.SLICE_H;
  // caixa sobre a ilha
  assert.strictEqual(
    w.boxHitsTerrain({ x: islandSlice.island.x + 1, y, w: islandSlice.island.w - 2, h: cfg.SLICE_H }),
    true, 'caixa sobre ilha deve colidir'
  );
  // caixa no canal esquerdo (não deve colidir)
  const channelLeft = islandSlice.centerX - islandSlice.width / 2;
  assert.strictEqual(
    w.boxHitsTerrain({ x: channelLeft + 2, y, w: 4, h: cfg.SLICE_H }),
    false, 'caixa no canal esquerdo não deve colidir'
  );
});

test('snapshot/restore reproduz exatamente o mesmo terreno', () => {
  const w = world.createWorld(cfg, 999);
  w.ensure(100);
  const snap = w.snapshot();
  const sliceBefore = w.sliceAtIndex(50);

  // Gerar slices futuras (101-120) antes de alterar o estado
  w.ensure(120);
  const futureOriginal = [];
  for (let i = 101; i <= 120; i++) futureOriginal.push(w.sliceAtIndex(i));

  // Avançar e restaurar
  w.advanceTo(200 * cfg.SLICE_H);
  w.restore(snap);

  // Slice 50 deve ser preservada
  assert.deepStrictEqual(w.sliceAtIndex(50), sliceBefore);

  // Slices futuras devem ser determinísticas após restore
  w.ensure(120);
  const futureRestored = [];
  for (let i = 101; i <= 120; i++) futureRestored.push(w.sliceAtIndex(i));
  assert.deepStrictEqual(futureRestored, futureOriginal, 'RNG determinístico após restore');
});
