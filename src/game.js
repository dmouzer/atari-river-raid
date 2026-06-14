(function () {
  'use strict';
  const RR = window.RR;
  const STEP = 1 / 60;

  function boot() {
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    let acc = 0, last = performance.now();

    const world = RR.world.createWorld(RR.config, RR.config.SEED);
    let cameraY = 0;

    function update(dt) {
      cameraY += 80 * dt;
      world.advanceTo(cameraY + RR.config.PLAYFIELD_H);
      world.dropBelow(Math.floor(cameraY / RR.config.SLICE_H) - 1);
    }
    function render() {
      RR.world.drawWorld(ctx, world, cameraY, RR.config);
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
