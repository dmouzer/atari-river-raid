(function () {
  'use strict';
  window.RR = window.RR || {};
  const RR = window.RR;

  const state = { left: false, right: false, up: false, down: false, fire: false };
  let startEdge = false; // borda: start/confirma (Enter/Espaço/toque) consumida uma vez
  let pauseEdge = false, muteEdge = false;

  const KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'fire'
  };

  function onKey(down) {
    return function (e) {
      const act = KEYMAP[e.code];
      if (act) { state[act] = down; e.preventDefault(); }
      if (down && (e.code === 'Enter' || e.code === 'Space')) startEdge = true;
      if (down && e.code === 'KeyP') pauseEdge = true;
      if (down && e.code === 'KeyM') muteEdge = true;
    };
  }
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));

  // Toque: habilita o overlay e liga botões a ações de estado
  function bindTouch() {
    const hasTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    const overlay = document.getElementById('touch');
    if (!hasTouch || !overlay) return;
    overlay.classList.remove('hidden');
    const hold = (id, act) => {
      const el = document.getElementById(id);
      const set = (v) => (ev) => { ev.preventDefault(); state[act] = v; if (v) startEdge = true; };
      el.addEventListener('touchstart', set(true), { passive: false });
      el.addEventListener('touchend', set(false), { passive: false });
      el.addEventListener('touchcancel', set(false), { passive: false });
    };
    hold('btn-left', 'left'); hold('btn-right', 'right');
    hold('btn-accel', 'up'); hold('btn-fire', 'fire');
    // toque em qualquer lugar do canvas também confirma telas
    document.getElementById('game').addEventListener('touchstart', (ev) => {
      ev.preventDefault(); startEdge = true;
    }, { passive: false });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindTouch);
  else bindTouch();

  // consumidores leem flags de borda uma única vez
  function consumeStart() { const v = startEdge; startEdge = false; return v; }
  function consumePause() { const v = pauseEdge; pauseEdge = false; return v; }
  function consumeMute() { const v = muteEdge; muteEdge = false; return v; }

  RR.input = { state, consumeStart, consumePause, consumeMute };
})();
