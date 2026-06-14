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

  RR.entities = { createPlayer, updatePlayer, playerHitbox, drawPlayer,
    createBullet, updateBullet, drawBullet,
    createExplosion, updateExplosion, drawExplosion };
})();
