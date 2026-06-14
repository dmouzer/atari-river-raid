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
