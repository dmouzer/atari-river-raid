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
  Object.freeze(config.SCORES);
  Object.freeze(config.COLORS);
  Object.freeze(config);
  root.RR = root.RR || {};
  root.RR.config = config;
  if (typeof module !== 'undefined' && module.exports) module.exports = config;
})(typeof window !== 'undefined' ? window : globalThis);
