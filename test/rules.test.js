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
