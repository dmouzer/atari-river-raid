(function () {
  'use strict';
  const RR = window.RR;
  const STEP = 1 / 60;

  function boot() {
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    let acc = 0, last = performance.now();

    const cfg = RR.config;
    const rules = RR.rules;
    const world = RR.world.createWorld(cfg, cfg.SEED);
    let cameraY = 0;

    const player = RR.entities.createPlayer(cfg);

    function update(dt) {
      cameraY += 80 * dt;
      world.advanceTo(cameraY + cfg.PLAYFIELD_H);
      world.dropBelow(Math.floor(cameraY / cfg.SLICE_H) - 1);

      RR.entities.updatePlayer(player, RR.input.state, dt, cfg);

      const hb = RR.entities.playerHitbox(player, cfg);
      const wy = rules.screenToWorldY(hb.y + hb.h, cameraY, cfg.PLAYFIELD_H);
      const worldBox = { x: hb.x, y: wy, w: hb.w, h: hb.h };
      if (world.boxHitsTerrain(worldBox)) {
        // colisão com terreno: reposicionar (morte será implementada em task futura)
        console.log('player hit terrain');
        player.x = cfg.W / 2 - player.w / 2;
      }
    }
    function render() {
      RR.world.drawWorld(ctx, world, cameraY, cfg);
      RR.entities.drawPlayer(ctx, player);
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
