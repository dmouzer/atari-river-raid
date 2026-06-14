(function (root) {
  'use strict';
  const RR = (typeof window !== 'undefined' ? window : globalThis).RR;
  const rules = RR.rules;

  function copySlice(s) {
    return { centerX: s.centerX, width: s.width,
      island: s.island ? { x: s.island.x, w: s.island.w } : null };
  }

  function nextSlice(prev, cfg, rng, widthMax) {
    const wMax = widthMax || cfg.WIDTH_MAX;
    let width = prev.width + (rng() * 2 - 1) * cfg.WIDTH_STEP;
    width = rules.clamp(width, cfg.WIDTH_MIN, wMax);
    let centerX = prev.centerX + (rng() * 2 - 1) * cfg.CENTER_STEP;
    const half = width / 2;
    centerX = rules.clamp(centerX, half, cfg.W - half);

    let island = prev.island ? { x: prev.island.x, w: prev.island.w } : null;
    if (!island) {
      if (width >= cfg.WIDTH_MAX - 12 && rng() < cfg.ISLAND_START_CHANCE) {
        const iw = width - 2 * cfg.ISLAND_MIN_CHANNEL;
        if (iw >= 6) island = { x: centerX - iw / 2, w: iw };
      }
    } else if (rng() < cfg.ISLAND_END_CHANCE) {
      island = null;
    }
    if (island) {
      const maxIw = width - 2 * cfg.ISLAND_MIN_CHANNEL;
      if (maxIw < 6) island = null;
      else { island.w = Math.min(island.w, maxIw); island.x = centerX - island.w / 2; }
    }
    return { centerX, width, island };
  }

  function createWorld(cfg, seed) {
    let rng = rules.makeRng(seed);
    let slices = [];      // slices[0] == índice baseIndex
    let baseIndex = 0;
    let cur = { centerX: cfg.W / 2, width: cfg.WIDTH_MAX, island: null };
    let widthMax = cfg.WIDTH_MAX;

    function setWidthMax(w) { widthMax = w; }

    function ensure(uptoIndex) {
      while (baseIndex + slices.length <= uptoIndex) {
        cur = nextSlice(cur, cfg, rng, widthMax);
        slices.push(copySlice(cur));
      }
    }
    function dropBelow(index) {
      while (baseIndex < index && slices.length > 0) { slices.shift(); baseIndex++; }
    }
    function advanceTo(worldYTop) {
      ensure(Math.ceil(worldYTop / cfg.SLICE_H) + 1);
    }
    function sliceAtIndex(i) {
      const k = i - baseIndex;
      return (k >= 0 && k < slices.length) ? slices[k] : null;
    }
    function boxHitsTerrain(box) {
      const i0 = Math.floor(box.y / cfg.SLICE_H);
      const i1 = Math.floor((box.y + box.h) / cfg.SLICE_H);
      for (let i = i0; i <= i1; i++) {
        const s = sliceAtIndex(i);
        if (!s) continue;
        const left = s.centerX - s.width / 2, right = s.centerX + s.width / 2;
        if (box.x < left || box.x + box.w > right) return true;
        if (s.island && box.x < s.island.x + s.island.w && box.x + box.w > s.island.x) return true;
      }
      return false;
    }
    function snapshot() {
      return { slices: slices.map(copySlice), baseIndex, cur: copySlice(cur),
        rngState: rng.state(), widthMax };
    }
    function restore(snap) {
      slices = snap.slices.map(copySlice);
      baseIndex = snap.baseIndex;
      cur = copySlice(snap.cur);
      widthMax = snap.widthMax;
      rng = rules.makeRng(0); rng.setState(snap.rngState);
    }

    return { ensure, dropBelow, advanceTo, sliceAtIndex, boxHitsTerrain,
      snapshot, restore, setWidthMax,
      get baseIndex() { return baseIndex; },
      get slices() { return slices; } };
  }

  function drawWorld(ctx, w, cameraY, cfg) {
    const C = cfg.COLORS, ph = cfg.PLAYFIELD_H;
    // fundo = terra
    ctx.fillStyle = C.land; ctx.fillRect(0, 0, cfg.W, ph);
    const i0 = Math.floor(cameraY / cfg.SLICE_H);
    const i1 = Math.ceil((cameraY + ph) / cfg.SLICE_H);
    for (let i = i0; i <= i1; i++) {
      const s = w.sliceAtIndex(i);
      if (!s) continue;
      const worldY = i * cfg.SLICE_H;
      const screenY = rules.worldToScreenY(worldY, cameraY, ph) - cfg.SLICE_H;
      const left = s.centerX - s.width / 2;
      // água
      ctx.fillStyle = C.water;
      ctx.fillRect(Math.round(left), Math.round(screenY), Math.round(s.width), cfg.SLICE_H);
      // borda escura nas margens
      ctx.fillStyle = C.landDark;
      ctx.fillRect(Math.round(left) - 2, Math.round(screenY), 2, cfg.SLICE_H);
      ctx.fillRect(Math.round(left + s.width), Math.round(screenY), 2, cfg.SLICE_H);
      // ilha
      if (s.island) {
        ctx.fillStyle = C.land;
        ctx.fillRect(Math.round(s.island.x), Math.round(screenY), Math.round(s.island.w), cfg.SLICE_H);
      }
    }
  }

  const api = { createWorld, nextSlice, drawWorld };
  root.RR = root.RR || {};
  root.RR.world = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
