// Super Santa: an original side-scrolling platformer mode for Santa's Tower Climb.
// Run right, jump on elves, bump gift blocks, and slide down the chimney at the end of each level.
// Uses the main page's canvas, input and helpers (ctx, W, H, keys, left(), right(), jumpK(), store,
// beep, drawElf, drawCane, roundRect, T, safeTop, safeBottom). Everything here lives inside SS.
(function () {
  'use strict';
  const TS = 32, ROWS = 18;              // tile size, level height in tiles
  const LVH = TS * ROWS;
  const G_UP = 0.33, G_DOWN = 0.6, MAXFALL = 11;
  const RUN = 4.2, RUN_FAST = 5.6, JUMP = 11.2, SPRING = 17, STOMP = 8.5;

  // ---------------------------------------------------------------------------
  // Level pieces: 9 rows each (the bottom half of the level). Legend:
  //  #  ground          =  ice block        G  gift block (presents)   C/H/N gift block with candy cane / heart / red nose
  //  o  present         c  candy cane       h  heart                    R  Rudolph's red nose (super speed + invincible)
  //  e  elf             p  penguin          s  snowman (throws)         b  snow owl (flies)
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
    stairs: [
      '..............',
      '..............',
      '..........o...',
      '.........####.',
      '.......o.####.',
      '......#######.',
      '....o.#######.',
      '##############',
      '##############'],
    floaters: [
      '................',
      '................',
      '.......ooo......',
      '......=====.....',
      '................',
      '..ooo.......ooo.',
      '.=====.....=====',
      '###..........###',
      '###..........###'],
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
    moving: [
      '..................',
      '..................',
      '..................',
      '..................',
      '..........ooo.....',
      '..................',
      '....m.............',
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
    bigpit: [
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '...o......o...',
      '..====..====..',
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
  const MAX_HEARTS = 5;

  // ---------------------------------------------------------------------------
  let L, grid, cols, items, enemies, platforms, shots, foes, particles, popups;
  let s, camX, frames, hearts, presents, score, power, nose, invuln, checkpoint, levelIndex, phase, phaseT, prevJump, coyote, jumpBuf;
  let fails = 0;

  const solidCh = ch => ch === '#' || ch === '=' || ch === '-' || ch === 'G' || ch === 'C' || ch === 'H' || ch === 'N';
  const tileAt = (c, r) => (r < 0 ? '.' : r >= ROWS ? '.' : c < 0 || c >= cols ? '#' : grid[r][c]);
  const solidAt = (c, r) => solidCh(tileAt(c, r));

  function build(i) {
    L = LEVELS[i]; levelIndex = i;
    const rows = Array.from({ length: ROWS }, () => '');
    for (const name of L.pieces.split(' ')) {
      const p = PIECES[name], w = p[0].length;
      for (let r = 0; r < ROWS; r++) rows[r] += r < ROWS - 9 ? '.'.repeat(w) : p[r - (ROWS - 9)];
    }
    cols = rows[0].length;
    grid = rows.map(r => r.split(''));
    items = []; enemies = []; platforms = []; shots = []; foes = []; particles = []; popups = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
      const ch = grid[r][c], x = c * TS, y = r * TS;
      const put = () => { grid[r][c] = '.'; };
      if (ch === 'o') { items.push({ t: 'present', x: x + 6, y: y + 6, w: 20, h: 20, col: (c * 7 + r) % 5 }); put(); }
      else if (ch === 'c' || ch === 'h' || ch === 'R') { items.push({ t: { c: 'cane', h: 'heart', R: 'nose' }[ch], x: x + 4, y: y + 4, w: 24, h: 24 }); put(); }
      else if (ch === 'e') { enemies.push({ t: 'elf', x: x + 7, y: y + 8, w: 18, h: 24, vx: -0.9, vy: 0 }); put(); }
      else if (ch === 'p') { enemies.push({ t: 'penguin', x: x + 4, y: y + 8, w: 24, h: 24, vx: -2.1, vy: 0 }); put(); }
      else if (ch === 's') { enemies.push({ t: 'snowman', x: x + 2, y: y - 18, w: 28, h: 50, vx: 0, vy: 0, cd: 120 }); put(); }
      else if (ch === 'b') { enemies.push({ t: 'owl', x: x, y: y, w: 26, h: 20, vx: -1.3, vy: 0, y0: y, ph: c }); put(); }
      else if (ch === 'm') { platforms.push({ x: x, y: y + 10, w: TS * 3, h: 14, x0: x, x1: x + TS * 7, vx: 1.2, vy: 0 }); put(); }
      else if (ch === 'u') { platforms.push({ x: x, y: y + 10, w: TS * 3, h: 14, y0: y - TS * 5, y1: y + 10, vy: -1, vx: 0 }); put(); }
      else if (ch === 'k') { items.push({ t: 'check', x: x + 8, y: y - 34, w: 16, h: 66, on: false }); put(); }
      else if (ch === 'F') { items.push({ t: 'chimney', x: x - 8, y: y - 64, w: 52, h: 96 }); put(); }
    }
  }

  function placeSanta(x, y) {
    s = { x, y, w: 22, h: 30, vx: 0, vy: 0, ground: false, face: 1, plat: null, walk: 0 };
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
      build(i); placeSanta(TS * 2, (ROWS - 3) * TS - 30);
      camX = 0; frames = 0; hearts = MAX_HEARTS; presents = 0; score = 0; power = null; nose = 0; invuln = 0;
      checkpoint = { x: s.x, y: s.y }; phase = 'play'; phaseT = 0; prevJump = true; coyote = 0; jumpBuf = 0;
      fails = 0;
      this.totalPresents = items.filter(it => it.t === 'present').length + countGiftBlocks() * 3;
      popups.push({ text: `World ${L.w + 1}-${i % 3 + 1}: ${L.name}`, x: 0, y: 150, t: 150, big: true, screen: true });
      if (TOUCH) popups.push({ text: 'Slide ◀ ▶ to run · Swipe ⬆ to jump', x: 0, y: 190, t: 170, screen: true });
      Music.play(WORLDS[L.w].music);
    },

    // tap / X: throw a candy cane (when Santa has the candy cane power)
    tap() {
      if (phase !== 'play' || power !== 'cane' || shots.length >= 3 || s.throwCD > 0) return;
      s.throwCD = 16;
      shots.push({ x: s.x + s.w / 2 + s.face * 10, y: s.y + 10, vx: s.face * 8 + s.vx * 0.4, vy: -2, rot: 0, t: 0 });
      beep(1100, 600, 0.08, 'square', 0.04);
    },

    update() {
      frames++;
      if (phase === 'win') { winAnim(); return; }
      if (phase !== 'play') return;
      if (invuln > 0) invuln--;
      if (nose > 0) { nose--; if (nose === 0) popups.push({ text: 'Super speed is over', x: s.x, y: s.y - 30, t: 60 }); }
      if (s.throwCD > 0) s.throwCD--;

      // ---- movement
      const max = nose > 0 ? RUN_FAST : RUN, acc = s.ground ? 0.55 : 0.38;
      if (left())  { s.vx = Math.max(s.vx - acc, -max); s.face = -1; }
      if (right()) { s.vx = Math.min(s.vx + acc, max); s.face = 1; }
      if (!left() && !right()) s.vx *= s.ground ? 0.78 : 0.95;
      if (Math.abs(s.vx) < 0.05) s.vx = 0;

      const j = jumpK();
      if (j && !prevJump) jumpBuf = 8;           // remember a jump pressed just before landing
      prevJump = j;
      if (s.ground) coyote = 7; else if (coyote > 0) coyote--;
      if (jumpBuf > 0) {
        jumpBuf--;
        if (coyote > 0) {
          s.vy = -JUMP - Math.abs(s.vx) * 0.25; s.ground = false; s.plat = null; coyote = 0; jumpBuf = 0;
          beep(330, 760, 0.12, 'square', 0.04);
        }
      }
      s.vy += (s.vy < 0 && j) ? G_UP : G_DOWN;
      if (s.vy > MAXFALL) s.vy = MAXFALL;

      // ride a moving platform
      for (const p of platforms) {
        if (p.vx) { p.x += p.vx; if (p.x < p.x0 || p.x > p.x1) p.vx *= -1; }
        if (p.vy) { p.y += p.vy; if (p.y < p.y0 || p.y > p.y1) p.vy *= -1; }
      }
      if (s.plat) { s.x += s.plat.vx; s.y += s.plat.vy; }

      moveX(s); moveY(s, true);
      platformLand();
      s.walk += Math.abs(s.vx) * 0.15;

      // ---- falling into a pit
      if (s.y > LVH + 40) { loseHeart(true); if (phase !== 'play') return; }

      // ---- spikes
      if (touchTile(s, '^') && invuln <= 0 && nose <= 0) hurt();

      // ---- items
      for (const it of items) {
        if (it.gone) continue;
        if (it.pop) { it.y += it.vy; it.vy += 0.4; if (it.t === 'present' && it.vy > 2) { it.gone = true; continue; } }
        if (it.t === 'mover') { // power-ups that slide along after popping out of a block
          it.vy = Math.min(it.vy + 0.4, 8); it.x += it.vx; moveYItem(it);
          if (solidAt(Math.floor((it.x + (it.vx > 0 ? it.w : 0)) / TS), Math.floor((it.y + it.h / 2) / TS))) it.vx *= -1;
        }
        if (!overlap(s, it)) continue;
        if (it.t === 'present') { it.gone = true; presents++; score += 10; spark(it.x + 10, it.y + 10, '#ffe27a'); beep(880, 1320, 0.07, 'triangle', 0.05); }
        else if (it.t === 'check' && !it.on) {
          it.on = true; checkpoint = { x: it.x - 4, y: it.y + 66 - 30 - 2 };
          popups.push({ text: '⭐ Checkpoint!', x: it.x, y: it.y - 10, t: 80 }); Music.jingle('checkpoint');
        }
        else if (it.t === 'chimney') win(it);
        else if (it.t === 'cane' || it.k === 'cane') { it.gone = true; power = 'cane'; score += 50; popups.push({ text: T('🍬 Candy canes! Press X to throw', '🍬 Candy canes! Tap to throw'), x: 0, y: 170, t: 140, screen: true }); beep(500, 1500, 0.25, 'triangle', 0.06); }
        else if (it.t === 'heart' || it.k === 'heart') { it.gone = true; hearts = Math.min(MAX_HEARTS, hearts + 1); score += 50; popups.push({ text: '❤️ +1', x: it.x, y: it.y, t: 60 }); beep(700, 1400, 0.2, 'sine', 0.06); }
        else if (it.t === 'nose' || it.k === 'nose') { it.gone = true; nose = 600; invuln = 0; score += 50; popups.push({ text: "🔴 Rudolph's nose: super speed!", x: 0, y: 170, t: 140, screen: true }); beep(300, 1800, 0.4, 'sawtooth', 0.05); }
      }

      // ---- enemies
      for (const e of enemies) {
        if (e.dead) { e.dt--; e.y += e.vy; e.vy += 0.5; continue; }
        if (Math.abs(e.x - s.x) > W + 120) continue; // only wake up near Santa
        if (e.t === 'elf' || e.t === 'penguin') {
          e.vy = Math.min(e.vy + 0.5, 10);
          const ox = e.x; e.x += e.vx;
          if (hitsWall(e)) { e.x = ox; e.vx *= -1; }
          moveY(e, false);
          if (e.t === 'elf' && e.ground) { // elves turn around at edges
            const ahead = Math.floor((e.x + (e.vx > 0 ? e.w + 2 : -2)) / TS), below = Math.floor((e.y + e.h + 4) / TS);
            if (!solidAt(ahead, below)) e.vx *= -1;
          }
          if (e.y > LVH + 60) e.dead = true, e.dt = 0;
        } else if (e.t === 'owl') {
          e.x += e.vx; e.y = e.y0 + Math.sin((frames + e.ph * 20) * 0.05) * 30;
          if (frames % 240 === 0) e.vx *= -1;
        } else if (e.t === 'snowman') {
          if (--e.cd <= 0 && Math.abs(e.x - s.x) < 320) {
            e.cd = 210; const dir = s.x < e.x ? -1 : 1;
            foes.push({ x: e.x + 14, y: e.y + 10, vx: dir * (1.6 + Math.abs(s.x - e.x) / 170), vy: -6, r: 6 });
            beep(250, 180, 0.1, 'triangle', 0.03);
          }
        }
        if (!overlap(s, e)) continue;
        if (nose > 0) { squash(e, true); continue; }
        if (s.vy > 0 && s.y + s.h - e.y < (e.t === 'snowman' ? 22 : 14)) { // stomp
          squash(e, false); s.vy = jumpK() ? -JUMP : -STOMP; s.ground = false;
        } else if (invuln <= 0) hurt(e.x < s.x ? 1 : -1);
      }
      enemies = enemies.filter(e => !e.dead || e.dt > -60);

      // ---- snowballs from snowmen
      for (const f of foes) {
        f.x += f.vx; f.y += f.vy; f.vy += 0.25;
        if (f.y > LVH || solidAt(Math.floor(f.x / TS), Math.floor(f.y / TS))) { f.gone = true; burst(f.x, f.y, '#fff'); continue; }
        if (overlap(s, { x: f.x - 6, y: f.y - 6, w: 12, h: 12 })) { f.gone = true; if (nose <= 0 && invuln <= 0) hurt(f.vx > 0 ? 1 : -1); }
      }
      foes = foes.filter(f => !f.gone);

      // ---- thrown candy canes
      for (const c of shots) {
        c.t++; c.x += c.vx; c.y += c.vy; c.vy += 0.18; c.rot += 0.5 * Math.sign(c.vx);
        if (c.vy > 0 && solidAt(Math.floor(c.x / TS), Math.floor((c.y + 6) / TS))) c.vy = -4.5; // bounce along the ground
        if (solidAt(Math.floor((c.x + Math.sign(c.vx) * 6) / TS), Math.floor(c.y / TS)) || c.t > 90) { c.gone = true; continue; }
        for (const e of enemies) if (!e.dead && overlap({ x: c.x - 6, y: c.y - 6, w: 12, h: 12 }, e)) { squash(e, true); c.gone = true; break; }
        for (const f of foes) if (Math.hypot(f.x - c.x, f.y - c.y) < 14) { f.gone = true; c.gone = true; burst(f.x, f.y, '#fff'); }
      }
      shots = shots.filter(c => !c.gone);

      tickFx();
      // camera: look ahead in the running direction
      const viewW = W / scale();
      const target = s.x + s.w / 2 - viewW * (0.42 - s.face * 0.06);
      camX += (target - camX) * 0.12;
      camX = Math.max(0, Math.min(cols * TS - viewW, camX));
    },

    draw() {
      const sc = scale(), viewW = W / sc, top = levelTop(sc);
      const Wd = WORLDS[L.w];
      // sky
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, Wd.sky[0]); g.addColorStop(1, Wd.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      drawBackdrop(Wd, sc, top);

      ctx.save();
      ctx.translate(0, top); ctx.scale(sc, sc); ctx.translate(-Math.round(camX), 0);
      const c0 = Math.max(0, Math.floor(camX / TS) - 1), c1 = Math.min(cols, Math.ceil((camX + viewW) / TS) + 1);
      for (let r = 0; r < ROWS; r++) for (let c = c0; c < c1; c++) drawTile(grid[r][c], c, r, Wd);
      for (const p of platforms) drawPlatform(p, Wd);
      for (const it of items) if (!it.gone && it.x + 60 > camX && it.x < camX + viewW + 20) drawItem(it);
      for (const e of enemies) if (e.x + 40 > camX && e.x < camX + viewW + 40) drawEnemy(e);
      ctx.fillStyle = '#fff';
      for (const f of foes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
      for (const c of shots) drawCane(c.x, c.y, c.rot, 1);
      for (const q of particles) { ctx.globalAlpha = Math.max(0, q.t / 30); ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, 4, 4); }
      ctx.globalAlpha = 1;
      if (phase !== 'win' || phaseT < 50) drawSanta();
      for (const q of popups) if (!q.screen) {
        ctx.globalAlpha = Math.min(1, q.t / 25); ctx.textAlign = 'center'; ctx.font = 'bold 15px -apple-system, sans-serif';
        ctx.fillStyle = '#000'; ctx.fillText(q.text, q.x + 11, q.y + 1); ctx.fillStyle = '#ffe27a'; ctx.fillText(q.text, q.x + 10, q.y);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      // fill under the level (home-bar area on phones) with ground
      const bottom = top + LVH * sc;
      if (bottom < H) { ctx.fillStyle = Wd.soil2; ctx.fillRect(0, bottom, W, H - bottom); }
      drawHUD();
    },

    // game-over / level-clear panel text (buttons are drawn by the main page)
    overLines() {
      if (phase === 'win') {
        const st = this.lastStars;
        return [[`🎉 Level clear! ${L.name}`, 28, '#7dff9e'],
          ['⭐'.repeat(st) + '☆'.repeat(3 - st), 34, '#ffe27a'],
          [`🎁 ${presents} presents   ·   Score ${score}`, 18, '#fff'],
          [levelIndex + 1 < LEVELS.length ? `Next: ${LEVELS[levelIndex + 1].name}` : '🎅 You saved Christmas! All levels done!', 15, '#bcd']];
      }
      return [['Oh no! Santa needs a rest', 28, '#ff8a9a'], [`World ${L.w + 1}-${levelIndex % 3 + 1}: ${L.name}`, 18, '#fff'],
        [`🎁 ${presents} presents   ·   Score ${score}`, 16, '#bcd'], ['Try again: checkpoints save your spot!', 14, '#bcd']];
    },
    playLabel() { return phase === 'win' ? (levelIndex + 1 < LEVELS.length ? '▶  NEXT LEVEL' : '▶  PLAY AGAIN') : '▶  TRY AGAIN'; },
    again() { this.start(phase === 'win' && levelIndex + 1 < LEVELS.length ? levelIndex + 1 : levelIndex); },

    // test helpers
    get _s() { return s; }, get _enemies() { return enemies; }, get _items() { return items; }, get _hearts() { return hearts; },
    get _presents() { return presents; }, get _power() { return power; }, get _nose() { return nose; }, get _cols() { return cols; },
    get _grid() { return grid; }, get _shots() { return shots; }, get _checkpoint() { return checkpoint; }, get _platforms() { return platforms; },
    _set(o) { if ('hearts' in o) hearts = o.hearts; if ('power' in o) power = o.power; if ('nose' in o) nose = o.nose; if ('invuln' in o) invuln = o.invuln; },
    _place(x, y) { s.x = x; s.y = y; s.vx = 0; s.vy = 0; },
  };

  // ---------------------------------------------------------------------------
  function countGiftBlocks() { let n = 0; for (const r of grid) for (const ch of r) if (ch === 'G') n++; return n; }
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  // zoom so the playable lower 14 rows fill the screen (the empty top of the level may go off-screen)
  function scale() { return Math.max(1, Math.min(TOUCH ? 1.6 : 1.45, (H - safeTop - safeBottom - 70) / (TS * 14))); }
  function levelTop(sc) { return H - safeBottom - LVH * sc; }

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
        s.y = p.y - s.h; s.vy = 0; s.ground = true; s.plat = p; return;
      }
    }
    if (s.plat) s.plat = null;
  }
  function touchTile(o, ch) {
    const c0 = Math.floor((o.x + 3) / TS), c1 = Math.floor((o.x + o.w - 3) / TS), r0 = Math.floor((o.y + 6) / TS), r1 = Math.floor((o.y + o.h - 1) / TS);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tileAt(c, r) === ch) return true;
    return false;
  }
  // Santa bumps a block from below
  function bump(c, r) {
    const ch = grid[r][c];
    const x = c * TS, y = r * TS;
    if (ch === 'G') {
      grid[r][c] = '-';
      for (let i = 0; i < 3; i++) { items.push({ t: 'present', x: x + 6, y: y - 24, w: 20, h: 20, col: (c + i) % 5, pop: true, vy: -7 - i * 1.5 }); }
      presents += 3; score += 30; beep(900, 1500, 0.12, 'triangle', 0.05);
    } else if (ch === 'C' || ch === 'H' || ch === 'N') {
      grid[r][c] = '-';
      const k = { C: 'cane', H: 'heart', N: 'nose' }[ch];
      items.push({ t: 'mover', k, x: x + 4, y: y - 28, w: 24, h: 24, vx: 1.2, vy: -4 });
      beep(600, 1200, 0.15, 'triangle', 0.05);
    } else beep(150, 120, 0.05, 'square', 0.03);
    // knock out enemies standing on the block
    for (const e of enemies) if (!e.dead && e.y + e.h >= y - 2 && e.y + e.h <= y + 4 && e.x + e.w > x && e.x < x + TS) squash(e, true);
  }
  function boing(c, r) { grid[r][c] = 't'; setTimeout(() => { if (grid[r] && grid[r][c] === 't') grid[r][c] = 'T'; }, 150); beep(200, 900, 0.2, 'sine', 0.06); }

  function squash(e, flip) {
    e.dead = true; e.dt = 0; e.flip = flip; e.vy = flip ? -6 : 0; e.vx = 0; if (!flip) e.squash = true;
    score += 100; popups.push({ text: '+100', x: e.x, y: e.y - 6, t: 45 });
    burst(e.x + e.w / 2, e.y + e.h / 2, '#9be37a');
    beep(flip ? 900 : 500, 120, 0.15, 'square', 0.05);
  }
  function hurt(dir = -s.face) {
    if (invuln > 0 || nose > 0) return;
    if (power) { power = null; invuln = 110; s.vy = -6; s.vx = dir * 4; popups.push({ text: 'Lost the candy canes!', x: s.x, y: s.y - 20, t: 60 }); beep(300, 120, 0.25, 'sawtooth', 0.05); return; }
    loseHeart(false, dir);
  }
  function loseHeart(fell, dir = -s.face) {
    hearts--; fails++;
    beep(400, 90, 0.35, 'sawtooth', 0.05);
    if (hearts <= 0) { phase = 'lose'; phaseT = 0; Music.stop(); Music.jingle('lose'); if (typeof SS.onEnd === 'function') SS.onEnd(); return; }
    if (fell) { // back to the last checkpoint, a little higher so Santa drops in
      placeSanta(checkpoint.x, checkpoint.y - 40); camX = Math.max(0, checkpoint.x - 120);
      popups.push({ text: `Oops! ${hearts} ❤️ left`, x: 0, y: 170, t: 90, screen: true });
    } else { s.vy = -6; s.vx = dir * 4; popups.push({ text: `Ouch! ${hearts} ❤️ left`, x: s.x, y: s.y - 20, t: 60 }); }
    invuln = 110;
  }
  function win(ch) {
    phase = 'win'; phaseT = 0; s.vx = 0; s.vy = 0; s.x = ch.x + ch.w / 2 - s.w / 2; s.y = ch.y - s.h;
    score += presents * 5 + hearts * 100;
    const ratio = presents / Math.max(1, SS.totalPresents);
    SS.lastStars = 1 + (ratio >= 0.5 ? 1 : 0) + (ratio >= 0.85 && fails === 0 ? 1 : 0);
    if (score > SS.best(levelIndex)) store.set('ss-best-' + levelIndex, score);
    if (SS.lastStars > SS.stars(levelIndex)) store.set('ss-stars-' + levelIndex, SS.lastStars);
    if (levelIndex + 2 > SS.unlocked()) store.set('ss-unlocked', Math.min(LEVELS.length, levelIndex + 2));
    Music.stop(); Music.jingle('win');
  }
  function winAnim() {
    phaseT++;
    if (phaseT < 50) s.y += 1.4; // slide down the chimney
    if (phaseT % 6 === 0) spark(s.x + 11 + (Math.random() - 0.5) * 60, s.y - Math.random() * 60, ['#ffe27a', '#ff6b81', '#7dff9e'][phaseT % 3]);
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
      if (topOpen) {
        ctx.fillStyle = Wd.top; ctx.fillRect(x, y, TS, 10);
        ctx.beginPath(); ctx.arc(x + 8, y + 10, 5, 0, Math.PI); ctx.arc(x + 24, y + 10, 4, 0, Math.PI); ctx.fill();
      }
    } else if (ch === '=') {
      ctx.fillStyle = Wd.block; ctx.fillRect(x + 1, y + 1, TS - 2, TS - 2);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x + 4, y + 4, TS - 8, 4); ctx.fillRect(x + 4, y + 4, 4, TS - 12);
      ctx.strokeStyle = 'rgba(0,40,80,.25)'; ctx.lineWidth = 1; ctx.strokeRect(x + 1.5, y + 1.5, TS - 3, TS - 3);
    } else if (ch === 'G' || ch === 'C' || ch === 'H' || ch === 'N') {
      const bob = Math.sin(frames * 0.1 + c) * 1.5;
      ctx.fillStyle = ch === 'G' ? '#e0483e' : ch === 'C' ? '#ff7eb6' : ch === 'H' ? '#ff5a6e' : '#c22d3a';
      roundRect(x + 2, y + 2 + bob, TS - 4, TS - 4, 5); ctx.fill();
      ctx.fillStyle = '#ffd35c'; ctx.fillRect(x + TS / 2 - 3, y + 2 + bob, 6, TS - 4); ctx.fillRect(x + 2, y + TS / 2 - 3 + bob, TS - 4, 6);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 5, y + 5 + bob, 6, 3);
      if (ch !== 'G') { ctx.font = '12px -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✦', x + TS / 2, y - 2 + bob); }
    } else if (ch === '-') {
      ctx.fillStyle = '#8a7f78'; roundRect(x + 2, y + 2, TS - 4, TS - 4, 5); ctx.fill();
      ctx.fillStyle = '#a39890'; ctx.fillRect(x + TS / 2 - 3, y + 2, 6, TS - 4);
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
    ctx.fillStyle = '#8b5a3c'; roundRect(p.x, p.y, p.w, p.h, 4); ctx.fill();
    ctx.fillStyle = Wd.top; roundRect(p.x, p.y - 2, p.w, 6, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 1; i < 3; i++) ctx.fillRect(p.x + i * TS, p.y + 4, 2, p.h - 6);
  }
  const GIFT_COL = ['#e0483e', '#3e8ee0', '#9b4fe0', '#e0a93e', '#2fb36b'];
  function drawItem(it) {
    const bob = Math.sin(frames * 0.08 + it.x * 0.1) * 2;
    if (it.t === 'present') {
      ctx.fillStyle = GIFT_COL[it.col]; ctx.fillRect(it.x, it.y + 4 + bob, 20, 16);
      ctx.fillStyle = '#fff'; ctx.fillRect(it.x + 8, it.y + 4 + bob, 4, 16); ctx.fillRect(it.x, it.y + 10 + bob, 20, 4);
      ctx.beginPath(); ctx.arc(it.x + 6, it.y + 3 + bob, 4, 0, 7); ctx.arc(it.x + 14, it.y + 3 + bob, 4, 0, 7); ctx.fill();
    } else if (it.t === 'check') {
      ctx.fillStyle = '#fff'; ctx.fillRect(it.x + 6, it.y + 10, 5, 56);
      ctx.fillStyle = '#e0283c'; for (let i = 0; i < 7; i++) ctx.fillRect(it.x + 6, it.y + 14 + i * 8, 5, 3);
      ctx.font = '22px -apple-system, sans-serif'; ctx.textAlign = 'center';
      ctx.globalAlpha = it.on ? 1 : 0.35; ctx.fillText('⭐', it.x + 8, it.y + 10); ctx.globalAlpha = 1;
    } else if (it.t === 'chimney') {
      ctx.fillStyle = '#a8432f'; ctx.fillRect(it.x + 6, it.y + 12, it.w - 12, it.h - 12);
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) ctx.strokeRect(it.x + 6 + c * 13 + (r % 2) * 6, it.y + 12 + r * 14, 13, 14);
      ctx.fillStyle = '#7d2f20'; ctx.fillRect(it.x, it.y, it.w, 14);
      ctx.fillStyle = '#fff'; roundRect(it.x - 2, it.y - 6, it.w + 4, 9, 4); ctx.fill();
      ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 12px -apple-system, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('GOAL', it.x + it.w / 2, it.y - 12 + Math.sin(frames * 0.1) * 2);
      // smoke puffs
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 3; i++) { const t = (frames * 0.5 + i * 30) % 90; ctx.beginPath(); ctx.arc(it.x + it.w / 2 + Math.sin(t * 0.1) * 6, it.y - 20 - t * 0.6, 5 + t * 0.08, 0, 7); ctx.fill(); }
    } else {
      const k = it.k || it.t, cx = it.x + 12, cy = it.y + 12 + (it.t === 'mover' ? 0 : bob);
      ctx.fillStyle = 'rgba(255,255,200,.35)'; ctx.beginPath(); ctx.arc(cx, cy, 15 + Math.sin(frames * 0.2) * 2, 0, 7); ctx.fill();
      if (k === 'cane') drawCane(cx, cy, 0.3, 1.3);
      else { ctx.font = '20px -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(k === 'heart' ? '❤️' : '🔴', cx, cy + 7); }
    }
  }
  function drawEnemy(e) {
    ctx.save();
    if (e.dead && e.squash) { ctx.translate(e.x + e.w / 2, e.y + e.h); ctx.scale(1.3, 0.35); ctx.translate(-e.x - e.w / 2, -e.y - e.h); ctx.globalAlpha = Math.max(0, 1 + e.dt / 30); }
    if (e.t === 'elf') {
      if (e.dead && e.flip) drawElf(e.x, e.y, e.vx > 0 ? 1 : -1, false, Math.PI);
      else drawElf(e.x, e.y + Math.abs(Math.sin(frames * 0.25)) * -2, e.vx > 0 ? 1 : -1, false, 0);
    } else if (e.t === 'penguin') {
      ctx.translate(e.x + 12, e.y + 12); if (e.dead && e.flip) ctx.rotate(Math.PI); if (e.vx > 0) ctx.scale(-1, 1);
      ctx.fillStyle = '#1c2333'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 13, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-2, 3, 7, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffa52e'; ctx.beginPath(); ctx.moveTo(-11, -3); ctx.lineTo(-17, -1); ctx.lineTo(-11, 1); ctx.fill();
      ctx.fillRect(-6, 11, 5, 3); ctx.fillRect(2, 11, 5, 3);
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(-5, -5, 1.8, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0283c'; ctx.fillRect(-9, -9, 18, 3); // scarf
    } else if (e.t === 'snowman') {
      ctx.translate(e.x + 14, e.y); if (e.dead && e.flip) { ctx.translate(0, 25); ctx.rotate(Math.PI); ctx.translate(0, -25); }
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 38, 13, 0, 7); ctx.arc(0, 20, 10, 0, 7); ctx.arc(0, 6, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#222'; ctx.fillRect(-8, -6, 16, 4); ctx.fillRect(-5, -16, 10, 11);
      ctx.beginPath(); ctx.arc(-3, 4, 1.5, 0, 7); ctx.arc(3, 4, 1.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(s.x < e.x ? -9 : 9, 8); ctx.lineTo(0, 9); ctx.fill();
      ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, 18); ctx.lineTo(-18, 12); ctx.moveTo(9, 18); ctx.lineTo(18, 12); ctx.stroke();
    } else if (e.t === 'owl') {
      ctx.translate(e.x + 13, e.y + 10); if (e.dead && e.flip) ctx.rotate(Math.PI);
      const flap = Math.sin(frames * 0.4) * 6;
      ctx.fillStyle = '#e8eef5'; ctx.beginPath(); ctx.ellipse(-12, -2 + flap / 2, 9, 4, -0.4, 0, 7); ctx.ellipse(12, -2 + flap / 2, 9, 4, 0.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 10, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd35c'; ctx.beginPath(); ctx.arc(-3.5, -2, 3, 0, 7); ctx.arc(3.5, -2, 3, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(-3.5, -2, 1.3, 0, 7); ctx.arc(3.5, -2, 1.3, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffa52e'; ctx.beginPath(); ctx.moveTo(-2, 2); ctx.lineTo(0, 5); ctx.lineTo(2, 2); ctx.fill();
    }
    ctx.restore();
  }
  // Santa, side view, 22x30 box
  function drawSanta() {
    if (invuln > 0 && Math.floor(frames / 4) % 2) return;
    const x = s.x + s.w / 2, y = s.y;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (s.face < 0) ctx.scale(-1, 1);
    if (nose > 0) { ctx.fillStyle = `rgba(255,60,60,${0.25 + Math.sin(frames * 0.4) * 0.15})`; ctx.beginPath(); ctx.arc(0, 15, 24, 0, 7); ctx.fill(); }
    const step = s.ground && Math.abs(s.vx) > 0.3 ? Math.sin(s.walk) * 4 : 0;
    // boots and legs
    ctx.fillStyle = '#2a1b14'; ctx.fillRect(-8 + step, 25, 7, 5); ctx.fillRect(1 - step, 25, 7, 5);
    ctx.fillStyle = '#c4161c'; ctx.fillRect(-7 + step * 0.7, 20, 6, 6); ctx.fillRect(1 - step * 0.7, 20, 6, 6);
    // body
    ctx.fillStyle = '#d9252c'; roundRect(-10, 8, 20, 15, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-10, 19, 20, 3);
    ctx.fillStyle = '#2a1b14'; ctx.fillRect(-10, 15, 20, 3); ctx.fillStyle = '#ffd35c'; ctx.fillRect(-2, 15, 4, 3);
    // arm (throwing pose when the power is on)
    ctx.fillStyle = '#d9252c'; ctx.fillRect(4, 10 + (s.throwCD > 8 ? -4 : 0), 8, 5); ctx.fillStyle = '#fff'; ctx.fillRect(10, 10 + (s.throwCD > 8 ? -4 : 0), 3, 5);
    // head, beard, hat
    ctx.fillStyle = '#f7c9a5'; ctx.beginPath(); ctx.arc(1, 4, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(1, 8, 6.5, 0, Math.PI); ctx.fill(); ctx.fillRect(-5, 6, 12, 3);
    ctx.fillStyle = nose > 0 ? '#ff2a2a' : '#e8907a'; ctx.beginPath(); ctx.arc(6, 4, 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.fillRect(3, 1, 2, 2);
    ctx.fillStyle = '#d9252c'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(7, 0); ctx.lineTo(-9, -9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-7, -1, 15, 3); ctx.beginPath(); ctx.arc(-9, -9, 3, 0, 7); ctx.fill();
    if (power === 'cane') drawCane(-10, 10, -0.5, 0.7);
    ctx.restore();
  }
  function drawHUD() {
    ctx.save(); ctx.translate(0, safeTop);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(8, 6, 150, 52, 10); ctx.fill(); roundRect(W - 168, 6, 160, 52, 10); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = 'bold 16px -apple-system, sans-serif';
    ctx.fillText(`World ${L.w + 1}-${levelIndex % 3 + 1}`, 18, 27);
    ctx.font = '12px -apple-system, sans-serif'; ctx.fillStyle = '#dbe8f5'; ctx.fillText(`Score ${score}`, 18, 46);
    ctx.textAlign = 'right'; ctx.font = '15px -apple-system, sans-serif';
    let hs = ''; for (let i = 0; i < MAX_HEARTS; i++) hs += i < hearts ? '❤️' : '🤍';
    ctx.fillText(hs, W - 16, 27);
    ctx.font = 'bold 14px -apple-system, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(`🎁 ${presents}${power === 'cane' ? '   🍬' : ''}${nose > 0 ? `   🔴 ${Math.ceil(nose / 60)}s` : ''}`, W - 16, 47);
    for (const q of popups) if (q.screen) {
      ctx.globalAlpha = Math.min(1, q.t / 25); ctx.textAlign = 'center';
      ctx.font = q.big ? 'bold 24px -apple-system, sans-serif' : 'bold 16px -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillText(q.text, W / 2 + 2, q.y + 2);
      ctx.fillStyle = '#fff'; ctx.fillText(q.text, W / 2, q.y); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  window.SS = SS;
})();
