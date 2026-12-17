// Super Santa: an original side-scrolling platformer mode for Santa's Tower Climb.
// Run right, jump on elves, bump gift blocks, and slide down the chimney at the end of each level.
// Uses the main page's canvas, input and helpers (ctx, W, H, keys, left(), right(), jumpK(), store,
// beep, drawElf, drawCane, roundRect, T, safeTop, safeBottom). Everything here lives inside SS.
(function () {
  'use strict';
  const TS = 32, ROWS = 18;              // tile size, level height in tiles
  const LVH = TS * ROWS;
  const G_UP = 0.33, G_DOWN = 0.6, MAXFALL = 11;
  const RUN = 4.2, JUMP = 11.2, SPRING = 17, STOMP = 8.5, TURBO_JUMP = 21;

  // ---------------------------------------------------------------------------
  // Level pieces: 9 rows each (the bottom half of the level). Same gifts, elves and powers as the tower. Legend:
  //  #  ground          =  ice block        G  gift block (3 gifts)     C/H/N gift block with candy cane / heart / glowing power
  //  o  gift            c  candy cane       h  heart                    R  glowing power gift
  //  e  elf             p  running elf      s  snowball-throwing elf    b  hopping elf
  //  ^  icicles         T  spring           m  moving platform (sideways)  u  lift (up and down)
  //  k  checkpoint      F  chimney (finish)
  const PIECES = {
    start: [
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '##########',
      '##########'],
    flat: [
      '............',
      '............',
      '............',
      '............',
      '...o.o.o....',
      '............',
      '.........e..',
      '############',
      '############'],
    blocks: [
      '..............',
      '..............',
      '..............',
      '.....=G=G=....',
      '..............',
      '..............',
      '..o........e..',
      '##############',
      '##############'],
    gap: [
      '............',
      '............',
      '............',
      '............',
      '....ooo.....',
      '............',
      '............',
      '####...#####',
      '####...#####'],
    stairs: [ // up and back down, with a landing strip so jumping off the top is safe
      '....................',
      '....................',
      '..........o.........',
      '.........####.......',
      '.......o.####.o.....',
      '......#########.....',
      '....o.#########..o..',
      '####################',
      '####################'],
    floaters: [ // ice stones over solid snow: hop up for the gifts, nothing to fall into
      '................',
      '.......ooo......',
      '..ooo.......ooo.',
      '.====..===..====',
      '................',
      '................',
      '................',
      '################',
      '################'],
    penguins: [
      '..............',
      '..............',
      '..............',
      '..............',
      '...o..o..o....',
      '..............',
      '.....p.....p..',
      '##############',
      '##############'],
    snowman: [
      '..............',
      '..............',
      '..............',
      '....=GG=......',
      '..............',
      '..............',
      '.........s....',
      '##############',
      '##############'],
    spikes: [
      '..............',
      '..............',
      '..............',
      '..............',
      '.....ooo......',
      '..............',
      '.....^^^......',
      '##############',
      '##############'],
    spikes2: [
      '................',
      '................',
      '................',
      '......oooo......',
      '................',
      '................',
      '......^^^^......',
      '################',
      '################'],
    spring: [
      '............',
      '............',
      '.....ooo....',
      '............',
      '............',
      '............',
      '..T.........',
      '############',
      '############'],
    owls: [
      '..............',
      '..............',
      '..............',
      '......b.......',
      '..............',
      '..o.o.o.o.o...',
      '..............',
      '##############',
      '##############'],
    moving: [ // a safe ice stone in the middle; the moving platform up high carries a gift bonus
      '..................',
      '..................',
      '..........ooo.....',
      '..................',
      '....m.............',
      '..................',
      '.......===........',
      '###............###',
      '###............###'],
    lift: [
      '..............',
      '..........ooo.',
      '..........===.',
      '..............',
      '..............',
      '..............',
      '....u.........',
      '##############',
      '##############'],
    checkpoint: [
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '...k....',
      '########',
      '########'],
    power: [
      '............',
      '............',
      '............',
      '....C...H...',
      '............',
      '............',
      '............',
      '############',
      '############'],
    nose: [
      '............',
      '............',
      '....N.......',
      '............',
      '............',
      '............',
      '.........e.e',
      '############',
      '############'],
    bigpit: [ // wide stepping stones
      '..............',
      '..............',
      '..............',
      '.....ooo......',
      '..............',
      '..o........o..',
      '.=====..=====.',
      '##..........##',
      '##..........##'],
    elves: [
      '................',
      '................',
      '................',
      '....=G==G=......',
      '................',
      '................',
      '...e....e....e..',
      '################',
      '################'],
    finish: [
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '.......F......',
      '##############',
      '##############'],
  };

  const WORLDS = [
    { name: 'Snowy Village', sky: ['#7cc4f2', '#dff2ff'], hill: '#eef6ff', hill2: '#cfe4f5', top: '#ffffff', soil: '#7a5238', soil2: '#5e3d29', block: '#9fd3ff', music: 'world1' },
    { name: 'Candy Forest', sky: ['#ff9fc8', '#ffe8f2'], hill: '#ffd1e6', hill2: '#f7b3d2', top: '#fff0f6', soil: '#6b3b2a', soil2: '#4f2a1d', block: '#ffc2dc', music: 'world2' },
    { name: 'Northern Lights', sky: ['#0b1638', '#24356e'], hill: '#2d4380', hill2: '#1d2d5c', top: '#d9f1ff', soil: '#38527f', soil2: '#283e66', block: '#7fd6ff', music: 'world3' },
  ];
  // 9 levels: 3 per world, getting a little harder each time (still friendly: falls only cost a heart)
  const LEVELS = [
    { w: 0, name: 'First Snow',      pieces: 'start flat blocks gap flat spring checkpoint flat power stairs gap flat finish' },
    { w: 0, name: 'Gift Hill',       pieces: 'start blocks stairs gap elves checkpoint spring floaters flat nose flat finish' },
    { w: 0, name: 'Penguin Pond',    pieces: 'start flat penguins gap blocks checkpoint power penguins floaters stairs flat finish' },
    { w: 1, name: 'Lollipop Lane',   pieces: 'start blocks spikes flat moving checkpoint elves spring stairs gap flat finish' },
    { w: 1, name: 'Gumdrop Gully',   pieces: 'start flat snowman gap spikes checkpoint power moving floaters elves flat finish' },
    { w: 1, name: 'Sugar Swing',     pieces: 'start owls blocks moving spikes checkpoint lift snowman nose bigpit elves flat finish' },
    { w: 2, name: 'Aurora Steps',    pieces: 'start flat owls stairs spikes2 checkpoint lift moving penguins snowman flat finish' },
    { w: 2, name: 'Frosty Fortress', pieces: 'start power elves spikes2 bigpit checkpoint moving snowman owls lift penguins flat finish' },
    { w: 2, name: 'North Pole',      pieces: 'start nose elves bigpit spikes2 checkpoint snowman moving owls power floaters lift penguins stairs flat finish' },
  ];
  const MAX_HEARTS = 5, GIFTS_PER_LIFE = 20, TURBO_NEED = 20;
  const POWER_KEYS = ['shield', 'jump', 'magnet', 'slow'];
  const RIDE = { sleigh: { tiles: 22, speed: 6, cd: 1800 }, rocket: { tiles: 40, speed: 8, cd: 3600 } };
  const GIFT_COLORS = ['#e0483e', '#3e8ee0', '#9b4fe0', '#e0a93e', '#2fb36b'];

  // ---------------------------------------------------------------------------
  let L, grid, cols, items, enemies, platforms, shots, foes, particles, popups;
  let s, camX, frames, hearts, gifts, score, pw, invuln, checkpoint, levelIndex, phase, phaseT, prevJump, coyote, jumpBuf;
  let turbo, ride, rideCD, shotCD, fails = 0, chimneyX = 1e9;
  let pinatas = [], bumps = {}, shake = 0, freeze = 0, giftChain = 0, lastGiftF = -99, bestCombo = 0;

  const solidCh = ch => ch === '#' || ch === '=' || ch === '-' || ch === 'G' || ch === 'C' || ch === 'H' || ch === 'N';
  const tileAt = (c, r) => (r < 0 ? '.' : r >= ROWS ? '.' : c < 0 || c >= cols ? '#' : grid[r][c]);
  const solidAt = (c, r) => solidCh(tileAt(c, r));
  const randPower = () => POWER_KEYS[Math.floor(Math.random() * POWER_KEYS.length)];

  function build(i) {
    L = LEVELS[i]; levelIndex = i;
    const rows = Array.from({ length: ROWS }, () => '');
    pinatas = []; bumps = {};
    let at = 0;
    for (const name of L.pieces.split(' ')) {
      const p = PIECES[name], w = p[0].length;
      if (name === 'flat' || name === 'floaters') pinatas.push({ x: (at + Math.floor(w / 2)) * TS, y: (ROWS - 6) * TS, w: 34, h: 38, hp: 3, swing: 0, sv: 0, flash: 0, cd: 0, hue: (at * 37) % 360 });
      at += w;
      for (let r = 0; r < ROWS; r++) rows[r] += r < ROWS - 9 ? '.'.repeat(w) : p[r - (ROWS - 9)];
    }
    cols = rows[0].length;
    grid = rows.map(r => r.split(''));
    items = []; enemies = []; platforms = []; shots = []; foes = []; particles = []; popups = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
      const ch = grid[r][c], x = c * TS, y = r * TS;
      const put = () => { grid[r][c] = '.'; };
      const elf = (kind, vx) => enemies.push({ t: kind, x: x + 7, y: y + 8, w: 18, h: 24, vx, vy: 0, cd: 100 + (c % 5) * 20 });
      if (ch === 'o') { items.push({ type: 'gift', x: x + 8, y: y + 8, w: 16, h: 16, color: GIFT_COLORS[(c * 7 + r) % 5], hue: (c * 47 + r * 23) % 360 }); put(); }
      else if (ch === 'c' || ch === 'h' || ch === 'R') { items.push({ type: ch === 'c' ? 'cane' : ch === 'h' ? 'heart' : randPower(), x: x + 8, y: y + 8, w: 16, h: 16 }); put(); }
      else if (ch === 'e') { elf('elf', -0.9); put(); }
      else if (ch === 'p') { elf('runner', -1.9); put(); }
      else if (ch === 's') { elf('thrower', 0); put(); }
      else if (ch === 'b') { elf('hopper', -0.7); put(); }
      else if (ch === 'm') { platforms.push({ x: x, y: y + 10, w: TS * 3, h: 14, x0: x, x1: x + TS * 7, vx: 1.2, vy: 0 }); put(); }
      else if (ch === 'u') { platforms.push({ x: x, y: y + 10, w: TS * 3, h: 14, y0: y - TS * 5, y1: y + 10, vy: -1, vx: 0 }); put(); }
      else if (ch === 'k') { items.push({ type: 'check', x: x + 8, y: y - 34, w: 16, h: 66, on: false }); put(); }
      else if (ch === 'F') { items.push({ type: 'chimney', x: x - 8, y: y - 64, w: 52, h: 96 }); chimneyX = x; put(); }
    }
  }

  function placeSanta(x, y) {
    s = { x, y, w: 24, h: 34, vx: 0, vy: 0, ground: false, face: 1, plat: null, chute: 0, sx: 1, sy: 1, run: 0, combo: 0, wasGround: false };
  }

  const SS = {
    LEVELS, WORLDS,
    unlocked() { return Math.min(LEVELS.length, Math.max(1, +store.get('ss-unlocked') || 1)); },
    best(i) { return +store.get('ss-best-' + i) || 0; },
    stars(i) { return +store.get('ss-stars-' + i) || 0; },
    get index() { return levelIndex || 0; },
    get world() { return WORLDS[LEVELS[levelIndex || 0].w]; },
    phase: () => phase,

    start(i) {
      build(i); placeSanta(TS * 2, (ROWS - 2) * TS - 34);
      camX = 0; frames = 0; hearts = MAX_HEARTS; gifts = 0; score = 0; invuln = 0;
      pw = { shield: 0, jump: 0, magnet: 0, slow: 0, cane: 0 };
      turbo = 0; ride = null; rideCD = { sleigh: 0, rocket: 0 }; shotCD = 0;
      checkpoint = { x: s.x, y: s.y }; phase = 'play'; phaseT = 0; prevJump = true; coyote = 0; jumpBuf = 0;
      fails = 0; shake = 0; freeze = 0; giftChain = 0; bestCombo = 0;
      this.totalGifts = items.filter(it => it.type === 'gift').length + countGiftBlocks() * 3;
      popups.push({ text: `World ${L.w + 1}-${i % 3 + 1}: ${L.name}`, x: 0, y: 150, t: 150, big: true, screen: true });
      if (TOUCH) popups.push({ text: 'Slide ◀ ▶ to run · Swipe ⬆ to jump', x: 0, y: 190, t: 170, screen: true });
      Music.play(WORLDS[L.w].music);
    },

    // tap / T: Turbo Jump once it is charged (every 20 jumps), same as the tower
    tap() {
      if (phase !== 'play' || ride || turbo < TURBO_NEED) return;
      turbo = 0; s.vy = -TURBO_JUMP; s.ground = false; s.plat = null; s.turboFx = 60; s.sx = 0.65; s.sy = 1.4; shake = 6;
      for (let i = 0; i < 20; i++) particles.push({ x: s.x + 12, y: s.y + s.h, vx: (Math.random() - .5) * 8, vy: Math.random() * 3, t: 30, c: i % 2 ? '#ffe27a' : '#7ab8ff' });
      popups.push({ text: '⚡ TURBO JUMP!', x: 0, y: 170, t: 80, big: true, screen: true });
      beep(200, 2000, 0.5, 'sawtooth', 0.07);
    },

    // 5 quick jumps: reindeer sleigh, 10: Santa Rocket. Both fly Santa forward through the level.
    ride(kind) {
      if (phase !== 'play' || ride) return;
      if (rideCD[kind] > 0) {
        popups.push({ text: `${kind === 'rocket' ? '🚀' : '🛷'} recharging: ${Math.ceil(rideCD[kind] / 60)}s`, x: 0, y: 200, t: 70, screen: true });
        if (kind === 'rocket' && rideCD.sleigh === 0) this.ride('sleigh');
        return;
      }
      const R = RIDE[kind];
      const stop = Math.min(s.x + R.tiles * TS, chimneyX - 7 * TS);
      if (stop <= s.x + TS * 3) { popups.push({ text: 'Almost at the chimney: run!', x: 0, y: 200, t: 70, screen: true }); return; }
      ride = { kind, t: 0, stop, speed: R.speed };
      s.vx = 0; s.vy = 0; s.plat = null; s.chute = 0;
      popups.push({ text: kind === 'rocket' ? '🚀 SANTA ROCKET!' : '🦌 Ho ho ho! Sleigh ride! 🛷', x: 0, y: 170, t: 100, big: true, screen: true });
      beep(kind === 'rocket' ? 120 : 300, 900, 0.6, 'sawtooth', 0.06);
    },

    update() {
      frames++;
      if (phase === 'win') { winAnim(); return; }
      if (phase !== 'play') return;
      shake *= 0.85; if (shake < 0.3) shake = 0;
      // squash & stretch eases back to normal
      s.sx += (1 - s.sx) * 0.18; s.sy += (1 - s.sy) * 0.18;
      for (const k in bumps) if (--bumps[k] <= 0) delete bumps[k];
      if (freeze > 0) { freeze--; tickFx(); return; } // tiny hit-stop on stomps
      if (invuln > 0) invuln--;
      for (const k in pw) if (pw[k] > 0) { pw[k]--; if (pw[k] === 0) popups.push({ text: `${POWER_INFO[k].icon} power is over`, x: s.x, y: s.y - 30, t: 60 }); }
      for (const k in rideCD) if (rideCD[k] > 0 && !ride) rideCD[k]--;
      if (shotCD > 0) shotCD--;
      const slowK = pw.slow > 0 ? 0.35 : 1;

      if (ride) updateRide();
      else {
        // ---- movement
        const acc = s.ground ? 0.55 : 0.38;
        if (left())  { s.vx = Math.max(s.vx - acc, -RUN); s.face = -1; }
        if (right()) { s.vx = Math.min(s.vx + acc, RUN); s.face = 1; }
        if (!left() && !right()) s.vx *= s.ground ? 0.78 : 0.95;
        if (Math.abs(s.vx) < 0.05) s.vx = 0;

        const j = jumpK();
        if (j && !prevJump) jumpBuf = 8;           // remember a jump pressed just before landing
        prevJump = j;
        if (s.ground) coyote = 7; else if (coyote > 0) coyote--;
        if (jumpBuf > 0) {
          jumpBuf--;
          if (coyote > 0) {
            s.vy = -(JUMP + Math.abs(s.vx) * 0.25) * (pw.jump > 0 ? 1.3 : 1); s.ground = false; s.plat = null; coyote = 0; jumpBuf = 0;
            s.sx = 0.72; s.sy = 1.3; dust(s.x + 12, s.y + s.h, 5);
            if (turbo < TURBO_NEED && ++turbo === TURBO_NEED) {
              popups.push({ text: T('⚡ TURBO READY! Press T', '⚡ TURBO READY! Tap the screen'), x: 0, y: 200, t: 110, big: true, screen: true });
              beep(600, 1800, 0.35, 'triangle', 0.07);
            } else beep(330, 760, 0.12, 'square', 0.04);
          }
        }
        s.vy += (s.vy < 0 && j) ? G_UP : G_DOWN;
        if (s.vy > MAXFALL) s.vy = MAXFALL;
        if (s.chute > 0) { s.chute--; if (s.vy > 2) s.vy = 2; }

        for (const p of platforms) {
          if (p.vx) { p.x += p.vx * slowK; if (p.x < p.x0 || p.x > p.x1) p.vx *= -1; }
          if (p.vy) { p.y += p.vy * slowK; if (p.y < p.y0 || p.y > p.y1) p.vy *= -1; }
        }
        if (s.plat) { s.x += s.plat.vx * slowK; s.y += s.plat.vy * slowK; }

        const fallV = s.vy;
        moveX(s); moveY(s, true);
        if (s.ground) s.chute = 0;
        platformLand();
        if (s.ground && !s.wasGround) { // landing: squash, puff of snow, combo ends
          const k = Math.min(1, fallV / 14);
          s.sx = 1 + 0.35 * k; s.sy = 1 - 0.3 * k;
          if (fallV > 5) dust(s.x + 12, s.y + s.h, 4 + Math.round(6 * k));
          if (fallV > 15) shake = Math.max(shake, 4);
          s.combo = 0;
        }
        s.wasGround = s.ground;
        if (s.ground) { s.run += Math.abs(s.vx) * 0.17; if (Math.abs(s.vx) > 3.4 && frames % 7 === 0) dust(s.x + 12 - s.face * 8, s.y + s.h, 1); }
        else s.run += 0.05;
        // star piñatas: bonk them to burst out gifts
        for (const pn of pinatas) {
          pn.sv += -pn.swing * 0.05; pn.sv *= 0.96; pn.swing += pn.sv; if (pn.flash > 0) pn.flash--; if (pn.cd > 0) pn.cd--;
          if (pn.hp > 0 && pn.cd === 0 && overlap(s, { x: pn.x - pn.w / 2, y: pn.y - pn.h / 2, w: pn.w, h: pn.h })) hitPinata(pn);
        }        if (s.turboFx > 0) { s.turboFx--; particles.push({ x: s.x + 12 + (Math.random() - .5) * 10, y: s.y + s.h, vx: 0, vy: 1, t: 20, c: '#ffe27a' }); }

        // ---- falling into a pit
        if (s.y > LVH + 40) { loseHeart(true); if (phase !== 'play') return; }
        // ---- icicles
        if (touchTile(s, '^') && invuln <= 0 && pw.shield <= 0) hurt();
      }

      // ---- candy cane blaster: fires by itself at the closest elf (same as the tower)
      if (pw.cane > 0 && shotCD === 0) autoFire();

      // ---- items
      for (const it of items) {
        if (it.gone) continue;
        if (it.pop) { it.y += it.vy; it.x += it.vx || 0; it.spin = (it.spin || 0) + (it.vx || 0.1) * 0.08; it.vy += 0.4; if (it.type === 'gift' && it.vy > 2) { it.gone = true; continue; } }
        if (it.mover) {
          it.vy = Math.min(it.vy + 0.4, 8); it.x += it.vx; moveYItem(it);
          if (solidAt(Math.floor((it.x + (it.vx > 0 ? it.w : 0)) / TS), Math.floor((it.y + it.h / 2) / TS))) it.vx *= -1;
        }
        if (pw.magnet > 0 && it.type === 'gift' && !it.pop) { // gifts fly to Santa
          const dx = s.x + 12 - it.x - 8, dy = s.y + 17 - it.y - 8, d = Math.hypot(dx, dy);
          if (d < 170) { it.x += dx / d * 6; it.y += dy / d * 6; }
        }
        if (it.pop || !overlap(s, it)) continue; // gifts bursting out are already counted
        if (it.type === 'gift') { it.gone = true; getGift(it.x + 8, it.y + 8, it.color); }
        else if (it.type === 'check') {
          if (!it.on) { it.on = true; checkpoint = { x: it.x - 4, y: it.y + 66 - 34 - 2 }; popups.push({ text: '⭐ Checkpoint!', x: it.x, y: it.y - 10, t: 80 }); Music.jingle('checkpoint'); }
        }
        else if (it.type === 'chimney') { if (!ride) win(it); }
        else { it.gone = true; takePower(it); }
      }

      // ---- elves
      for (const e of enemies) {
        if (e.dead) { e.dt--; e.y += e.vy; e.vy += 0.5; continue; }
        if (Math.abs(e.x - s.x) > W + 120) continue; // only wake up near Santa
        const sp = slowK;
        if (e.t === 'elf' || e.t === 'runner' || e.t === 'hopper') {
          e.vy = Math.min(e.vy + 0.5 * sp, 10);
          const ox = e.x; e.x += e.vx * sp;
          if (hitsWall(e)) { e.x = ox; e.vx *= -1; }
          const vy = e.vy; e.vy *= sp; moveY(e, false); if (!e.ground) e.vy = vy;
          if (e.t === 'hopper' && e.ground && --e.cd <= 0) { e.vy = -9; e.cd = 70; }
          if (e.t !== 'runner' && e.ground) { // walkers turn around at edges
            const ahead = Math.floor((e.x + (e.vx > 0 ? e.w + 2 : -2)) / TS), below = Math.floor((e.y + e.h + 4) / TS);
            if (!solidAt(ahead, below)) e.vx *= -1;
          }
          if (e.y > LVH + 60) { e.dead = true; e.dt = 0; }
        } else if (e.t === 'thrower') {
          e.dir = s.x < e.x ? -1 : 1;
          if ((e.cd -= sp) <= 0 && Math.abs(e.x - s.x) < 320) {
            e.cd = 200;
            foes.push({ x: e.x + 9, y: e.y + 6, vx: e.dir * (1.6 + Math.abs(s.x - e.x) / 170), vy: -6, r: 5 });
            beep(250, 180, 0.1, 'triangle', 0.03);
          }
        }
        if (!overlap(s, e)) continue;
        if (ride || pw.shield > 0) { squash(e, true); continue; }
        if (s.vy > 0 && s.y + s.h - e.y < 16) { // stomp
          s.combo++; bestCombo = Math.max(bestCombo, s.combo);
          squash(e, false, 100 * Math.min(8, s.combo)); s.vy = jumpK() ? -JUMP : -STOMP; s.ground = false;
          s.sx = 0.75; s.sy = 1.3; freeze = 3; shake = Math.max(shake, 3);
          if (s.combo >= 2) popups.push({ text: `🔥 COMBO x${s.combo}!`, x: 0, y: 230, t: 70, big: true, screen: true });
        } else if (invuln <= 0) hurt(e.x < s.x ? 1 : -1);
      }
      enemies = enemies.filter(e => !e.dead || e.dt > -60);

      // ---- snowballs from throwing elves
      for (const f of foes) {
        f.x += f.vx * slowK; f.y += f.vy * slowK; f.vy += 0.25 * slowK;
        if (f.y > LVH || solidAt(Math.floor(f.x / TS), Math.floor(f.y / TS))) { f.gone = true; burst(f.x, f.y, '#fff'); continue; }
        if (overlap(s, { x: f.x - 5, y: f.y - 5, w: 10, h: 10 })) { f.gone = true; if (!ride && pw.shield <= 0 && invuln <= 0) hurt(f.vx > 0 ? 1 : -1); }
      }
      foes = foes.filter(f => !f.gone);

      // ---- candy canes in flight
      for (const c of shots) {
        c.t++; c.x += c.vx; c.y += c.vy; c.rot += 0.45 * Math.sign(c.vx || 1);
        if (solidAt(Math.floor(c.x / TS), Math.floor(c.y / TS)) || c.t > 70) { c.gone = true; continue; }
        for (const e of enemies) if (!e.dead && overlap({ x: c.x - 6, y: c.y - 6, w: 12, h: 12 }, e)) { squash(e, true); c.gone = true; break; }
        for (const f of foes) if (Math.hypot(f.x - c.x, f.y - c.y) < 14) { f.gone = true; c.gone = true; burst(f.x, f.y, '#fff'); }
      }
      shots = shots.filter(c => !c.gone);

      tickFx();
      // camera: look ahead in the running direction
      const viewW = W / scale();
      const target = s.x + s.w / 2 - viewW * (0.42 - s.face * 0.06);
      camX += (target - camX) * (ride ? 0.3 : 0.12);
      camX = Math.max(0, Math.min(cols * TS - viewW, camX));
    },

    draw() {
      const sc = scale(), viewW = W / sc, top = levelTop(sc);
      const Wd = WORLDS[L.w];
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, Wd.sky[0]); g.addColorStop(1, Wd.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      drawBackdrop(Wd, sc, top);

      ctx.save();
      ctx.translate(shake ? (Math.random() - .5) * shake * 2 : 0, top + (shake ? (Math.random() - .5) * shake * 2 : 0)); ctx.scale(sc, sc); ctx.translate(-Math.round(camX), 0);
      const c0 = Math.max(0, Math.floor(camX / TS) - 1), c1 = Math.min(cols, Math.ceil((camX + viewW) / TS) + 1);
      for (let r = 0; r < ROWS; r++) for (let c = c0; c < c1; c++) drawTile(grid[r][c], c, r, Wd);
      for (const p of platforms) drawPlatform(p, Wd);
      for (const it of items) if (!it.gone && it.x + 60 > camX && it.x < camX + viewW + 20) drawThing(it);
      for (const e of enemies) if (e.x + 40 > camX && e.x < camX + viewW + 40) drawEnemy(e);
      ctx.fillStyle = '#fff';
      for (const f of foes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
      for (const c of shots) drawCane(c.x, c.y, c.rot, 1.2);
      for (const pn of pinatas) if (pn.x + 60 > camX && pn.x - 60 < camX + viewW) drawPinata(pn);
      for (const q of particles) {
        ctx.globalAlpha = Math.max(0, q.t / (q.life || 30)); ctx.fillStyle = q.c;
        if (q.r) { ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1.4 - q.t / (q.life || 30) * 0.6), 0, 7); ctx.fill(); }
        else if (q.conf) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.t * 0.3); ctx.fillRect(-3, -1.5, 6, 3); ctx.restore(); }
        else ctx.fillRect(q.x, q.y, 4, 4);
      }
      ctx.globalAlpha = 1;
      if (phase !== 'win' || phaseT < 50) {
        const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
        if (ride) drawVehicleFor(ride.kind, cx, cy, frames, 'back');
        drawHero();
        if (ride) drawVehicleFor(ride.kind, cx, cy, frames, 'front');
      }
      for (const q of popups) if (!q.screen) {
        ctx.globalAlpha = Math.min(1, q.t / 25); ctx.textAlign = 'center'; ctx.font = 'bold 15px -apple-system, sans-serif';
        ctx.fillStyle = '#000'; ctx.fillText(q.text, q.x + 11, q.y + 1); ctx.fillStyle = '#ffe27a'; ctx.fillText(q.text, q.x + 10, q.y);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      const bottom = top + LVH * sc;
      if (bottom < H) { ctx.fillStyle = Wd.soil2; ctx.fillRect(0, bottom, W, H - bottom); }
      if (pw.slow > 0) { ctx.fillStyle = 'rgba(160,220,255,.12)'; ctx.fillRect(0, 0, W, H); }
      drawHUD();
    },

    overLines() {
      if (phase === 'win') {
        const st = this.lastStars;
        return [[`🎉 Level clear! ${L.name}`, 28, '#7dff9e'],
          ['⭐'.repeat(st) + '☆'.repeat(3 - st), 34, '#ffe27a'],
          [`🎁 ${gifts} gifts   ·   Score ${score}` + (bestCombo >= 2 ? `   ·   🔥 x${bestCombo}` : ''), 18, '#fff'],
          [levelIndex + 1 < LEVELS.length ? `Next: ${LEVELS[levelIndex + 1].name}` : '🎅 You saved Christmas! All levels done!', 15, '#bcd']];
      }
      return [['The elves got Santa!', 28, '#ff8a9a'], [`World ${L.w + 1}-${levelIndex % 3 + 1}: ${L.name}`, 18, '#fff'],
        [`🎁 ${gifts} gifts   ·   Score ${score}`, 16, '#bcd'], ['Try again: star poles save your spot!', 14, '#bcd']];
    },
    playLabel() { return phase === 'win' ? (levelIndex + 1 < LEVELS.length ? '▶  NEXT LEVEL' : '▶  PLAY AGAIN') : '▶  TRY AGAIN'; },
    again() { this.start(phase === 'win' && levelIndex + 1 < LEVELS.length ? levelIndex + 1 : levelIndex); },

    // test helpers
    get _s() { return s; }, get _enemies() { return enemies; }, get _items() { return items; }, get _hearts() { return hearts; },
    get _gifts() { return gifts; }, get _pw() { return pw; }, get _cols() { return cols; }, get _turbo() { return turbo; }, get _ride() { return ride; },
    get _grid() { return grid; }, get _pinatas() { return pinatas; }, get _combo() { return s.combo; }, get _bestCombo() { return bestCombo; }, get _shots() { return shots; }, get _checkpoint() { return checkpoint; }, get _platforms() { return platforms; },
    _set(o) { if ('hearts' in o) hearts = o.hearts; if ('turbo' in o) turbo = o.turbo; if ('invuln' in o) invuln = o.invuln; if (o.pw) Object.assign(pw, o.pw); if (o.rideCD) Object.assign(rideCD, o.rideCD); },
    _place(x, y) { s.x = x; s.y = y; s.vx = 0; s.vy = 0; },
  };

  // ---------------------------------------------------------------------------
  function countGiftBlocks() { let n = 0; for (const r of grid) for (const ch of r) if (ch === 'G') n++; return n; }
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  // zoom so the playable lower 14 rows fill the screen (the empty top of the level may go off-screen)
  function scale() { return Math.max(1, Math.min(TOUCH ? 1.6 : 1.45, (H - safeTop - safeBottom - 70) / (TS * 14))); }
  function levelTop(sc) { return H - safeBottom - LVH * sc; }

  function getGift(x, y, color) {
    gifts++; score += 25; spark(x, y, color || '#ffe27a');
    giftChain = frames - lastGiftF < 45 ? Math.min(giftChain + 1, 14) : 0; lastGiftF = frames;
    const pf = 1 + giftChain * 0.06; beep(880 * pf, 1320 * pf, 0.07, 'triangle', 0.05);
    if (gifts % GIFTS_PER_LIFE === 0) {
      if (hearts < MAX_HEARTS) { hearts++; popups.push({ text: `${gifts} gifts! Santa +1 life ❤️`, x: 0, y: 200, t: 110, big: true, screen: true }); }
      else { score += 300; popups.push({ text: `${gifts} gifts! +300`, x: 0, y: 200, t: 90, big: true, screen: true }); }
      beep(660, 1760, 0.35, 'triangle', 0.08);
    }
  }
  function takePower(it) {
    const info = POWER_INFO[it.type];
    for (let i = 0; i < 10; i++) particles.push({ x: it.x + 8, y: it.y + 8, vx: (Math.random() - .5) * 5, vy: -Math.random() * 4, t: 30, c: it.type === 'cane' ? (i % 2 ? '#e0283c' : '#fff') : info.color });
    if (it.type === 'heart') {
      if (hearts < MAX_HEARTS) { hearts++; popups.push({ text: 'Extra Life! ❤️', x: 0, y: 200, t: 90, big: true, screen: true }); }
      else { score += 200; popups.push({ text: 'Full health! +200', x: 0, y: 200, t: 90, big: true, screen: true }); }
    } else {
      pw[it.type] = info.dur; score += 50;
      popups.push({ text: it.type === 'cane' ? '🍬 Candy Cane Blaster! 10s' : `${info.icon} ${info.name}`, x: 0, y: 200, t: 100, big: true, screen: true });
    }
    beep(400, 1600, 0.4, 'sine', 0.09);
  }
  function autoFire() {
    const sx = s.x + 12, sy = s.y + 14;
    let best = null, bd = Infinity;
    for (const e of enemies) {
      if (e.dead) continue;
      const ex = e.x + 9, ey = e.y + 12, dx = ex - sx, dy = ey - sy;
      if (Math.abs(dx) > 330 || Math.abs(dy) > 130) continue;
      const d = Math.hypot(dx, dy * 1.5); if (d < bd) { bd = d; best = { x: ex, y: ey }; }
    }
    const dir = best ? (best.x >= sx ? 1 : -1) : s.face;
    let vx = dir * 11, vy = 0;
    if (best) { const dx = best.x - sx, dy = best.y - sy, len = Math.hypot(dx, dy) || 1; vx = dx / len * 11; vy = dy / len * 11; if (!ride) s.face = dir; }
    shots.push({ x: sx + dir * 12, y: sy, vx, vy, rot: 0, t: 0 });
    shotCD = 12; beep(1100, 600, 0.07, 'square', 0.03);
  }
  function updateRide() {
    const r = ride; r.t++;
    const cruise = (ROWS - 8) * TS; // fly above the obstacles
    s.y += (cruise - s.y) * 0.1; s.vy = 0;
    s.x += r.speed;
    if (r.kind === 'rocket') particles.push({ x: s.x + 8, y: s.y + s.h + 34, vx: -2 - Math.random() * 2, vy: (Math.random() - .5), t: 22, c: Math.random() < .5 ? '#ffb02e' : '#ff5a2e' });
    else if (r.t % 4 === 0) particles.push({ x: s.x, y: s.y + 30, vx: -1, vy: 0.3, t: 30, c: '#ffe27a' });
    if (s.x >= r.stop) {
      // land: find the next column with ground under it, float down with a parachute
      let c = Math.floor((s.x + 12) / TS);
      while (c < cols - 1 && !(solidAt(c, ROWS - 2) && solidAt(c + 1, ROWS - 2))) c++;
      s.x = c * TS + 4; s.vy = 0; s.vx = 0; s.chute = 240; s.ground = false;
      rideCD[r.kind] = RIDE[r.kind].cd; ride = null; invuln = 60;
      popups.push({ text: 'Land safely! 🎅', x: 0, y: 200, t: 70, screen: true });
    }
  }

  function hitsWall(o) {
    const r0 = Math.floor(o.y / TS), r1 = Math.floor((o.y + o.h - 1) / TS);
    const c = Math.floor((o.vx > 0 ? o.x + o.w : o.x) / TS);
    for (let r = r0; r <= r1; r++) if (solidAt(c, r)) return true;
    return false;
  }
  function moveX(o) {
    o.x += o.vx;
    const r0 = Math.floor(o.y / TS), r1 = Math.floor((o.y + o.h - 1) / TS);
    if (o.vx > 0) { const c = Math.floor((o.x + o.w) / TS); for (let r = r0; r <= r1; r++) if (solidAt(c, r)) { o.x = c * TS - o.w; o.vx = 0; break; } }
    else if (o.vx < 0) { const c = Math.floor(o.x / TS); for (let r = r0; r <= r1; r++) if (solidAt(c, r)) { o.x = (c + 1) * TS; o.vx = 0; break; } }
    if (o.x < 0) { o.x = 0; o.vx = 0; }
  }
  function moveY(o, isSanta) {
    o.y += o.vy; o.ground = false;
    const c0 = Math.floor(o.x / TS), c1 = Math.floor((o.x + o.w - 1) / TS);
    if (o.vy > 0) {
      const r = Math.floor((o.y + o.h) / TS);
      for (let c = c0; c <= c1; c++) {
        const ch = tileAt(c, r);
        if (solidCh(ch)) { o.y = r * TS - o.h; o.vy = 0; o.ground = true; if (isSanta) o.plat = null; break; }
        if (ch === 'T' && isSanta && (o.y + o.h) - r * TS < 16) { o.y = r * TS - o.h; o.vy = -SPRING; boing(c, r); break; }
      }
    } else if (o.vy < 0) {
      const r = Math.floor(o.y / TS);
      for (let c = c0; c <= c1; c++) if (solidAt(c, r)) { o.y = (r + 1) * TS; o.vy = 0; if (isSanta) bump(c, r); break; }
    }
  }
  function moveYItem(it) {
    it.y += it.vy;
    const r = Math.floor((it.y + it.h) / TS), c = Math.floor((it.x + it.w / 2) / TS);
    if (it.vy > 0 && solidAt(c, r)) { it.y = r * TS - it.h; it.vy = 0; }
  }
  function platformLand() {
    if (s.vy < 0) return;
    for (const p of platforms) {
      const feet = s.y + s.h;
      if (s.x + s.w > p.x + 2 && s.x < p.x + p.w - 2 && feet >= p.y - 1 && feet - s.vy - (p.vy || 0) <= p.y + 6) {
        s.y = p.y - s.h; s.vy = 0; s.ground = true; s.plat = p; s.chute = 0; return;
      }
    }
    if (s.plat) s.plat = null;
  }
  function touchTile(o, ch) {
    const c0 = Math.floor((o.x + 3) / TS), c1 = Math.floor((o.x + o.w - 3) / TS), r0 = Math.floor((o.y + 6) / TS), r1 = Math.floor((o.y + o.h - 1) / TS);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tileAt(c, r) === ch) return true;
    return false;
  }
  // Santa bumps a gift block from below
  function bump(c, r) {
    const ch = grid[r][c];
    if (ch !== '#') bumps[r * 10000 + c] = 10;
    const x = c * TS, y = r * TS;
    if (ch === 'G') {
      grid[r][c] = '-';
      for (let i = 0; i < 3; i++) {
        const col = GIFT_COLORS[(c + i) % 5];
        items.push({ type: 'gift', x: x + 8, y: y - 20, w: 16, h: 16, color: col, hue: (c * 47 + i * 120) % 360, pop: true, vy: -7 - i * 1.5, vx: (i - 1) * 1.2 });
        getGift(x + 16, y - 10, col);
      }
      score += 30;
    } else if (ch === 'C' || ch === 'H' || ch === 'N') {
      grid[r][c] = '-';
      const type = ch === 'C' ? 'cane' : ch === 'H' ? 'heart' : randPower();
      items.push({ type, mover: true, x: x + 8, y: y - 20, w: 16, h: 16, vx: 1.2, vy: -4 });
      beep(600, 1200, 0.15, 'triangle', 0.05);
    } else beep(150, 120, 0.05, 'square', 0.03);
    for (const e of enemies) if (!e.dead && e.y + e.h >= y - 2 && e.y + e.h <= y + 4 && e.x + e.w > x && e.x < x + TS) squash(e, true);
  }
  function boing(c, r) { grid[r][c] = 't'; setTimeout(() => { if (grid[r] && grid[r][c] === 't') grid[r][c] = 'T'; }, 150); beep(200, 900, 0.2, 'sine', 0.06); }

  function squash(e, flip, pts = 100) {
    e.dead = true; e.dt = 0; e.flip = flip; e.vy = flip ? -6 : 0; e.vx = 0; if (!flip) e.squash = true;
    if (e.t === 'hopper') pts *= 3; // golden elves are worth more
    score += pts; popups.push({ text: '+' + pts, x: e.x, y: e.y - 6, t: 45 });
    burst(e.x + e.w / 2, e.y + e.h / 2, ELF_LOOK[e.t].suit);
    for (let i = 0; i < 6; i++) particles.push({ x: e.x + 9, y: e.y + 12, vx: (Math.random() - .5) * 5, vy: -Math.random() * 4, t: 30, r: 3, c: '#fff' });
    beep(flip ? 900 : 500 + (s ? s.combo : 0) * 120, 120, 0.15, 'square', 0.05);
  }
  function hurt(dir = -s.face) {
    if (invuln > 0 || pw.shield > 0 || ride) return;
    loseHeart(false, dir);
  }
  function loseHeart(fell, dir = -s.face) {
    hearts--; fails++; shake = 9; freeze = 5; s.combo = 0;
    beep(400, 90, 0.35, 'sawtooth', 0.05);
    if (hearts <= 0) { phase = 'lose'; phaseT = 0; Music.stop(); Music.jingle('lose'); if (typeof SS.onEnd === 'function') SS.onEnd(); return; }
    if (fell) {
      placeSanta(checkpoint.x, checkpoint.y - 40); camX = Math.max(0, checkpoint.x - 120);
      popups.push({ text: `Oops! ${hearts} ❤️ left`, x: 0, y: 170, t: 90, screen: true });
    } else { s.vy = -6; s.vx = dir * 4; popups.push({ text: `Ouch! ${hearts} ❤️ left`, x: s.x, y: s.y - 20, t: 60 }); }
    invuln = 110;
  }
  function win(ch) {
    phase = 'win'; phaseT = 0; s.vx = 0; s.vy = 0; s.x = ch.x + ch.w / 2 - s.w / 2; s.y = ch.y - s.h;
    score += gifts * 5 + hearts * 100;
    const ratio = gifts / Math.max(1, SS.totalGifts);
    SS.lastStars = 1 + (ratio >= 0.5 ? 1 : 0) + (ratio >= 0.85 && fails === 0 ? 1 : 0);
    if (score > SS.best(levelIndex)) store.set('ss-best-' + levelIndex, score);
    if (SS.lastStars > SS.stars(levelIndex)) store.set('ss-stars-' + levelIndex, SS.lastStars);
    if (levelIndex + 2 > SS.unlocked()) store.set('ss-unlocked', Math.min(LEVELS.length, levelIndex + 2));
    Music.stop(); Music.jingle('win');
  }
  function winAnim() {
    phaseT++;
    if (phaseT < 50) s.y += 1.4; // slide down the chimney
    if (phaseT % 2 === 0) particles.push({ x: s.x + 12 + (Math.random() - .5) * 200, y: s.y - 160, vx: (Math.random() - .5) * 2, vy: Math.random() * 2, t: 60, life: 60, conf: true, c: `hsl(${(Math.random() * 360) | 0},90%,60%)` });
    if (phaseT % 6 === 0) spark(s.x + 12 + (Math.random() - 0.5) * 60, s.y - Math.random() * 60, ['#ffe27a', '#ff6b81', '#7dff9e'][phaseT % 3]);
    tickFx();
    if (phaseT === 80 && typeof SS.onEnd === 'function') SS.onEnd();
  }

  function spark(x, y, c) { for (let i = 0; i < 6; i++) particles.push({ x, y, vx: (Math.random() - .5) * 4, vy: (Math.random() - .8) * 4, t: 30, c }); }
  function burst(x, y, c) { for (let i = 0; i < 10; i++) particles.push({ x, y, vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 6, t: 25, c }); }
  function tickFx() {
    for (const q of particles) { q.x += q.vx; q.y += q.vy; q.vy += 0.15; q.t--; }
    particles = particles.filter(q => q.t > 0);
    for (const q of popups) { q.t--; if (!q.screen) q.y -= 0.5; }
    popups = popups.filter(q => q.t > 0);
  }
  // ---------------------------------------------------------------------------
  // drawing
  function drawBackdrop(Wd, sc, top) {
    const par = camX * 0.3;
    if (L.w === 2) { // aurora
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ['rgba(90,255,170,.16)', 'rgba(120,200,255,.13)', 'rgba(200,120,255,.10)'][i];
        ctx.beginPath(); ctx.moveTo(0, 120 + i * 40);
        for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 110 + i * 40 + Math.sin((x + frames * 0.6 + par + i * 90) * 0.012) * 40);
        ctx.lineTo(W, 260 + i * 40); ctx.lineTo(0, 260 + i * 40); ctx.fill();
      }
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 40; i++) ctx.fillRect((i * 97 - par * 0.2) % W + (i * 97 - par * 0.2 < 0 ? W : 0), (i * 53) % (top + 200), 2, 2);
    }
    // far hills
    const base = top + LVH * sc * 0.62;
    ctx.fillStyle = Wd.hill2;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 12) ctx.lineTo(x, base - 60 - Math.sin((x + par * 0.5) * 0.008) * 50 - Math.sin((x + par * 0.5) * 0.021) * 18);
    ctx.lineTo(W, H); ctx.fill();
    ctx.fillStyle = Wd.hill;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 12) ctx.lineTo(x, base + 10 - Math.sin((x + par) * 0.011 + 1) * 36);
    ctx.lineTo(W, H); ctx.fill();
    // scenery on the near hills
    for (let i = -1; i < 8; i++) {
      const wx = Math.floor((par * 1.0) / 160) * 160 + i * 160, x = wx - par * 1.0 + 40;
      const y = base + 10 - Math.sin((x + par) * 0.011 + 1) * 36;
      const k = Math.abs(Math.floor(wx / 160)) % 3;
      if (L.w === 0) k === 1 ? drawHouse(x, y) : drawPine(x, y, '#2f7d4f');
      else if (L.w === 1) k === 1 ? drawLolly(x, y) : drawCandyTree(x, y);
      else k === 1 ? drawIgloo(x, y) : drawPine(x, y, '#1f4f5a');
    }
    // falling snow
    ctx.fillStyle = L.w === 1 ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.7)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 131 + frames * 0.4 - par * 0.5) % W, y = (i * 71 + frames * (0.6 + (i % 3) * 0.3)) % H;
      ctx.fillRect(x < 0 ? x + W : x, y, 2, 2);
    }
  }
  function drawPine(x, y, c) {
    ctx.fillStyle = '#5b3a24'; ctx.fillRect(x - 3, y - 10, 6, 12);
    ctx.fillStyle = c;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x, y - 60 + i * 14); ctx.lineTo(x - 22 + i * 3, y - 18 + i * 4); ctx.lineTo(x + 22 - i * 3, y - 18 + i * 4); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.lineTo(x - 8, y - 46); ctx.lineTo(x + 8, y - 46); ctx.fill();
  }
  function drawHouse(x, y) {
    ctx.fillStyle = '#b5523b'; ctx.fillRect(x - 24, y - 34, 48, 34);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 30, y - 32); ctx.lineTo(x, y - 56); ctx.lineTo(x + 30, y - 32); ctx.fill();
    ctx.fillStyle = '#ffd35c'; ctx.fillRect(x - 15, y - 26, 10, 10); ctx.fillRect(x + 5, y - 26, 10, 10);
  }
  function drawCandyTree(x, y) {
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 40, 6, 42);
    ctx.fillStyle = '#e0283c'; for (let i = 0; i < 5; i++) ctx.fillRect(x - 3, y - 38 + i * 8, 6, 3);
    ctx.fillStyle = '#7ad19a'; ctx.beginPath(); ctx.arc(x, y - 48, 18, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff7eb6'; ctx.beginPath(); ctx.arc(x - 6, y - 52, 4, 0, 7); ctx.arc(x + 7, y - 46, 3, 0, 7); ctx.fill();
  }
  function drawLolly(x, y) {
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, y - 36, 4, 38);
    const cs = ['#ff5a8a', '#ffd35c', '#7ad1ff'];
    for (let i = 3; i > 0; i--) { ctx.fillStyle = cs[i % 3]; ctx.beginPath(); ctx.arc(x, y - 48, i * 5, 0, 7); ctx.fill(); }
  }
  function drawIgloo(x, y) {
    ctx.fillStyle = '#e9f6ff'; ctx.beginPath(); ctx.arc(x, y, 26, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#b8d9ef'; ctx.lineWidth = 1; for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, 26 - i * 8, Math.PI, 0); ctx.stroke(); }
    ctx.fillStyle = '#284a70'; ctx.beginPath(); ctx.arc(x + 8, y, 8, Math.PI, 0); ctx.fill();
  }

  function drawTile(ch, c, r, Wd) {
    if (ch === '.') return;
    const x = c * TS, y = r * TS;
    if (ch === '#') {
      const topOpen = !solidAt(c, r - 1);
      ctx.fillStyle = (c + r) % 2 ? Wd.soil : Wd.soil2; ctx.fillRect(x, y, TS, TS);
      // bevelled brick: light top-left edge, dark bottom-right edge, darker deeper down
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x, y, TS, 2); ctx.fillRect(x, y, 2, TS);
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x, y + TS - 3, TS, 3); ctx.fillRect(x + TS - 3, y, 3, TS);
      for (let k = 1; k < 3; k++) if (solidAt(c, r - k)) { ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fillRect(x, y, TS, TS); }
      if (!solidAt(c - 1, r) && c > 0) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x, y, 5, TS); }
      if (topOpen) {
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + 10, TS, 4); // shadow under the snow cap
        ctx.fillStyle = Wd.top; ctx.fillRect(x, y, TS, 10);
        ctx.beginPath(); ctx.arc(x + 8, y + 10, 5, 0, Math.PI); ctx.arc(x + 24, y + 10, 4, 0, Math.PI); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x, y, TS, 2.5);
      }
    } else if (ch === '=') { // icy ledge, like the tower's
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x + 4, y + 20, TS, 6); // drop shadow for depth
      ctx.fillStyle = '#9fc6e0'; ctx.fillRect(x, y + 2, TS, 16);
      ctx.fillStyle = '#6f9fc0'; ctx.fillRect(x, y + 14, TS, 4);
      ctx.fillStyle = '#e8f6ff'; ctx.fillRect(x, y, TS, 10);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(x, y, TS, 2);
      ctx.fillStyle = '#e8f6ff';
      for (let i = 0; i < 2; i++) { const ix = x + 6 + i * 14, len = 6 + ((c * 7 + i * 5) % 8); ctx.beginPath(); ctx.moveTo(ix, y + 17); ctx.lineTo(ix + 6, y + 17); ctx.lineTo(ix + 3, y + 17 + len); ctx.fill(); }
    } else if (ch === 'G' || ch === 'C' || ch === 'H' || ch === 'N') {
      const bt = bumps[r * 10000 + c] || 0, bob = Math.sin(frames * 0.1 + c) * 1.5 - Math.sin(bt / 10 * Math.PI) * 9;
      ctx.fillStyle = 'rgba(0,0,0,.2)'; roundRect(x + 5, y + 6 + bob, TS - 4, TS - 4, 5); ctx.fill(); // drop shadow
      ctx.shadowColor = '#ffd35c'; ctx.shadowBlur = 8 + Math.sin(frames * 0.12 + c) * 6;
      ctx.fillStyle = ch === 'G' ? '#e0483e' : ch === 'C' ? '#ff7eb6' : ch === 'H' ? '#ff5a6e' : '#c22d3a';
      roundRect(x + 2, y + 2 + bob, TS - 4, TS - 4, 5); ctx.fill();
      ctx.fillStyle = '#ffd35c'; ctx.fillRect(x + TS / 2 - 3, y + 2 + bob, 6, TS - 4); ctx.fillRect(x + 2, y + TS / 2 - 3 + bob, TS - 4, 6);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 5, y + 5 + bob, 6, 3); ctx.fillRect(x + 2, y + 2 + bob, TS - 4, 2);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 2, y + TS - 6 + bob, TS - 4, 4); ctx.fillRect(x + TS - 6, y + 2 + bob, 4, TS - 4);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffd35c'; ctx.beginPath(); ctx.ellipse(x + TS / 2 - 5, y + 2 + bob, 5, 3, -.4, 0, 7); ctx.ellipse(x + TS / 2 + 5, y + 2 + bob, 5, 3, .4, 0, 7); ctx.fill();
      if (ch !== 'G') { ctx.font = '12px -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('✦', x + TS / 2, y - 4 + bob); }
    } else if (ch === '-') {
      const bt = bumps[r * 10000 + c] || 0, by = y - Math.sin(bt / 10 * Math.PI) * 9;
      ctx.fillStyle = '#8a7f78'; roundRect(x + 2, by + 2, TS - 4, TS - 4, 5); ctx.fill();
      ctx.fillStyle = '#a39890'; ctx.fillRect(x + TS / 2 - 3, by + 2, 6, TS - 4);
    } else if (ch === '^') {
      ctx.fillStyle = '#cfefff';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * 8, y + TS); ctx.lineTo(x + i * 8 + 4, y + 8); ctx.lineTo(x + i * 8 + 8, y + TS); ctx.fill(); }
      ctx.fillStyle = 'rgba(80,160,220,.5)'; ctx.fillRect(x, y + TS - 3, TS, 3);
    } else if (ch === 'T' || ch === 't') {
      const sq = ch === 't' ? 8 : 0;
      ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i < 4; i++) { ctx.moveTo(x + 8, y + 14 + sq / 2 + i * (4 - sq / 8)); ctx.lineTo(x + 24, y + 16 + sq / 2 + i * (4 - sq / 8)); }
      ctx.stroke();
      ctx.fillStyle = '#e0283c'; roundRect(x + 2, y + 10 + sq, TS - 4, 6, 3); ctx.fill();
      ctx.fillStyle = '#5a6577'; ctx.fillRect(x + 4, y + TS - 4, TS - 8, 4);
    }
  }
  function drawPlatform(p, Wd) {
    ctx.fillStyle = 'rgba(0,0,0,.2)'; roundRect(p.x + 5, p.y + 8, p.w, p.h, 4); ctx.fill();
    ctx.fillStyle = '#8b5a3c'; roundRect(p.x, p.y, p.w, p.h, 4); ctx.fill();
    ctx.fillStyle = Wd.top; roundRect(p.x, p.y - 2, p.w, 6, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 1; i < 3; i++) ctx.fillRect(p.x + i * TS, p.y + 4, 2, p.h - 6);
  }

  function dust(x, y, n) { for (let i = 0; i < n; i++) particles.push({ x: x + (Math.random() - .5) * 16, y: y - 2, vx: (Math.random() - .5) * 2.4, vy: -Math.random() * 1.2, t: 22, life: 22, r: 2.5 + Math.random() * 2.5, c: 'rgba(255,255,255,.9)' }); }
  function hitPinata(pn) {
    pn.hp--; pn.cd = 18; pn.flash = 8; pn.sv += (s.vx >= 0 ? 0.12 : -0.12) + (Math.random() - .5) * 0.05;
    if (s.vy > 1) { s.vy = -STOMP; s.ground = false; } // bounce off the top; from below Santa keeps his jump
    const n = pn.hp > 0 ? 2 : 6;
    for (let i = 0; i < n; i++) {
      const hue = (pn.hue + i * 60) % 360;
      items.push({ type: 'gift', x: pn.x - 8, y: pn.y, w: 16, h: 16, hue, color: `hsl(${hue},80%,52%)`, pop: true, vy: -6 - Math.random() * 4, vx: (Math.random() - .5) * 6 });
      getGift(pn.x, pn.y, `hsl(${hue},90%,60%)`);
    }
    for (let i = 0; i < (pn.hp > 0 ? 8 : 40); i++) particles.push({ x: pn.x, y: pn.y, vx: (Math.random() - .5) * 8, vy: (Math.random() - .8) * 7, t: 50, life: 50, conf: true, c: `hsl(${(Math.random() * 360) | 0},90%,60%)` });
    shake = Math.max(shake, pn.hp > 0 ? 3 : 7);
    if (pn.hp > 0) { beep(500, 900, 0.12, 'triangle', 0.06); popups.push({ text: 'Bonk! 🎉', x: pn.x - 10, y: pn.y - 30, t: 40 }); }
    else {
      score += 300; popups.push({ text: '🪅 PIÑATA PARTY! +300', x: 0, y: 200, t: 100, big: true, screen: true });
      beep(400, 1800, 0.5, 'triangle', 0.08);
      if (Math.random() < 0.5) items.push({ type: randPower(), mover: true, x: pn.x - 8, y: pn.y, w: 16, h: 16, vx: 1.2, vy: -5 });
    }
  }

  // ---------- art: same cast as Santa's Mafia (mafia Santa, coloured elves, glowing gifts, star piñatas)
  const ELF_LOOK = {
    elf:     { suit: '#2a9d8f', hat: '#1b4332' },
    runner:  { suit: '#e63946', hat: '#ffb703' },
    thrower: { suit: '#4361ee', hat: '#e9f5ff' },
    hopper:  { suit: '#ffd166', hat: '#ff006e' }, // golden elf
  };
  // 3D look: a ball lit from the top-left
  function shade(x, y, r, light, dark) {
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, light); g.addColorStop(0.55, dark === undefined ? light : mix(light)); g.addColorStop(1, dark || light);
    return g;
  }
  function mix(c) { return c; }
  function tint(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
  const lighten = c => tint(c, 0.35), darken = c => tint(c, -0.4);
  function limb(x0, y0, x1, y1, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  function drawHero() {
    if (invuln > 0 && !ride && Math.floor(frames / 4) % 2) return;
    const cx = s.x + s.w / 2, fy = s.y + s.h, air = !s.ground && !ride, t = frames;
    if (!ride) { // soft shadow on the floor below, smaller and fainter the higher Santa is
      let gy = fy, r0 = Math.floor(fy / TS), c0 = Math.floor(cx / TS);
      for (let r = r0; r < ROWS; r++) if (solidAt(c0, r)) { gy = r * TS; break; } else if (r === ROWS - 1) gy = -1;
      if (gy > 0) { const h = Math.min(1, (gy - fy) / 200), sg = ctx.createRadialGradient(cx, gy, 1, cx, gy, 16 * (1 - h * 0.5));
        sg.addColorStop(0, `rgba(0,0,0,${0.35 * (1 - h)})`); sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(cx, gy, 17 * (1 - h * 0.5) * s.sx, 5 * (1 - h * 0.5), 0, 0, 7); ctx.fill(); }
    }
    if (s.chute > 0 && air) { // parachute
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx - 24, fy - 78); ctx.lineTo(cx - 6, fy - 40); ctx.moveTo(cx + 24, fy - 78); ctx.lineTo(cx + 6, fy - 40); ctx.stroke();
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e0283c'; ctx.beginPath(); ctx.moveTo(cx, fy - 78); ctx.arc(cx, fy - 78, 27, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4); ctx.closePath(); ctx.fill(); }
    }
    if (pw.shield > 0) {
      ctx.save(); ctx.translate(cx, fy - 22); ctx.rotate(t * 0.05); ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '12px serif'; ctx.textAlign = 'center'; ctx.fillText('⭐', 30, 4); ctx.fillText('⭐', -30, 4); ctx.restore();
    }
    if (pw.magnet > 0) { ctx.strokeStyle = `rgba(122,184,255,${.3 + Math.sin(t * 0.2) * .2})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, fy - 20, 36 + (t % 20), 0, 7); ctx.stroke(); }
    if (pw.jump > 0 && air) { ctx.fillStyle = 'rgba(255,170,60,.75)'; ctx.beginPath(); ctx.arc(cx + (Math.random() - .5) * 6, fy + 4, 4 + Math.random() * 3, 0, 7); ctx.fill(); }

    ctx.save(); ctx.translate(cx, fy);
    ctx.scale(s.sx, s.sy);
    if (!ride) ctx.rotate(Math.max(-0.16, Math.min(0.16, s.vx * 0.03)) + (air ? Math.max(-0.12, Math.min(0.12, s.vy * 0.012)) * s.face : 0));
    ctx.scale(ride ? 1 : s.face, 1);
    const moving = s.ground && Math.abs(s.vx) > 0.5 && !ride;
    const ph = s.run, sw = moving ? Math.sin(ph) : 0;
    const bob = moving ? -Math.abs(Math.cos(ph)) * 2.5 : air || ride ? 0 : Math.sin(t * 0.07) * 0.8;
    ctx.translate(0, bob);
    // legs + boots (tucked when jumping, sitting when riding)
    let b1, b2;
    if (ride) { b1 = [8, -8]; b2 = [12, -6]; }
    else if (air) { const up = s.vy < 0; b1 = [7, up ? -9 : -4]; b2 = [-6, up ? -3 : -1]; }
    else { b1 = [3 + sw * 7, -Math.max(0, -Math.cos(ph)) * 4 * (moving ? 1 : 0)]; b2 = [-3 - sw * 7, -Math.max(0, Math.cos(ph)) * 4 * (moving ? 1 : 0)]; }
    limb(-3, -13, b2[0], b2[1] - 3, 6, '#8d0f18');
    ctx.fillStyle = '#151515'; ctx.beginPath(); ctx.ellipse(b2[0] + 1.5, b2[1] - 1.5, 5, 3, 0, 0, 7); ctx.fill();
    // back arm
    const armSw = moving ? -sw * 0.9 : air ? -1.9 : 0.25;
    limb(-1, -25, -1 + Math.sin(armSw) * 10, -25 + Math.cos(armSw) * 10, 5, '#9c111c');
    // coat (round belly) with tail flapping
    ctx.fillStyle = shade(0, -21, 13, '#ff4d5a', '#8a0a14'); ctx.beginPath(); ctx.ellipse(0, -21, 12.5, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#a30f1b'; ctx.beginPath(); ctx.moveTo(-10, -16); ctx.quadraticCurveTo(-16 - Math.abs(s.vx) * 1.2, -8 + Math.sin(t * 0.4) * 2, -8, -10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(2, -32, 4, 21); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(5, -32, 1, 21);
    ctx.fillStyle = '#111'; ctx.fillRect(-12.5, -19, 25, 4); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(-12.5, -19, 25, 1);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(1, -20, 6, 6); ctx.fillStyle = '#111'; ctx.fillRect(3, -18, 2, 2);
    // front leg over the coat
    limb(3, -13, b1[0], b1[1] - 3, 6, '#a3121f');
    ctx.fillStyle = '#151515'; ctx.beginPath(); ctx.ellipse(b1[0] + 2, b1[1] - 1.5, 5.5, 3, 0, 0, 7); ctx.fill();
    // head (shaded), rosy cheek, friendly eye that blinks
    ctx.fillStyle = shade(3, -38, 9, '#ffe7cf', '#e8a882'); ctx.beginPath(); ctx.arc(3, -38, 8.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,120,.45)'; ctx.beginPath(); ctx.arc(8, -35, 2.6, 0, 7); ctx.fill();
    // fluffy beard with soft shading
    ctx.fillStyle = shade(4, -31, 10, '#ffffff', '#cfd8e6'); ctx.beginPath(); ctx.arc(4, -33, 8, 0, Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(-2, -34, 4, 0, 7); ctx.arc(10, -34, 4, 0, 7); ctx.arc(4, -28, 5, 0, 7); ctx.fill();
    // moustache
    ctx.fillStyle = '#f4f6fb'; ctx.beginPath(); ctx.ellipse(7, -34.5, 4, 2, -0.2, 0, 7); ctx.fill();
    const blink = (t + 40) % 200 < 6;
    if (blink) { ctx.strokeStyle = '#222'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(5, -40); ctx.lineTo(9, -40); ctx.stroke(); }
    else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(7, -40.5, 2.6, 3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a2a3a'; ctx.beginPath(); ctx.arc(7.8, -40.3, 1.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(8.3, -41, 0.6, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#eef1f6'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(4.5, -44.5); ctx.lineTo(9.5, -44); ctx.stroke(); // bushy brow
    ctx.fillStyle = shade(11.5, -37, 2.6, '#ff9d93', '#d65a50'); ctx.beginPath(); ctx.arc(11.5, -36.5, 2.4, 0, 7); ctx.fill();
    // floppy Santa hat: flops back when running, up when falling
    const flop = Math.max(-0.5, Math.min(0.6, -s.vx * 0.08 * (ride ? 0 : 1) + (air ? s.vy * 0.03 : 0))) + Math.sin(t * 0.15) * 0.05;
    ctx.save(); ctx.translate(2, -45);
    ctx.fillStyle = shade(0, -6, 12, '#ff4d5a', '#8a0a14');
    ctx.beginPath(); ctx.moveTo(-9, 1); ctx.quadraticCurveTo(-4, -16, -10 - 8 * Math.cos(flop), -8 - 10 * Math.sin(-flop) ); ctx.quadraticCurveTo(0, -10, 10, 1); ctx.closePath(); ctx.fill();
    const px = -10 - 8 * Math.cos(flop), py = -8 - 10 * Math.sin(-flop);
    ctx.fillStyle = shade(px, py, 4, '#ffffff', '#c9d3e3'); ctx.beginPath(); ctx.arc(px, py, 3.6, 0, 7); ctx.fill();
    ctx.fillStyle = shade(0, 0, 11, '#ffffff', '#cfd8e6'); roundRect(-10, -2, 21, 5.5, 2.7); ctx.fill();
    ctx.restore();
    // front arm + green mitten (holds a candy cane while the blaster is on)
    const fa = moving ? sw * 0.9 : air ? -2.3 : -0.25;
    const hx = 2 + Math.sin(fa) * 11, hy = -26 + Math.cos(fa) * 11;
    limb(2, -26, hx, hy, 5.5, '#d0202c');
    if (pw.cane > 0) drawCane(hx + 2, hy - 4, 0.3, 0.8);
    ctx.fillStyle = shade(hx, hy, 4, '#3fbf63', '#145a28'); ctx.beginPath(); ctx.arc(hx, hy, 3.6, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawElfArt(e) {
    const look = ELF_LOOK[e.t] || ELF_LOOK.elf;
    const cx = e.x + e.w / 2, fy = e.y + e.h;
    const dir = e.t === 'thrower' ? (e.dir || -1) : (e.vx > 0 ? 1 : -1);
    const ph = frames * (e.t === 'runner' ? 0.55 : 0.3) + e.x * 0.05;
    ctx.save();
    if (e.dead) ctx.globalAlpha = Math.max(0, 1 + e.dt / 40);
    ctx.translate(cx, fy);
    if (e.dead && e.squash) ctx.scale(1.45, 0.3);
    else if (e.dead && e.flip) { ctx.translate(0, -12); ctx.rotate(Math.PI + e.dt * 0.05); ctx.translate(0, 12); }
    else if (e.t === 'hopper' && !e.ground) ctx.scale(0.85, 1.15);
    if (!e.dead) { const sg = ctx.createRadialGradient(0, 0, 1, 0, 0, 12); sg.addColorStop(0, 'rgba(0,0,0,.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(0, 0, 12, 3.5, 0, 0, 7); ctx.fill(); }
    ctx.scale(dir, 1);
    const walking = !e.dead && e.t !== 'thrower', step = walking ? Math.sin(ph) * 4 : 0;
    const bob = walking ? -Math.abs(Math.cos(ph)) * 1.5 : 0;
    // boots
    ctx.fillStyle = '#6b3410'; ctx.beginPath(); ctx.ellipse(-3 + step, -2, 4, 2.6, 0, 0, 7); ctx.ellipse(4 - step, -2, 4, 2.6, 0, 0, 7); ctx.fill();
    ctx.translate(0, bob);
    // body
    ctx.fillStyle = e.flash > 0 ? '#fff' : shade(0, -10, 9, lighten(look.suit), darken(look.suit)); ctx.beginPath(); ctx.arc(0, -10, 8.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-8, -9, 16, 2.5);
    // head + both pointy ears
    ctx.fillStyle = shade(1, -21, 7, '#ffe7cf', '#e0a07a');
    ctx.beginPath(); ctx.arc(1, -21, 6.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, -22); ctx.lineTo(-11, -26 + Math.sin(ph) * 1); ctx.lineTo(-4, -18); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -22); ctx.lineTo(12, -26); ctx.lineTo(6, -18); ctx.fill();
    // angry eyes and brows
    ctx.fillStyle = '#111'; ctx.fillRect(1, -23, 2.2, 2.5); ctx.fillRect(4.5, -23, 2.2, 2.5);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(3.2, -24.4); ctx.moveTo(8, -26); ctx.lineTo(4.6, -24.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(4, -17.5, 1.6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    // floppy hat with pom-pom
    const tip = Math.sin(ph * 0.9) * 2.5;
    ctx.fillStyle = shade(0, -32, 9, lighten(look.hat), darken(look.hat)); ctx.beginPath(); ctx.moveTo(-6, -25); ctx.lineTo(8, -25); ctx.lineTo(-3 + tip, -38); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-3 + tip, -38, 2.5, 0, 7); ctx.fill(); roundRect(-7, -27, 16, 3.5, 1.7); ctx.fill();
    // extras per type
    if (e.t === 'thrower') { const wind = e.cd < 35 ? -8 : 0; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(9, -11 + wind, 4, 0, 7); ctx.fill(); }
    if (e.t === 'hopper') { ctx.fillStyle = `rgba(255,255,255,${.5 + Math.sin(frames * 0.2) * .5})`; ctx.fillRect(-12, -14, 3, 3); ctx.fillRect(10, -4, 3, 3); ctx.fillRect(-2, -42, 2.5, 2.5); }
    if (e.t === 'runner' && walking) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(-12 - i * 2, -16 + i * 5); ctx.lineTo(-18 - i * 3, -16 + i * 5); } ctx.stroke(); }
    ctx.restore();
  }
  function drawGiftArt(it) {
    const hue = it.hue != null ? it.hue : 0;
    const x = it.x + 8, y = it.y + 8 + (it.pop ? 0 : Math.sin(frames * 0.06 + it.x * 0.05) * 3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(it.pop ? it.spin || 0 : Math.sin(frames * 0.05 + it.x) * 0.12);
    ctx.shadowColor = `hsl(${hue},90%,60%)`; ctx.shadowBlur = 12;
    ctx.fillStyle = `hsl(${hue},80%,52%)`; ctx.fillRect(-8, -6, 14, 14);
    ctx.shadowBlur = 0;
    ctx.fillStyle = `hsl(${hue},75%,36%)`; ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(9, -8); ctx.lineTo(9, 6); ctx.lineTo(6, 8); ctx.fill(); // side
    ctx.fillStyle = `hsl(${hue},85%,68%)`; ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-5, -8); ctx.lineTo(9, -8); ctx.lineTo(6, -6); ctx.fill(); // top
    ctx.fillStyle = '#fff'; ctx.fillRect(-2.5, -6, 3, 14); ctx.fillRect(-8, -0.5, 14, 3);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-7, -5, 2, 11);
    ctx.beginPath(); ctx.ellipse(-4, -8, 4, 2.5, -.4, 0, 7); ctx.ellipse(4, -8, 4, 2.5, .4, 0, 7); ctx.fill();
    if ((frames + it.x) % 90 < 10) { ctx.fillStyle = '#fff'; ctx.font = '10px serif'; ctx.textAlign = 'center'; ctx.fillText('✨', 9, -9); }
    ctx.restore();
  }
  function drawPowerArt(it) {
    const x = it.x + 8, y = it.y + 8 + Math.sin(frames * 0.07 + it.x) * 3;
    ctx.save(); ctx.translate(x, y);
    if (it.type === 'cane') {
      ctx.shadowColor = '#ff8aa0'; ctx.shadowBlur = 16; drawCane(0, 2, Math.sin(frames * 0.05) * 0.2, 1.3); ctx.shadowBlur = 0;
    } else if (it.type === 'heart') {
      const k = 1 + Math.sin(frames * 0.15) * 0.12; ctx.scale(k, k);
      ctx.shadowColor = '#ff5a6e'; ctx.shadowBlur = 14; ctx.font = '20px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('❤️', 0, 1);
    } else {
      const P = POWER_INFO[it.type];
      ctx.shadowColor = P.color; ctx.shadowBlur = 18 + Math.sin(frames * 0.1) * 8;
      ctx.globalAlpha = .35; ctx.fillStyle = P.color; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = P.color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 15, frames * 0.05, frames * 0.05 + 4.5); ctx.stroke();
      ctx.shadowBlur = 0; ctx.font = '17px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(P.icon, 0, 1);
    }
    ctx.restore(); ctx.textBaseline = 'alphabetic';
  }
  function drawPinata(pn) {
    if (pn.hp <= 0) return;
    const top = pn.y - 70;
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(pn.x, top - 40); ctx.lineTo(pn.x + Math.sin(pn.swing) * 50, pn.y - 20); ctx.stroke();
    ctx.save(); ctx.translate(pn.x, top - 40); ctx.rotate(-pn.swing); ctx.translate(0, 60 + Math.sin(frames * 0.05) * 2);
    const star = () => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 20; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); };
    ctx.shadowColor = `hsl(${pn.hue},90%,60%)`; ctx.shadowBlur = 14; star(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowBlur = 0;
    ctx.save(); star(); ctx.clip();
    for (let i = -5; i < 5; i++) { ctx.fillStyle = pn.flash > 0 ? '#fff' : `hsl(${(pn.hue + i * 45 + 360) % 360},90%,58%)`; ctx.fillRect(-22, i * 5, 44, 5); }
    ctx.restore();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; star(); ctx.stroke();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; ctx.fillStyle = `hsl(${(pn.hue + i * 70) % 360},90%,60%)`; ctx.fillRect(Math.cos(a) * 20 - 1.5, Math.sin(a) * 20, 3, 6 + Math.sin(frames * 0.15 + i) * 1.5); }
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-3.5, -2, 1.6, 0, 7); ctx.arc(3.5, -2, 1.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(0, 1, 3, .2, Math.PI - .2); ctx.stroke();
    if (pn.hp < 3) { ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-8, -9); ctx.lineTo(-3, -5); ctx.lineTo(-6, 1); if (pn.hp < 2) { ctx.moveTo(9, -6); ctx.lineTo(4, 0); ctx.lineTo(8, 6); } ctx.stroke(); }
    ctx.restore();
  }
  // the same gifts and glowing power gifts as the tower (drawn by the main page)
  function drawThing(it) {
    if (it.type === 'check') {
      ctx.fillStyle = '#fff'; ctx.fillRect(it.x + 6, it.y + 10, 5, 56);
      ctx.fillStyle = '#e0283c'; for (let i = 0; i < 7; i++) ctx.fillRect(it.x + 6, it.y + 14 + i * 8, 5, 3);
      ctx.font = '22px -apple-system, sans-serif'; ctx.textAlign = 'center';
      ctx.globalAlpha = it.on ? 1 : 0.35; ctx.fillText('⭐', it.x + 8, it.y + 10); ctx.globalAlpha = 1;
    } else if (it.type === 'chimney') {
      ctx.fillStyle = '#a8432f'; ctx.fillRect(it.x + 6, it.y + 12, it.w - 12, it.h - 12);
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) ctx.strokeRect(it.x + 6 + c * 13 + (r % 2) * 6, it.y + 12 + r * 14, 13, 14);
      ctx.fillStyle = '#7d2f20'; ctx.fillRect(it.x, it.y, it.w, 14);
      ctx.fillStyle = '#fff'; roundRect(it.x - 2, it.y - 6, it.w + 4, 9, 4); ctx.fill();
      ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 12px -apple-system, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('GOAL', it.x + it.w / 2, it.y - 12 + Math.sin(frames * 0.1) * 2);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 3; i++) { const t = (frames * 0.5 + i * 30) % 90; ctx.beginPath(); ctx.arc(it.x + it.w / 2 + Math.sin(t * 0.1) * 6, it.y - 20 - t * 0.6, 5 + t * 0.08, 0, 7); ctx.fill(); }
    } else if (it.type === 'gift') drawGiftArt(it); else drawPowerArt(it);
  }
  function drawEnemy(e) { drawElfArt(e); }
  function drawHUD() {
    ctx.save(); ctx.translate(0, safeTop);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(8, 6, 168, 62, 10); ctx.fill(); roundRect(W - 186, 6, 178, 80, 10); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = 'bold 16px -apple-system, sans-serif';
    ctx.fillText(`World ${L.w + 1}-${levelIndex % 3 + 1}`, 18, 26);
    ctx.font = '12px -apple-system, sans-serif'; ctx.fillStyle = '#dbe8f5'; ctx.fillText(`Score ${score}`, 18, 42);
    // turbo meter, same as the tower
    const ready = turbo >= TURBO_NEED;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(18, 50, 70, 10, 5); ctx.fill();
    ctx.fillStyle = ready ? (Math.floor(frames / 8) % 2 ? '#ffe27a' : '#ffb02e') : '#7ab8ff';
    roundRect(19, 51, 68 * turbo / TURBO_NEED, 8, 4); ctx.fill();
    ctx.font = 'bold 11px -apple-system, sans-serif'; ctx.fillStyle = ready ? '#ffe27a' : '#cfe0f5';
    ctx.fillText(ready ? T('⚡ press T', '⚡ TAP!') : `⚡ ${turbo}/${TURBO_NEED}`, 94, 59);
    ctx.textAlign = 'right'; ctx.font = '15px -apple-system, sans-serif';
    let hs = ''; for (let i = 0; i < MAX_HEARTS; i++) hs += i < hearts ? '❤️' : '🤍';
    ctx.fillText(hs, W - 16, 26);
    ctx.font = 'bold 14px -apple-system, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(`🎁 ${gifts}`, W - 16, 45);
    ctx.font = 'bold 11px -apple-system, sans-serif';
    ctx.fillStyle = rideCD.sleigh > 0 || ride ? '#bcd' : '#ffe27a';
    ctx.fillText(ride && ride.kind === 'sleigh' ? '🛷 Flying!' : rideCD.sleigh > 0 ? `🛷 ${Math.ceil(rideCD.sleigh / 60)}s` : T('🛷 Space ×5', '🛷 swipe up ×5'), W - 16, 62);
    ctx.fillStyle = rideCD.rocket > 0 || ride ? '#bcd' : '#ffb02e';
    ctx.fillText(ride && ride.kind === 'rocket' ? '🚀 Flying!' : rideCD.rocket > 0 ? `🚀 ${Math.ceil(rideCD.rocket / 60)}s` : T('🚀 Space ×10', '🚀 swipe up ×10'), W - 16, 78);
    if (tapStreak >= 2 && performance.now() - lastTapAt < STREAK_GAP) {
      ctx.textAlign = 'center'; ctx.font = 'bold 18px -apple-system, sans-serif';
      ctx.fillStyle = tapStreak >= 5 ? '#ffb02e' : '#fff';
      ctx.fillText(`${tapStreak} ${tapStreak >= 5 ? '🛷' : ''}  …  10 = 🚀`, W / 2, 110);
    }
    // active powers along the bottom, same chips as the tower
    let px = 12;
    const by = H - safeTop - safeBottom - 34;
    for (const k of ['cane', 'shield', 'jump', 'magnet', 'slow']) {
      if (pw[k] <= 0) continue;
      const info = POWER_INFO[k];
      ctx.fillStyle = 'rgba(0,0,0,.5)'; roundRect(px, by, 76, 24, 6); ctx.fill();
      ctx.textAlign = 'left'; ctx.font = '15px -apple-system, sans-serif';
      if (k === 'cane') drawCane(px + 13, by + 12, 0, 0.9); else ctx.fillText(info.icon, px + 5, by + 17);
      ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(px + 28, by + 9, 42, 6);
      ctx.fillStyle = info.color; ctx.fillRect(px + 28, by + 9, 42 * pw[k] / info.dur, 6);
      px += 81;
    }
    for (const q of popups) if (q.screen) {
      ctx.globalAlpha = Math.min(1, q.t / 25); ctx.textAlign = 'center';
      ctx.font = q.big ? 'bold 24px -apple-system, sans-serif' : 'bold 16px -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillText(q.text, W / 2 + 2, q.y + 2);
      ctx.fillStyle = '#ffe27a'; ctx.fillText(q.text, W / 2, q.y); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  window.SS = SS;
})();
