(function () {
  'use strict';
  window.RR = window.RR || {};
  const RR = window.RR;

  function draw(ctx, sprite, x, y) {
    const p = sprite.p, pal = sprite.pal;
    x = Math.round(x); y = Math.round(y);
    for (let r = 0; r < p.length; r++) {
      const line = p[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(x + c, y + r, 1, 1);
      }
    }
  }

  // Avião do jogador (14x14). B=corpo, C=cockpit, J=jato/escapamento
  const player = { w: 14, h: 14, pal: { B: '#e6e6e6', C: '#3aa0ff', J: '#ff8a3a' }, p: [
    '......BB......',
    '......BB......',
    '.....BBBB.....',
    '.....BCCB.....',
    '....BBCCBB....',
    'B...BBCCBB...B',
    'BB.BBBCCBBB.BB',
    'BBBBBBBBBBBBBB',
    'BBBBBBBBBBBBBB',
    '...BBBBBBBB...',
    '....BB..BB....',
    '....BB..BB....',
    '....JB..BJ....',
    '.....J..J.....'
  ]};

  // Navio (16x8). H=casco, D=convés
  const ship = { w: 16, h: 8, pal: { H: '#b0413e', D: '#e0c060' }, p: [
    '................',
    '...DDDD..DDDD...',
    '..HHHHHHHHHHHH..',
    '.HHHHHHHHHHHHHH.',
    '.HHHHHHHHHHHHHH.',
    '..HHHHHHHHHHHH..',
    '...HHHHHHHHHH...',
    '................'
  ]};

  // Helicóptero (14x10) com 2 frames de hélice (R=rotor, B=corpo, G=vidro)
  function heli(frame) {
    const rotor = frame % 2 === 0 ? 'RRRRRRRRRRRRRR' : '..RR......RR..';
    return { w: 14, h: 10, pal: { R: '#cccccc', B: '#2f7d3a', G: '#9fe0ff' }, p: [
      rotor,
      '......B.......',
      '...BBBBBBB....',
      '..BBGGGBBBB...',
      '..BBGGGBBBBBBB',
      '..BBBBBBBB....',
      '...BBBBBB.....',
      '....B...B.....',
      '...BBB.BBB....',
      '..............'
    ]};
  }

  // Jato inimigo (16x8) — F=fuselagem, W=asa
  const jet = { w: 16, h: 8, pal: { F: '#d0d0d0', W: '#8aa0b0' }, p: [
    '.......FF.......',
    '......FFFF......',
    'WWWWWFFFFFFWWWWW',
    'WWWWWFFFFFFWWWWW',
    '......FFFF......',
    '.....F.FF.F.....',
    '................',
    '................'
  ]};

  // Posto de combustível (12x10) — marca "F". T=tanque, F=letra
  const fuel = { w: 12, h: 10, pal: { T: '#d23b3b', F: '#ffffff' }, p: [
    'TTTTTTTTTTTT',
    'TTTTTTTTTTTT',
    'TT.FFFF...TT',
    'TT.F......TT',
    'TT.FFF....TT',
    'TT.F......TT',
    'TT.F......TT',
    'TTTTTTTTTTTT',
    'TTTTTTTTTTTT',
    '.T.T..T.T.T.'
  ]};

  RR.sprites = { draw, player, ship, heli, jet, fuel };
})();
