(function () {
  'use strict';
  window.RR = window.RR || {};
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

  // INIMIGOS — tipo: 'ship' | 'heli' | 'jet' | 'fuel' | 'bridge'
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

  RR.entities = { createPlayer, updatePlayer, playerHitbox, drawPlayer,
    createBullet, updateBullet, drawBullet,
    createExplosion, updateExplosion, drawExplosion,
    createEnemy, updateEnemy, enemyScreenBox, drawEnemy,
    createBridge, bridgeScreenBox, drawBridge };
})();
