(function () {
  'use strict';
  window.RR = window.RR || {};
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
    if (rules.isLowFuel(G.fuel, cfg.FUEL_MAX, cfg.FUEL_LOW) && G.fuel > 0) {
      G._lowBeep = (G._lowBeep || 0) - dt;
      if (G._lowBeep <= 0) { RR.audio.lowFuel(); G._lowBeep = 0.6; }
    }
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

    collisions(dt);
    cleanup();
  }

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

  function collisions(dt) {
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
    let pendingKill = false;
    for (const e of G.enemies) {
      if (e.dead) continue;
      const eb = E.enemyScreenBox(e, G.cameraY, cfg);
      if (!rules.aabb(phb, eb)) continue;
      if (e.type === 'fuel') { G.fuel = rules.refuel(G.fuel, dt, cfg.FUEL_REFILL, cfg.FUEL_MAX); }
      else pendingKill = true;
    }
    for (const br of G.bridges) {
      if (br.dead) continue;
      if (rules.aabb(phb, E.bridgeScreenBox(br, G.cameraY, cfg))) pendingKill = true;
    }
    if (G.fuel <= 0) pendingKill = true;
    if (pendingKill) killPlayer();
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

  RR.Game = G;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
