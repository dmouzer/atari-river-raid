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
