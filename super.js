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
  //  f  candy-copter elf (flies)       y  spiky elf (don't stomp him!)
  //  z  crumbling ice (falls when you stand on it)
  //  w  swinging spiky ornament       r  snowball cannon (rolls snowballs)   < >  conveyor belts
  //  I  hidden gift block (jump under it)   J  hidden block with a golden star   S  golden star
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
      '...........S........',
      '....................',
      '..........o.........',
      '.........####.......',
      '.......o.####.o.....',
      '......#########.....',
      '....o.#########..o..',
      '####################',
      '####################'],
    floaters: [ // ice stones over solid snow: hop up for the gifts, nothing to fall into
      '........S.......',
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
      '......S.....',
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
      '.............S',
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
    bigpit: [ // one clear jump over a 3-tile pit, gifts arcing over it
      '..............',
      '..............',
      '..............',
      '.....ooo......',
      '....o...o.....',
      '..............',
      '..............',
      '#####...######',
      '#####...######'],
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
    secret: [ // jump under the empty air: hidden gift blocks (one hides a golden star)
      '............',
      '............',
      '............',
      '............',
      '...I.J.I....',
      '............',
      '............',
      '############',
      '############'],
    crumble: [ // an ice bridge that cracks and falls: keep running!
      '................',
      '................',
      '................',
      '................',
      '.....ooooo......',
      '................',
      '................',
      '###zzzzzzzzz####',
      '###.........####'],
    crumble2: [
      '....................',
      '....................',
      '.........f..........',
      '....................',
      '....o.o.o.o.o.o.....',
      '....................',
      '....................',
      '###zzzzz###zzzzz####',
      '###.....###.....####'],
    flyers: [ // candy-copter elves bob up and down: bounce on them
      '..............',
      '..............',
      '..............',
      '.......f......',
      '..............',
      '...o.o.o.o....',
      '..............',
      '##############',
      '##############'],
    spiky: [ // spiky elves: shoot them or jump over, never stomp
      '..............',
      '..............',
      '..............',
      '....=G=.......',
      '..............',
      '..............',
      '..o......y....',
      '##############',
      '##############'],
    swing: [ // spiky ornaments swing low: run under when they swing away
      '................',
      '................',
      '....w......w....',
      '................',
      '................',
      '................',
      '................',
      '################',
      '################'],
    rollers: [ // a snow cannon rolls big snowballs at you: jump over or bounce on them
      '..................',
      '..................',
      '..................',
      '.....ooo..........',
      '..................',
      '..................',
      '..............r...',
      '##################',
      '##################'],
    conveyor: [ // the belt pushes you back: keep running!
      '..............',
      '..............',
      '..............',
      '.....ooo......',
      '..............',
      '..............',
      '..............',
      '##<<<<<<<<<<##',
      '##############'],
    conveyor2: [ // a fast belt over a pit carries you along
      '................',
      '................',
      '....o.o.o.o.....',
      '................',
      '................',
      '................',
      '................',
      '###>>>>>>>>>>###',
      '###..........###'],
    arena: [ // the Monster King's throne room: ledges to dodge his shockwaves
      '........................',
      '........................',
      '........................',
      '........................',
      '...====..........====...',
      '........................',
      '........................',
      '########################',
      '########################'],
    finish: [ // Santa's Castle: walk in through the big door
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '..........F.........',
      '####################',
      '####################'],
  };

  const WORLDS = [
    { name: 'Snowy Village', mount: '#b6cfe6', sky: ['#7cc4f2', '#dff2ff'], hill: '#eef6ff', hill2: '#cfe4f5', top: '#ffffff', soil: '#7a5238', soil2: '#5e3d29', block: '#9fd3ff', music: 'world1' },
    { name: 'Candy Forest', mount: '#f3a9c9', sky: ['#ff9fc8', '#ffe8f2'], hill: '#ffd1e6', hill2: '#f7b3d2', top: '#fff0f6', soil: '#6b3b2a', soil2: '#4f2a1d', block: '#ffc2dc', music: 'world2' },
    { name: 'Northern Lights', mount: '#16224a', sky: ['#0b1638', '#24356e'], hill: '#2d4380', hill2: '#1d2d5c', top: '#d9f1ff', soil: '#38527f', soil2: '#283e66', block: '#7fd6ff', music: 'world3' },
    { name: 'Gingerbread Town', mount: '#cf8a55', sky: ['#ffab66', '#ffe9c9'], hill: '#e7a46c', hill2: '#c9824c', top: '#fff6e8', soil: '#8a4f24', soil2: '#6b3a18', block: '#ffcf8a', music: 'world4' },
    { name: 'Blizzard Peak', mount: '#8593b0', sky: ['#3b4768', '#a7b6d4'], hill: '#e2eaf6', hill2: '#b3c2db', top: '#ffffff', soil: '#4b5670', soil2: '#363f55', block: '#c9dcff', music: 'world5' },
  ];
  // 9 levels: 3 per world, getting a little harder each time (still friendly: falls only cost a heart)
  const LEVELS = [
    { w: 0, name: 'First Snow',      pieces: 'start flat blocks gap flat spring checkpoint flat power rollers stairs gap secret flat finish' },
    { w: 0, name: 'Gift Hill',       pieces: 'start blocks stairs gap elves checkpoint spring swing floaters flat nose flat finish' },
    { w: 0, name: 'Penguin Pond',    pieces: 'start flat penguins gap blocks checkpoint secret power penguins rollers floaters stairs flat finish' },
    { w: 1, name: 'Lollipop Lane',   pieces: 'start blocks spikes flat secret moving checkpoint elves swing spring stairs gap flat finish' },
    { w: 1, name: 'Gumdrop Gully',   pieces: 'start flat snowman gap secret spikes checkpoint power moving rollers spring floaters elves flat finish' },
    { w: 1, name: 'Sugar Swing',     pieces: 'start owls swing blocks flyers moving spikes checkpoint lift snowman secret nose bigpit spring elves flat finish' },
    { w: 2, name: 'Aurora Steps',    pieces: 'start flat owls stairs spikes2 checkpoint lift swing moving secret penguins snowman flat finish' },
    { w: 2, name: 'Frosty Fortress', pieces: 'start power elves spikes2 bigpit checkpoint spring moving snowman rollers owls secret lift penguins flat finish' },
    { w: 2, name: 'North Pole',      pieces: 'start nose elves bigpit spikes2 checkpoint snowman moving owls swing power rollers floaters lift penguins stairs flat finish' },
    { w: 3, name: 'Cookie Crossing', pieces: 'start flat crumble blocks spring checkpoint flyers conveyor spikes secret stairs flat finish' },
    { w: 3, name: 'Frosting Falls',  pieces: 'start flyers spiky crumble floaters checkpoint lift conveyor2 swing spikes2 spring elves flat finish' },
    { w: 3, name: 'Gumdrop Factory', pieces: 'start spiky moving crumble secret checkpoint flyers conveyor rollers bigpit stairs spiky floaters flat finish' },
    { w: 4, name: 'Windy Ridge',     pieces: 'start flat spiky crumble2 secret checkpoint flyers swing lift spikes2 spring penguins flat finish' },
    { w: 4, name: 'Icicle Caves',    pieces: 'start spikes2 flyers crumble stairs checkpoint spiky rollers moving swing secret bigpit floaters flat finish' },
    { w: 4, name: "Dragon's Summit", pieces: 'start nose spiky crumble2 flyers checkpoint lift swing secret rollers spikes2 spiky spring floaters stairs flat finish' },
  ];
  let MAX_HEARTS = 5; const GIFTS_PER_LIFE = 20, TURBO_NEED = 20;
  const POWER_KEYS = ['shield', 'jump', 'magnet', 'slow'];
  const RIDE = { sleigh: { tiles: 22, speed: 6, cd: 1800 }, rocket: { tiles: 40, speed: 8, cd: 3600 } };
  const GIFT_COLORS = ['#e0483e', '#3e8ee0', '#9b4fe0', '#e0a93e', '#2fb36b'];

  // ---------------------------------------------------------------------------
  let L, grid, cols, items, enemies, platforms, shots, foes, particles, popups;
  let s, camX, frames, hearts, gifts, score, pw, invuln, checkpoint, levelIndex, phase, phaseT, prevJump, coyote, jumpBuf;
  let turbo, ride, rideCD, shotCD, fails = 0, chimneyX = 1e9, starSlot = {};
  let boss = null, arena = null, gun = null, mama = null, arenaC = 0, arenaW = 0, crateT = 0;
  let pinatas = [], bumps = {}, shake = 0, freeze = 0, giftChain = 0, lastGiftF = -99, bestCombo = 0;
  let crumbles = {}, elapsed = 0, runStars = 0, newRecord = false;
  let pendulums = [], launchers = [], wind = { t: 0, on: false, n: 0 };

  const solidCh = ch => ch === 'z' || ch === 'r' || ch === '<' || ch === '>' || ch === 'X' || ch === '#' || ch === '=' || ch === '-' || ch === 'G' || ch === 'C' || ch === 'H' || ch === 'N';
  const tileAt = (c, r) => (r < 0 ? '.' : r >= ROWS ? '.' : c < 0 || c >= cols ? '#' : grid[r][c]);
  const solidAt = (c, r) => solidCh(tileAt(c, r));
  const randPower = () => POWER_KEYS[Math.floor(Math.random() * POWER_KEYS.length)];

  function build(i) {
    L = LEVELS[i]; levelIndex = i;
    const rows = Array.from({ length: ROWS }, () => '');
    pinatas = []; bumps = {};
    let at = 0;
    const list = L.pieces.split(' '); list.splice(list.length - 1, 0, 'arena');
    for (const name of list) {
      const p = PIECES[name], w = p[0].length;
      if (name === 'arena') { arenaC = at; arenaW = w; }
      if (name === 'flat' || name === 'floaters') pinatas.push({ x: (at + Math.floor(w / 2)) * TS, y: (ROWS - 6) * TS, w: 34, h: 38, hp: 3, swing: 0, sv: 0, flash: 0, cd: 0, hue: (at * 37) % 360 });
      at += w;
      for (let r = 0; r < ROWS; r++) rows[r] += r < ROWS - 9 ? '.'.repeat(w) : p[r - (ROWS - 9)];
    }
    cols = rows[0].length;
    grid = rows.map(r => r.split(''));
    // 3 golden stars per level: keep the first, middle and last spot, the others become gifts
    const spots = [];
    for (let c = 0; c < cols; c++) for (let r = 0; r < ROWS; r++) if (grid[r][c] === 'S' || grid[r][c] === 'J') spots.push([r, c]);
    const keep = spots.length <= 3 ? spots : [spots[0], spots[Math.floor((spots.length - 1) / 2)], spots[spots.length - 1]];
    for (const [r, c] of spots) if (!keep.includes(spots.find(p => p[0] === r && p[1] === c))) grid[r][c] = grid[r][c] === 'J' ? 'I' : 'o';
    starSlot = {}; keep.forEach(([r, c], k) => { starSlot[r * 10000 + c] = k; });
    items = []; enemies = []; platforms = []; shots = []; foes = []; particles = []; popups = []; pendulums = []; launchers = []; wind = { t: 0, on: false, n: 0 };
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
      else if (ch === 'y') { elf('spiky', -0.8); put(); }
      else if (ch === 'w') { pendulums.push({ ax: x + 16, ay: y + 4, len: 108, ph: c * 0.9, a: 0, bx: x, by: y }); put(); }
      else if (ch === 'r') { launchers.push({ c, r, t: 40 + (c % 4) * 30, fire: 0 }); }
      else if (ch === 'f') { enemies.push({ t: 'flyer', x: x + 7, y: y + 8, w: 18, h: 24, vx: -0.7, vy: 0, baseY: y + 8, ph: c * 0.7, cd: 0 }); put(); }
      else if (ch === 'S') { items.push({ type: 'gstar', k: starSlot[r * 10000 + c], x: x + 4, y: y + 4, w: 24, h: 24 }); put(); }
      else if (ch === 'm') { platforms.push({ x: x, y: y + 10, w: TS * 3, h: 14, x0: x, x1: x + TS * 7, vx: 1.2, vy: 0 }); put(); }
      else if (ch === 'u') { platforms.push({ x: x, y: y + 10, w: TS * 3, h: 14, y0: y - TS * 5, y1: y + 10, vy: -1, vx: 0 }); put(); }
      else if (ch === 'k') { items.push({ type: 'check', x: x + 8, y: y - 34, w: 16, h: 66, on: false }); put(); }
      else if (ch === 'F') { items.push({ type: 'chimney', x: x - 8, y: y - 64, w: 52, h: 96 }); chimneyX = x; put(); }
    }
  }

  function placeSanta(x, y) {
    s = { float: false, x, y, w: 24, h: 34, vx: 0, vy: 0, ground: false, face: 1, plat: null, chute: 0, sx: 1, sy: 1, run: 0, combo: 0, wasGround: false };
  }

  const SS = {
    LEVELS, WORLDS,
    unlocked() {
      let u = Math.max(1, +store.get('ss-unlocked') || 1);
      for (let i = 0; i < LEVELS.length; i++) if (this.stars(i) > 0) u = Math.max(u, i + 2); // new worlds open for players who already won
      return Math.min(LEVELS.length, u);
    },
    gstars(i) { return +store.get('ss-gs-' + i) || 0; },               // bitmask of golden stars found
    gcount(i) { const m = this.gstars(i); return (m & 1) + (m >> 1 & 1) + (m >> 2 & 1); },
    gtotal() { let n = 0; for (let i = 0; i < LEVELS.length; i++) n += this.gcount(i); return n; },
    bestTime(i) { return +store.get('ss-time-' + i) || 0; },
    fmtTime(f) { const sec = Math.floor(f / 60); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; },
    best(i) { return +store.get('ss-best-' + i) || 0; },
    stars(i) { return +store.get('ss-stars-' + i) || 0; },
    get index() { return levelIndex || 0; },
    get world() { return WORLDS[LEVELS[levelIndex || 0].w]; },
    phase: () => phase,

    start(i) {
      build(i); setupArena(i); placeSanta(TS * 2, (ROWS - 2) * TS - 34);
      MAX_HEARTS = heroId() === 'mama' ? 6 : 5;
      camX = 0; frames = 0; hearts = MAX_HEARTS; gifts = 0; score = 0; invuln = 0;
      pw = { shield: 0, jump: 0, magnet: 0, slow: 0, cane: 0 };
      turbo = 0; ride = null; rideCD = { sleigh: 0, rocket: 0 }; shotCD = 0;
      checkpoint = { x: s.x, y: s.y }; phase = 'play'; phaseT = 0; prevJump = true; coyote = 0; jumpBuf = 0;
      fails = 0; shake = 0; freeze = 0; giftChain = 0; bestCombo = 0; crumbles = {}; elapsed = 0; runStars = 0; newRecord = false;
      this.totalGifts = items.filter(it => it.type === 'gift').length + countGiftBlocks() * 3;
      popups.push({ text: `World ${L.w + 1}-${i % 3 + 1}: ${L.name}`, x: 0, y: 150, t: 150, big: true, screen: true });
      popups.push({ text: `🌟 Find the 3 golden stars! (${this.gcount(i)}/3 found)`, x: 0, y: 228, t: 150, screen: true });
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
      if (arena.on && !arena.done) { popups.push({ text: 'No sleigh now: beat the Monster King!', x: 0, y: 200, t: 70, screen: true }); return; }
      const stop = Math.min(s.x + R.tiles * TS, arena.done ? chimneyX - 7 * TS : arena.x0 - 4 * TS);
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

      elapsed++;
      if (ride) updateRide();
      else {
        // ---- movement
        const acc = s.ground ? 0.55 : 0.38;
        const run = RUN * (heroId() === 'penguin' ? 1.2 : 1);
        if (left())  { s.vx = Math.max(s.vx - acc, -run); s.face = -1; }
        if (right()) { s.vx = Math.min(s.vx + acc, run); s.face = 1; }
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
          } else if (heroId() === 'ninja' && !s.dj && !s.ground) { // ninja double jump with a flip
            s.vy = -JUMP * 0.95; s.dj = true; jumpBuf = 0; s.flip = 24; s.sx = 0.75; s.sy = 1.3;
            for (let i = 0; i < 8; i++) particles.push({ x: s.x + 12, y: s.y + s.h, vx: (Math.random() - .5) * 4, vy: Math.random() * 2, t: 20, life: 20, r: 2.5, c: 'rgba(255,255,255,.8)' });
            beep(600, 1200, 0.1, 'triangle', 0.05);
          }
        }
        s.vy += (s.vy < 0 && j) ? G_UP : G_DOWN;
        if (s.vy > MAXFALL) s.vy = MAXFALL;
        if (s.chute > 0) { s.chute--; if (s.vy > 2) s.vy = 2; }
        s.float = heroId() === 'mama' && !s.ground && s.vy > 0 && j;
        if (s.float && s.vy > 1.4) s.vy = 1.4; // Mama Santa floats on her skirt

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
        if (s.ground) s.dj = false;
        if (s.ground && !s.plat) { // crumbling ice starts to crack under Santa's feet
          const r = Math.floor((s.y + s.h + 1) / TS);
          for (let c = Math.floor(s.x / TS); c <= Math.floor((s.x + s.w - 1) / TS); c++)
            if (grid[r] && grid[r][c] === 'z' && !crumbles[r * 10000 + c]) { crumbles[r * 10000 + c] = { r, c, t: 0 }; beep(300, 200, 0.05, 'square', 0.02); }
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
        if (touchTile(s, '^') && invuln <= 0 && pw.shield <= 0 && heroId() !== 'iceman') hurt();
      }

      // ---- swinging ornaments
      for (const p of pendulums) {
        p.ph += 0.034 * slowK; p.a = Math.sin(p.ph) * 1.05;
        p.bx = p.ax + Math.sin(p.a) * p.len; p.by = p.ay + Math.cos(p.a) * p.len;
        if (Math.abs(p.bx - s.x) > 200) continue;
        const nx = Math.max(s.x, Math.min(p.bx, s.x + s.w)), ny = Math.max(s.y, Math.min(p.by, s.y + s.h));
        if (Math.hypot(p.bx - nx, p.by - ny) < 14 && !ride && pw.shield <= 0 && invuln <= 0) { hurt(p.bx < s.x + 12 ? 1 : -1); s.vy = -6; }
      }
      // ---- snow cannons
      for (const ln of launchers) {
        if (ln.fire > 0) ln.fire--;
        if (Math.abs(ln.c * TS - s.x) > 520 || s.x > ln.c * TS + 40) continue;
        if ((ln.t -= slowK) <= 0) {
          ln.t = 170; ln.fire = 14;
          foes.push({ roll: true, x: ln.c * TS - 4, y: (ln.r + 1) * TS - 14, r: 14, vx: -2.3, vy: 0, spin: 0 });
          for (let i = 0; i < 8; i++) particles.push({ x: ln.c * TS, y: (ln.r + 0.5) * TS, vx: -Math.random() * 3, vy: (Math.random() - .5) * 2, t: 22, life: 22, r: 3, c: '#fff' });
          beep(140, 70, 0.18, 'triangle', 0.05);
        }
      }
      // ---- conveyor belts
      if (s.ground && !ride) {
        const under = tileAt(Math.floor((s.x + s.w / 2) / TS), Math.floor((s.y + s.h + 1) / TS));
        if (under === '<' || under === '>') { const v = s.vx; s.vx = (under === '<' ? -1.5 : 2.2) * slowK; moveX(s); s.vx = v; }
      }
      // ---- wind gusts on Blizzard Peak
      if (L.w === 4 && !ride && !arena.on) {
        wind.t++; const was = wind.on; wind.on = wind.t % 480 > 360;
        if (wind.on && !was && wind.n++ < 3) popups.push({ text: '💨 Wind gust! Keep running!', x: 0, y: 0, t: 80, screen: true });
        if (wind.on) { s.vx -= 0.2 * slowK; if (frames % 3 === 0) particles.push({ x: camX + W / scale() + 10, y: s.y - 80 + Math.random() * 160, vx: -9, vy: 0.5, t: 50, life: 50, r: 1.6, c: 'rgba(255,255,255,.8)' }); }
      } else wind.on = false;
      for (const k in crumbles) {
        const q = crumbles[k]; q.t++;
        if (q.t === 22) {
          grid[q.r][q.c] = '.';
          for (let i = 0; i < 6; i++) particles.push({ x: q.c * TS + Math.random() * TS, y: q.r * TS + 6, vx: (Math.random() - .5) * 2, vy: Math.random() * 2, t: 40, life: 40, r: 3 + Math.random() * 3, c: i % 2 ? '#dff4ff' : '#9fd3ff' });
          beep(180, 60, 0.15, 'square', 0.03);
        }
        if (q.t > 360 && !overlap(s, { x: q.c * TS, y: q.r * TS, w: TS, h: TS })) { grid[q.r][q.c] = 'z'; delete crumbles[k]; }
      }
      // ---- candy cane blaster: fires by itself at the closest elf (same as the tower)
      if (pw.cane > 0 && shotCD === 0) autoFire();
      else if (shotCD === 0) fireGun();
      if (gun.k !== 'pistol' && --gun.t <= 0) { gun = { k: 'pistol', t: Infinity }; popups.push({ text: '🔫 Back to the Snowball Pistol', x: s.x, y: s.y - 30, t: 60 }); }
      // ---- the Monster King's throne room
      if (!arena.on && !arena.done && s.x > arena.x0 + 4 * TS) startBoss();
      if (arena.on && !arena.done) {
        updateBoss(slowK);
        if (--crateT <= 0) { crateT = 540; dropCrate(); }
      } else if (boss.dead) boss.dt++;
      updateMama();

      // ---- items
      for (const it of items) {
        if (it.gone) continue;
        if (it.pop) { it.y += it.vy; it.x += it.vx || 0; it.spin = (it.spin || 0) + (it.vx || 0.1) * 0.08; it.vy += 0.4; if (it.type === 'gift' && it.vy > 2) { it.gone = true; continue; } }
        if (it.chute) { it.y += 1.6; if (solidAt(Math.floor((it.x + 12) / TS), Math.floor((it.y + it.h) / TS))) { it.chute = false; it.y = Math.floor((it.y + it.h) / TS) * TS - it.h; } }
        else if (it.mover) {
          it.vy = Math.min(it.vy + 0.4, 8); it.x += it.vx; moveYItem(it);
          if (solidAt(Math.floor((it.x + (it.vx > 0 ? it.w : 0)) / TS), Math.floor((it.y + it.h / 2) / TS))) it.vx *= -1;
        }
        if (pw.magnet > 0 && it.type === 'gift' && !it.pop) { // gifts fly to Santa
          const dx = s.x + 12 - it.x - 8, dy = s.y + 17 - it.y - 8, d = Math.hypot(dx, dy);
          if (d < 170) { it.x += dx / d * 6; it.y += dy / d * 6; }
        }
        if (it.rise > 0) { it.rise--; it.y -= 2; }
        if (it.pop || !overlap(s, it)) continue; // gifts bursting out are already counted
        if (it.type === 'gift') { it.gone = true; getGift(it.x + 8, it.y + 8, it.color); }
        else if (it.type === 'check') {
          if (!it.on) { it.on = true; checkpoint = { x: it.x - 4, y: it.y + 66 - 34 - 2 }; popups.push({ text: '⭐ Checkpoint!', x: it.x, y: it.y - 10, t: 80 }); Music.jingle('checkpoint'); }
        }
        else if (it.type === 'chimney') { if (!ride) win(it); }
        else if (it.type === 'gun') { it.gone = true; takeGun(it.k); }
        else if (it.type === 'gstar') { it.gone = true; takeStar(it); }
        else { it.gone = true; takePower(it); }
      }

      // ---- elves
      for (const e of enemies) {
        if (e.dead) { e.dt--; e.y += e.vy; e.vy += 0.5; continue; }
        if (Math.abs(e.x - s.x) > W + 120) continue; // only wake up near Santa
        const sp = slowK;
        if (e.t === 'flyer') { // candy-copter: bobs up and down, turns at walls
          e.x += e.vx * sp; if (hitsWall(e)) e.vx *= -1;
          e.ph += 0.045 * sp; e.y = e.baseY + Math.sin(e.ph) * 46;
          if (++e.cd > 200) { e.cd = 0; e.vx *= -1; }
        } else if (e.t === 'elf' || e.t === 'runner' || e.t === 'hopper' || e.t === 'spiky') {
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
        if (e.t === 'spiky' && s.vy > 0 && s.y + s.h - e.y < 16) { // ouch, spikes! bounce off
          s.vy = -STOMP; s.ground = false; if (invuln <= 0) hurt(e.x < s.x ? 1 : -1);
          popups.push({ text: 'Ouch! Spikes! Shoot him 🔫', x: e.x - 30, y: e.y - 16, t: 60 });
        } else if (s.vy > 0 && s.y + s.h - e.y < 16) { // stomp
          s.combo++; bestCombo = Math.max(bestCombo, s.combo);
          squash(e, false, 100 * Math.min(8, s.combo)); s.vy = jumpK() ? -JUMP : -STOMP; s.ground = false;
          s.sx = 0.75; s.sy = 1.3; freeze = 3; shake = Math.max(shake, 3);
          if (s.combo >= 2) popups.push({ text: `🔥 COMBO x${s.combo}!`, x: 0, y: 230, t: 70, big: true, screen: true });
        } else if (invuln <= 0) hurt(e.x < s.x ? 1 : -1);
      }
      enemies = enemies.filter(e => !e.dead || e.dt > -60);

      // ---- snowballs from throwing elves
      for (const f of foes) {
        if (f.wave) { // shockwave runs along the floor: jump over it
          f.x += f.vx * slowK; f.t++;
          if (f.t > 110 || solidAt(Math.floor(f.x / TS), Math.floor((f.y - 6) / TS))) { f.gone = true; continue; }
          if (f.t % 3 === 0) particles.push({ x: f.x, y: f.y, vx: 0, vy: -1.5, t: 14, life: 14, r: 3, c: '#cfefff' });
          if (overlap(s, { x: f.x - 10, y: f.y - 18, w: 20, h: 18 })) { f.gone = true; if (!ride && pw.shield <= 0 && invuln <= 0) hurt(f.vx > 0 ? 1 : -1); }
          continue;
        }
        if (f.roll) { // big rolling snowball
          f.x += f.vx * slowK; f.spin += f.vx / f.r * slowK;
          if (!solidAt(Math.floor(f.x / TS), Math.floor((f.y + f.r + 2) / TS))) { f.vy += 0.5 * slowK; f.y += f.vy * slowK; }
          if (f.y > LVH + 40 || f.x < camX - 200 || solidAt(Math.floor((f.x - f.r) / TS), Math.floor(f.y / TS))) { f.gone = true; burst(f.x, f.y, '#fff'); continue; }
          if (frames % 6 === 0) particles.push({ x: f.x + f.r, y: f.y + f.r - 2, vx: 1, vy: -0.6, t: 16, life: 16, r: 2.5, c: 'rgba(255,255,255,.8)' });
          if (overlap(s, { x: f.x - f.r + 3, y: f.y - f.r + 2, w: f.r * 2 - 6, h: f.r * 2 - 2 })) {
            if (s.vy > 0 && s.y + s.h - (f.y - f.r) < 16) { f.gone = true; s.vy = jumpK() ? -JUMP : -STOMP; s.ground = false; score += 150; popups.push({ text: '+150', x: f.x - 10, y: f.y - 20, t: 45 }); for (let i = 0; i < 14; i++) particles.push({ x: f.x, y: f.y, vx: (Math.random() - .5) * 6, vy: -Math.random() * 5, t: 30, life: 30, r: 3, c: '#fff' }); beep(500, 200, 0.12, 'square', 0.04); }
            else { f.gone = true; burst(f.x, f.y, '#fff'); if (!ride && pw.shield <= 0 && invuln <= 0) hurt(1); }
          }
          continue;
        }
        if (f.shard) { // dragon breath shard skims the floor: jump over it
          f.x += f.vx * slowK; f.t++;
          if (f.t > 160 || solidAt(Math.floor(f.x / TS), Math.floor(f.y / TS))) { f.gone = true; burst(f.x, f.y, '#cfefff'); continue; }
          if (f.t % 2 === 0) particles.push({ x: f.x - f.vx * 2, y: f.y + (Math.random() - .5) * 6, vx: 0, vy: 0, t: 12, life: 12, r: 2.5, c: f.look === 'fire' ? '#ffb02e' : '#cfefff' });
          if (overlap(s, { x: f.x - 10, y: f.y - 7, w: 20, h: 14 })) { f.gone = true; if (!ride && pw.shield <= 0 && invuln <= 0) hurt(f.vx > 0 ? 1 : -1); }
          continue;
        }
        if (f.warn > 0) { f.warn -= slowK; continue; } // shadow on the floor first, then it falls
        f.x += f.vx * slowK; f.y += f.vy * slowK; f.vy += (f.drop ? 0.32 : 0.25) * slowK;
        if (f.y > LVH || solidAt(Math.floor(f.x / TS), Math.floor(f.y / TS))) { f.gone = true; burst(f.x, f.y, '#fff'); continue; }
        if (overlap(s, { x: f.x - 5, y: f.y - 5, w: 10, h: 10 })) { f.gone = true; if (!ride && pw.shield <= 0 && invuln <= 0) hurt(f.vx > 0 ? 1 : -1); }
      }
      foes = foes.filter(f => !f.gone);

      // ---- candy canes in flight
      for (const c of shots) {
        c.t++; c.x += c.vx; c.y += c.vy; c.rot += 0.45 * Math.sign(c.vx || 1);
        if (solidAt(Math.floor(c.x / TS), Math.floor(c.y / TS)) || c.t > 70) { c.gone = true; if (c.kind === 'bazooka') explode(c.x, c.y); continue; }
        if (c.gone) continue;
        if (c.kind === 'bazooka') { c.vy += 0.05; if (c.t % 2 === 0) particles.push({ x: c.x - c.vx, y: c.y, vx: 0, vy: 0, t: 14, life: 14, r: 3, c: '#ffb02e' }); }
        for (const e of enemies) if (!e.dead && overlap({ x: c.x - 6, y: c.y - 6, w: 12, h: 12 }, e)) { squash(e, true); c.gone = true; break; }
        if (!c.gone && arena.on && !boss.dead && overlap({ x: c.x - 6, y: c.y - 6, w: 12, h: 12 }, boss)) { c.gone = true; hitBoss(c.dmg || 1, c.x, c.y); }
        if (c.gone && c.kind === 'bazooka') explode(c.x, c.y);
        for (const f of foes) if (Math.hypot(f.x - c.x, f.y - c.y) < (f.roll ? f.r + 4 : 14)) { f.gone = true; c.gone = true; burst(f.x, f.y, '#fff'); }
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
      drawSky(Wd, sc, top);
      drawBackdrop(Wd, sc, top);

      ctx.save();
      ctx.translate(shake ? (Math.random() - .5) * shake * 2 : 0, top + (shake ? (Math.random() - .5) * shake * 2 : 0)); ctx.scale(sc, sc); ctx.translate(-Math.round(camX), 0);
      const c0 = Math.max(0, Math.floor(camX / TS) - 1), c1 = Math.min(cols, Math.ceil((camX + viewW) / TS) + 1);
      for (let r = 0; r < ROWS; r++) for (let c = c0; c < c1; c++) drawTile(grid[r][c], c, r, Wd);
      for (const p of platforms) drawPlatform(p, Wd);
      for (const p of pendulums) if (Math.abs(p.ax - camX - viewW / 2) < viewW) drawPendulum(p);
      for (const it of items) if (!it.gone && it.x + 60 > camX && it.x < camX + viewW + 20) drawThing(it);
      if (mama.x + 60 > camX && mama.x - 60 < camX + viewW) drawMama();
      if (!boss.dead || boss.dt < 60) if (boss.x + 140 > camX && boss.x - 80 < camX + viewW) drawBoss();
      for (const e of enemies) if (e.x + 40 > camX && e.x < camX + viewW + 40) drawEnemy(e);
      ctx.fillStyle = '#fff';
      for (const f of foes) drawFoe(f);
      for (const c of shots) drawShot(c);
      for (const pn of pinatas) if (pn.x + 60 > camX && pn.x - 60 < camX + viewW) drawPinata(pn);
      for (const q of particles) {
        ctx.globalAlpha = Math.max(0, q.t / (q.life || 30)); ctx.fillStyle = q.c;
        if (q.r) { ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1.4 - q.t / (q.life || 30) * 0.6), 0, 7); ctx.fill(); }
        else if (q.heart) { ctx.font = '12px serif'; ctx.textAlign = 'center'; ctx.fillText('💕', q.x, q.y); }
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
        ctx.globalAlpha = Math.min(1, q.t / 25); ctx.textAlign = 'center'; ctx.font = font(14, 800);
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,20,40,.75)'; ctx.lineJoin = 'round'; ctx.strokeText(q.text, q.x + 10, q.y);
        ctx.fillStyle = '#ffe27a'; ctx.fillText(q.text, q.x + 10, q.y);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      const bottom = top + LVH * sc;
      if (bottom < H) { ctx.fillStyle = Wd.soil2; ctx.fillRect(0, bottom, W, H - bottom); }
      if (pw.slow > 0) { ctx.fillStyle = 'rgba(160,220,255,.12)'; ctx.fillRect(0, 0, W, H); }
      const vg = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, L.w === 2 ? 'rgba(0,0,20,.45)' : 'rgba(10,20,50,.28)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      drawHUD();
    },

    overLines() {
      if (phase === 'win') {
        const st = this.lastStars;
        return [[`🎉 Level clear! ${L.name}`, 28, '#7dff9e'],
          ['⭐'.repeat(st) + '☆'.repeat(3 - st), 34, '#ffe27a'],
          [`🎁 ${gifts} gifts   ·   Score ${score}` + (bestCombo >= 2 ? `   ·   🔥 x${bestCombo}` : ''), 18, '#fff'],
          [`⏱ ${SS.fmtTime(elapsed)}` + (newRecord ? '  NEW RECORD! 🏆' : `  (best ${SS.fmtTime(SS.bestTime(levelIndex))})`) + `   ·   🌟 ${SS.gcount(levelIndex)}/3`, 16, newRecord ? '#7dff9e' : '#ffe27a'],
          [levelIndex + 1 < LEVELS.length ? `Next: ${LEVELS[levelIndex + 1].name}` : '🎅 You saved Christmas! All levels done!', 15, '#bcd'], [`💕 ${captive().name} is safe!`, 15, '#ff9bc8']];
      }
      return [[arena.on ? 'The Monster King won this time!' : 'The elves got Santa!', 28, '#ff8a9a'], [`World ${L.w + 1}-${levelIndex % 3 + 1}: ${L.name}`, 18, '#fff'],
        [`🎁 ${gifts} gifts   ·   Score ${score}`, 16, '#bcd'], ['Try again: star poles save your spot!', 14, '#bcd']];
    },
    playLabel() { return phase === 'win' ? (levelIndex + 1 < LEVELS.length ? '▶  NEXT LEVEL' : '▶  PLAY AGAIN') : '▶  TRY AGAIN'; },
    again() { this.start(phase === 'win' && levelIndex + 1 < LEVELS.length ? levelIndex + 1 : levelIndex); },

    // test helpers
    captiveFor(i) { const f = FRIENDS[heroId()] || FRIENDS.santa; return Heroes.get(f[i % f.length]); },
    get _boss() { return boss; }, get _arena() { return arena; }, get _gun() { return gun; }, get _mama() { return mama; }, _gunSet(k) { gun = { k, t: GUNS[k].dur }; }, _hitBoss(d) { hitBoss(d, boss.x + 30, boss.y + 30); },
    get _s() { return s; }, get _enemies() { return enemies; }, get _items() { return items; }, get _hearts() { return hearts; },
    get _gifts() { return gifts; }, get _pw() { return pw; }, get _cols() { return cols; }, get _turbo() { return turbo; }, get _ride() { return ride; },
    get _grid() { return grid; }, get _pinatas() { return pinatas; }, get _combo() { return s.combo; }, get _bestCombo() { return bestCombo; }, get _shots() { return shots; }, get _checkpoint() { return checkpoint; }, get _platforms() { return platforms; },
    _set(o) { if ('hearts' in o) hearts = o.hearts; if ('turbo' in o) turbo = o.turbo; if ('invuln' in o) invuln = o.invuln; if (o.pw) Object.assign(pw, o.pw); if (o.rideCD) Object.assign(rideCD, o.rideCD); },
    _place(x, y) { s.x = x; s.y = y; s.vx = 0; s.vy = 0; },
    get _foes() { return foes; }, get _pendulums() { return pendulums; }, get _launchers() { return launchers; }, get _wind() { return wind; }, get _elapsed() { return elapsed; }, get _crumbles() { return crumbles; },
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
      for (let c = c0; c <= c1; c++) if (solidAt(c, r) || (isSanta && (tileAt(c, r) === 'I' || tileAt(c, r) === 'J'))) { o.y = (r + 1) * TS; o.vy = 0; if (isSanta) bump(c, r); break; }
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
    } else if (ch === 'I' || ch === 'J') { // secret block!
      grid[r][c] = '-';
      popups.push({ text: '✨ Secret block!', x: x - 20, y: y - 30, t: 60 });
      if (ch === 'J') items.push({ type: 'gstar', k: starSlot[r * 10000 + c], x: x + 4, y: y - 8, w: 24, h: 24, rise: 18 });
      else for (let i = 0; i < 3; i++) {
        const col = GIFT_COLORS[(c + i) % 5];
        items.push({ type: 'gift', x: x + 8, y: y - 20, w: 16, h: 16, color: col, hue: (c * 47 + i * 120) % 360, pop: true, vy: -7 - i * 1.5, vx: (i - 1) * 1.2 });
        getGift(x + 16, y - 10, col);
      }
      beep(700, 1800, 0.25, 'triangle', 0.06); score += 100;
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
  function takeStar(it) {
    const k = it.k || 0;
    runStars |= 1 << k;
    const had = SS.gstars(levelIndex); store.set('ss-gs-' + levelIndex, had | (1 << k));
    score += 500; freeze = 6; shake = Math.max(shake, 5);
    for (let i = 0; i < 30; i++) particles.push({ x: it.x + 12, y: it.y + 12, vx: (Math.random() - .5) * 9, vy: (Math.random() - .5) * 9, t: 40, life: 40, r: 2 + Math.random() * 3, c: i % 2 ? '#ffe27a' : '#fff' });
    popups.push({ text: `🌟 GOLDEN STAR ${SS.gcount(levelIndex)}/3!`, x: 0, y: 180, t: 110, big: true, screen: true });
    if (SS.gcount(levelIndex) === 3 && !(had === 7)) popups.push({ text: 'All 3 found in this level! 🏆', x: 0, y: 214, t: 110, screen: true });
    Music.jingle('checkpoint'); beep(800, 2400, 0.4, 'triangle', 0.08);
  }
  function win(ch) {
    phase = 'win'; phaseT = 0; s.vx = 0; s.vy = 0; s.x = ch.x + ch.w / 2 - s.w / 2; s.y = ch.y - s.h;
    score += gifts * 5 + hearts * 100;
    const ratio = gifts / Math.max(1, SS.totalGifts);
    SS.lastStars = 1 + (ratio >= 0.5 ? 1 : 0) + (ratio >= 0.85 && fails === 0 ? 1 : 0);
    if (score > SS.best(levelIndex)) store.set('ss-best-' + levelIndex, score);
    const bt = SS.bestTime(levelIndex); newRecord = !bt || elapsed < bt;
    if (newRecord) store.set('ss-time-' + levelIndex, elapsed);
    if (SS.lastStars > SS.stars(levelIndex)) store.set('ss-stars-' + levelIndex, SS.lastStars);
    if (levelIndex + 2 > SS.unlocked()) store.set('ss-unlocked', Math.min(LEVELS.length, levelIndex + 2));
    Music.stop(); Music.jingle('win');
  }
  function winAnim() {
    phaseT++;
    if (phaseT < 50) { s.x += 0.6; s.face = 1; } // walk in through the castle door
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
    for (const q of popups) { q.t--; q.age = (q.age || 0) + 1; if (!q.screen) q.y -= 0.5; }
    popups = popups.filter(q => q.t > 0);
  }
  // ---------------------------------------------------------------------------
  // drawing
  function drawSky(Wd, sc, top) {
    const par = camX * 0.05, t = frames;
    // sun or moon with a soft glow
    const sx = W * 0.76 - par * 0.3, sy = top + LVH * sc * (L.w === 3 ? 0.32 : 0.18);
    const glowC = ['rgba(255,246,200,', 'rgba(255,214,232,', 'rgba(220,235,255,', 'rgba(255,190,110,', 'rgba(235,240,255,'][L.w];
    const gr = ctx.createRadialGradient(sx, sy, 6, sx, sy, L.w === 3 ? 170 : 120);
    gr.addColorStop(0, glowC + '.95)'); gr.addColorStop(0.25, glowC + '.35)'); gr.addColorStop(1, glowC + '0)');
    ctx.fillStyle = gr; ctx.fillRect(sx - 180, sy - 180, 360, 360);
    ctx.fillStyle = L.w === 2 ? '#f4f7ff' : L.w === 3 ? '#ffd27a' : L.w === 4 ? 'rgba(255,255,255,.75)' : '#fff8dc';
    ctx.beginPath(); ctx.arc(sx, sy, L.w === 3 ? 34 : 24, 0, 7); ctx.fill();
    if (L.w === 2) { ctx.fillStyle = Wd.sky[0]; ctx.beginPath(); ctx.arc(sx + 9, sy - 6, 21, 0, 7); ctx.fill(); }
    // light rays on sunny worlds
    if (L.w === 0 || L.w === 3) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const a = 2.1 + i * 0.22 + Math.sin(t * 0.004 + i) * 0.03;
        ctx.fillStyle = `rgba(255,240,200,${0.035 + (i % 2) * 0.02})`;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * 900, sy + Math.sin(a) * 900); ctx.lineTo(sx + Math.cos(a + 0.07) * 900, sy + Math.sin(a + 0.07) * 900); ctx.fill();
      }
      ctx.restore();
    }
    // soft drifting clouds
    const ca = L.w === 2 ? 0.12 : L.w === 4 ? 0.55 : 0.8;
    for (let i = 0; i < 6; i++) {
      const span = W + 260, x = ((i * 197 - camX * 0.08 - t * (0.12 + i * 0.02)) % span + span) % span - 130;
      const y = top + 40 + (i * 53) % 150, k = 0.7 + (i % 3) * 0.25;
      ctx.fillStyle = `rgba(255,255,255,${ca * (0.55 + (i % 2) * 0.25)})`;
      ctx.beginPath(); ctx.ellipse(x, y, 46 * k, 14 * k, 0, 0, 7); ctx.ellipse(x - 22 * k, y + 2, 26 * k, 11 * k, 0, 0, 7); ctx.ellipse(x + 18 * k, y - 8 * k, 28 * k, 16 * k, 0, 0, 7); ctx.fill();
    }
    // far mountains with snow caps
    const base = top + LVH * sc * 0.62, mp = camX * 0.12;
    ctx.fillStyle = Wd.mount;
    ctx.beginPath(); ctx.moveTo(0, H);
    const peaks = [];
    for (let i = -1; i < 7; i++) {
      const px = i * 110 - (mp % 110), id = Math.floor(mp / 110) + i, hgt = 90 + ((id * 37) % 5) * 22;
      ctx.lineTo(px - 55, base - 40); ctx.lineTo(px, base - 40 - hgt); peaks.push([px, base - 40 - hgt]);
      ctx.lineTo(px + 55, base - 40);
    }
    ctx.lineTo(W, H); ctx.fill();
    if (L.w !== 1 && L.w !== 3) {
      ctx.fillStyle = L.w === 2 ? 'rgba(220,235,255,.55)' : 'rgba(255,255,255,.85)';
      for (const [px, py] of peaks) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 16, py + 20); ctx.lineTo(px - 6, py + 16); ctx.lineTo(px, py + 22); ctx.lineTo(px + 7, py + 15); ctx.lineTo(px + 16, py + 20); ctx.closePath(); ctx.fill(); }
    }
    // haze where the mountains meet the hills
    const hz = ctx.createLinearGradient(0, base - 90, 0, base + 10); hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(1, L.w === 2 ? 'rgba(60,80,150,.25)' : 'rgba(255,255,255,.28)');
    ctx.fillStyle = hz; ctx.fillRect(0, base - 90, W, 100);
  }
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
      else if (L.w === 3) k === 1 ? drawGingerHouse(x, y) : drawLolly(x, y);
      else if (L.w === 4) k === 1 ? drawIgloo(x, y) : drawPine(x, y, '#3d5a6e');
      else k === 1 ? drawIgloo(x, y) : drawPine(x, y, '#1f4f5a');
    }
    if (L.w === 4) { // blizzard wind streaks (much stronger during a gust)
      ctx.strokeStyle = wind.on ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < (wind.on ? 40 : 14); i++) { const x = W - ((i * 173 + frames * 7) % (W + 120)), y = (i * 89) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y - 6); ctx.stroke(); }
    }
    // falling snow
    ctx.fillStyle = L.w === 1 ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.7)';
    for (let i = 0; i < (L.w === 4 ? 90 : 40); i++) {
      const x = (i * 131 + frames * 0.4 - par * 0.5) % W, y = (i * 71 + frames * (0.6 + (i % 3) * 0.3)) % H;
      ctx.fillRect(x < 0 ? x + W : x, y, 2, 2);
    }
  }
  // small things that make the ground feel alive: lamps, bushes, candy, crystals
  function groundDeco(c, x, y) {
    const h = (c * 73 + 11) % 19, w = L.w, t = frames;
    if (tileAt(c, ROWS - 3) !== '.' || tileAt(c, ROWS - 4) !== '.') return;
    if (h === 0) { // lamp post with a warm glow
      ctx.fillStyle = '#2b2f3a'; ctx.fillRect(x + 14, y - 50, 4, 50); ctx.fillRect(x + 10, y - 4, 12, 4);
      const lc = w === 1 || w === 3 ? '#ff8ac0' : '#ffd36b';
      const gl = ctx.createRadialGradient(x + 16, y - 56, 2, x + 16, y - 56, 34 + Math.sin(t * 0.05 + c) * 3);
      gl.addColorStop(0, lc); gl.addColorStop(0.3, lc + '66'); gl.addColorStop(1, lc + '00');
      ctx.fillStyle = gl; ctx.fillRect(x - 24, y - 96, 80, 80);
      ctx.fillStyle = '#2b2f3a'; roundRect(x + 9, y - 64, 14, 14, 3); ctx.fill();
      ctx.fillStyle = lc; roundRect(x + 11, y - 62, 10, 10, 2); ctx.fill();
      ctx.fillStyle = '#e0283c'; ctx.beginPath(); ctx.moveTo(x + 16, y - 46); ctx.lineTo(x + 9, y - 40); ctx.lineTo(x + 23, y - 40); ctx.fill(); // bow
    } else if (h === 5 || h === 12) {
      if (w === 0 || w === 4) { ctx.fillStyle = w === 4 ? '#3d5a6e' : '#2f7d4f'; ctx.beginPath(); ctx.moveTo(x + 16, y - 22); ctx.lineTo(x + 6, y); ctx.lineTo(x + 26, y); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 16, y - 22); ctx.lineTo(x + 11, y - 13); ctx.lineTo(x + 21, y - 13); ctx.fill(); }
      else if (w === 1 || w === 3) { const cc = ['#ff5a8a', '#7dff9e', '#7ab8ff', '#ffe27a'][c % 4]; ctx.fillStyle = shade(x + 16, y - 6, 9, '#fff', cc); ctx.beginPath(); ctx.arc(x + 16, y - 2, 8, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 12, y - 7, 2, 2); }
      else { ctx.fillStyle = 'rgba(160,220,255,.85)'; ctx.beginPath(); ctx.moveTo(x + 12, y); ctx.lineTo(x + 15, y - 20); ctx.lineTo(x + 18, y); ctx.moveTo(x + 17, y); ctx.lineTo(x + 22, y - 13); ctx.lineTo(x + 24, y); ctx.fill(); }
    } else if (h === 9 && w !== 2) { // little present left in the snow
      ctx.fillStyle = GIFT_COLORS[c % 5]; ctx.fillRect(x + 10, y - 10, 12, 10); ctx.fillStyle = '#fff'; ctx.fillRect(x + 15, y - 10, 2, 10); ctx.fillRect(x + 10, y - 6, 12, 2);
    }
  }
  function drawGingerHouse(x, y) {
    ctx.fillStyle = '#b8682e'; ctx.fillRect(x - 18, y - 26, 36, 28);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 24, y - 24); ctx.lineTo(x, y - 46); ctx.lineTo(x + 24, y - 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a4a1e'; ctx.beginPath(); ctx.moveTo(x - 20, y - 26); ctx.lineTo(x, y - 42); ctx.lineTo(x + 20, y - 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5a8a'; ctx.fillRect(x - 5, y - 12, 10, 14);
    ctx.fillStyle = '#7dff9e'; ctx.beginPath(); ctx.arc(x - 11, y - 18, 3, 0, 7); ctx.arc(x + 11, y - 18, 3, 0, 7); ctx.fill();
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
        if (r >= ROWS - 3 && !(c >= arenaC && c < arenaC + arenaW)) groundDeco(c, x, y);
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
      if (ch !== 'G') { ctx.font = '12px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('✦', x + TS / 2, y - 4 + bob); }
    } else if (ch === '-') {
      const bt = bumps[r * 10000 + c] || 0, by = y - Math.sin(bt / 10 * Math.PI) * 9;
      ctx.fillStyle = '#8a7f78'; roundRect(x + 2, by + 2, TS - 4, TS - 4, 5); ctx.fill();
      ctx.fillStyle = '#a39890'; ctx.fillRect(x + TS / 2 - 3, by + 2, 6, TS - 4);
    } else if (ch === 'r') { // snow cannon
      const ln = launchers.find(l => l.c === c && l.r === r), kick = ln && ln.fire > 0 ? ln.fire * 0.4 : 0;
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + 16, y + TS, 18, 4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = shade(x + 16, y + 14, 16, '#8a5a34', '#4a2c14'); roundRect(x + 4, y + 10, 26, 22, 5); ctx.fill();
      ctx.fillStyle = shade(x + 6, y + 14, 12, '#6a7284', '#2b2f3a'); roundRect(x - 6 + kick, y + 8, 24, 14, 7); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(x - 5 + kick, y + 15, 3, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; roundRect(x + 2, y + 6, 30, 6, 3); ctx.fill();
    } else if (ch === '<' || ch === '>') { // conveyor belt
      const dir = ch === '<' ? -1 : 1, off = ((frames * (ch === '<' ? 1.5 : 2.2)) % 16) * dir;
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x, y + 16, TS, 6);
      ctx.fillStyle = shade(x + 16, y + 6, 18, '#5a5f70', '#262a36'); ctx.fillRect(x, y, TS, 16);
      ctx.save(); ctx.beginPath(); ctx.rect(x, y + 2, TS, 10); ctx.clip();
      ctx.fillStyle = ch === '<' ? '#ff8a5a' : '#7dff9e';
      for (let k = -1; k < 3; k++) { const cx2 = x + k * 16 + off; ctx.beginPath(); ctx.moveTo(cx2 + 8 - 4 * dir, y + 3); ctx.lineTo(cx2 + 8 + 4 * dir, y + 7); ctx.lineTo(cx2 + 8 - 4 * dir, y + 11); ctx.lineTo(cx2 + 8 - 1 * dir, y + 7); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = '#c9a26a'; for (const k of [4, 28]) { ctx.beginPath(); ctx.arc(x + k, y + 14, 3, 0, 7); ctx.fill(); }
    } else if (ch === 'z') { // crumbling ice slab
      const q = crumbles[r * 10000 + c], jit = q ? (Math.random() - .5) * 3 : 0;
      const g = ctx.createLinearGradient(0, y, 0, y + 18); g.addColorStop(0, '#f2fbff'); g.addColorStop(1, '#8cc8ee');
      ctx.fillStyle = g; roundRect(x + 1 + jit, y + jit, TS - 2, 18, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(60,110,160,.55)'; ctx.lineWidth = 1.2; ctx.beginPath();
      ctx.moveTo(x + 8 + jit, y + 2); ctx.lineTo(x + 13 + jit, y + 9); ctx.lineTo(x + 10 + jit, y + 16);
      ctx.moveTo(x + 22 + jit, y + 3); ctx.lineTo(x + 19 + jit, y + 10); ctx.stroke();
      ctx.fillStyle = 'rgba(140,200,238,.6)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + 5 + i * 10, y + 18); ctx.lineTo(x + 8 + i * 10, y + 25); ctx.lineTo(x + 11 + i * 10, y + 18); ctx.fill(); }
    } else if (ch === 'I' || ch === 'J') { // hidden: just a faint twinkle now and then
      const k = (frames + c * 37) % 150;
      if (k < 20) { ctx.globalAlpha = Math.sin(k / 20 * Math.PI) * 0.7; ctx.fillStyle = '#fff'; ctx.font = '12px serif'; ctx.textAlign = 'center'; ctx.fillText('✨', x + 16, y + 20); ctx.globalAlpha = 1; }
    } else if (ch === 'X') { // ice gate of the throne room
      const g = ctx.createLinearGradient(x, 0, x + TS, 0); g.addColorStop(0, '#e8f6ff'); g.addColorStop(0.5, '#9fd4f5'); g.addColorStop(1, '#5d9ccc');
      ctx.fillStyle = g; ctx.fillRect(x + 4, y, TS - 8, TS);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 7, y, 3, TS);
      if (r % 3 === 0) { ctx.fillStyle = '#ffd35c'; ctx.fillRect(x + 2, y + 12, TS - 4, 5); }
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
      items.push(Math.random() < 0.6 ? { type: 'gun', k: randGun(), x: pn.x - 12, y: pn.y, w: 24, h: 20, mover: true, vx: 1.2, vy: -5 } : { type: randPower(), mover: true, x: pn.x - 8, y: pn.y, w: 16, h: 16, vx: 1.2, vy: -5 });
    }
  }


  // =========================================================================
  // Monster King boss, Mama Santa and Santa's guns
  const BOSS = [
    { name: 'GRUMBLOR THE YETI KING',    fur: '#eef7ff', dark: '#86a9cf', horn: '#d9c7a0', cape: '#5b2a86' },
    { name: 'SOURPUSS THE CANDY OGRE',   fur: '#ff9bd2', dark: '#a8366f', horn: '#fff1a8', cape: '#2a7a5b' },
    { name: 'FROSTFANG THE AURORA KING', fur: '#64dccb', dark: '#17646b', horn: '#e8e0ff', cape: '#a0192e', attacks: ['rain'] },
    { name: 'CRUMBLEJAW THE GINGER GIANT', fur: '#d18a46', dark: '#7a4418', horn: '#fff3e0', cape: '#1f7a4a', icing: true, attacks: ['rain', 'rain', 'breath'], rain: 'gum', breath: 'fire' },
    { name: 'BLIZZARA THE SNOW DRAGON', fur: '#bfe3ff', dark: '#4a6fae', horn: '#ffffff', cape: '#2b1f5a', wings: true, attacks: ['breath', 'breath', 'rain'], rain: 'ice', breath: 'ice' },
  ];
  const GUNS = {
    pistol:  { name: 'Snowball Pistol', icon: '🔫', color: '#cfefff', rate: 26, bossRate: 13, dmg: 1,   speed: 10, dur: Infinity },
    shotgun: { name: 'Candy Shotgun',   icon: '🍭', color: '#ff7eb6', rate: 30, dmg: 1,   speed: 10, dur: 900, pellets: 3 },
    bazooka: { name: 'Gift Bazooka',    icon: '💥', color: '#ffb02e', rate: 48, dmg: 4,   speed: 7,  dur: 900 },
    star:    { name: 'Star Blaster',    icon: '🌟', color: '#ffe27a', rate: 7,  dmg: 0.6, speed: 12, dur: 720 },
  };
  const randGun = () => ['shotgun', 'bazooka', 'star'][Math.floor(Math.random() * 3)];
  const FLOOR = () => (ROWS - 2) * TS;
  // who needs saving depends on the hero you picked: their best friend first, then the others level by level
  const FRIENDS = {
    santa:   ['mama', 'penguin', 'iceman', 'ninja'],
    mama:    ['santa', 'penguin', 'ninja', 'iceman'],
    penguin: ['iceman', 'mama', 'santa', 'ninja'],
    iceman:  ['penguin', 'santa', 'mama', 'ninja'],
    ninja:   ['santa', 'mama', 'iceman', 'penguin'],
  };
  const captive = () => { const f = FRIENDS[heroId()] || FRIENDS.santa; return Heroes.get(f[(levelIndex || 0) % f.length]); };

  function setupArena(i) {
    arena = { x0: arenaC * TS, x1: (arenaC + arenaW) * TS, on: false, done: false };
    // an ice gate keeps the chimney shut until the Monster King is beaten
    for (let r = 0; r < ROWS - 2; r++) grid[r][arenaC + arenaW - 1] = 'X';
    const hp = 18 + i * 5;
    boss = { x: arena.x1 - 7 * TS, y: FLOOR() - 76, w: 64, h: 76, vx: 0, vy: 0, ground: true, face: -1, hp, max: hp,
      st: 'wait', t: 0, inv: 0, flash: 0, sq: 1, rage: false, dead: false, dt: 0, shots: 0, walk: 0, lvl: i, half: false };
    mama = { x: (arenaC + arenaW + 3) * TS, y: FLOOR(), caged: true, t: 0, face: -1 };
    gun = { k: 'pistol', t: Infinity }; crateT = 300;
  }
  function startBoss() {
    arena.on = true;
    for (let r = 0; r < ROWS - 2; r++) grid[r][arenaC] = 'X'; // no running away!
    boss.st = 'intro'; boss.t = 100; shake = 12;
    popups.push({ text: '👑 ' + BOSS[L.w].name, x: 0, y: 160, t: 150, big: true, screen: true });
    popups.push({ text: `💕 Save ${captive().name}! Your gun fires by itself`, x: 0, y: 196, t: 170, screen: true });
    Music.play('boss'); beep(90, 50, 0.9, 'sawtooth', 0.09);
    items.push({ type: 'gun', k: randGun(), x: s.x + 70, y: FLOOR() - 140, w: 24, h: 20, chute: true });
  }
  function dropCrate() {
    const x = arena.x0 + 3 * TS + Math.random() * (arena.x1 - arena.x0 - 7 * TS);
    items.push({ type: 'gun', k: Math.random() < 0.25 ? 'heart' : randGun(), x, y: 40, w: 24, h: 20, chute: true });
  }
  function takeGun(k) {
    if (k === 'heart') return takePower({ type: 'heart', x: s.x, y: s.y });
    gun = { k, t: GUNS[k].dur };
    popups.push({ text: `${GUNS[k].icon} ${GUNS[k].name}!`, x: 0, y: 200, t: 100, big: true, screen: true });
    beep(300, 1400, 0.35, 'square', 0.07); score += 50;
  }
  // nearest target: an elf, or the Monster King during the fight
  function target(range) {
    const sx = s.x + 12, sy = s.y + 14; let best = null, bd = Infinity;
    for (const e of enemies) {
      if (e.dead) continue;
      const ex = e.x + 9, ey = e.y + 12, dx = ex - sx, dy = ey - sy;
      if (Math.abs(dx) > range || Math.abs(dy) > 130) continue;
      const d = Math.hypot(dx, dy * 1.5); if (d < bd) { bd = d; best = { x: ex, y: ey }; }
    }
    if (arena.on && !boss.dead && boss.st !== 'intro') {
      const bx = boss.x + boss.w / 2, by = boss.y + boss.h * 0.45, d = Math.hypot(bx - sx, by - sy) * 0.8;
      if (Math.abs(bx - sx) < 460 && d < bd) best = { x: bx, y: by, boss: true };
    }
    return best;
  }
  function fireGun() {
    if (ride) return;
    const G = GUNS[gun.k], tg = target(gun.k === 'pistol' ? 260 : 340);
    if (!tg) return;
    const sx = s.x + 12, sy = s.y + 12, dx = tg.x - sx, dy = tg.y - sy, len = Math.hypot(dx, dy) || 1;
    s.face = dx >= 0 ? 1 : -1; s.aimT = 10;
    const a = Math.atan2(dy, dx), n = G.pellets || 1;
    for (let i = 0; i < n; i++) {
      const aa = a + (n > 1 ? (i - (n - 1) / 2) * 0.2 : 0);
      const own = { mama: 'cookie', ninja: 'shuriken', iceman: 'icicle' }[heroId()];
      shots.push({ kind: gun.k === 'pistol' && own ? own : gun.k, dmg: G.dmg, x: sx + s.face * 14, y: sy, vx: Math.cos(aa) * G.speed, vy: Math.sin(aa) * G.speed, rot: 0, t: 0, hue: (frames * 40 + i * 90) % 360 });
    }
    shotCD = tg.boss && G.bossRate ? G.bossRate : G.rate;
    if (gun.k === 'bazooka') { beep(160, 60, 0.3, 'sawtooth', 0.06); s.vx -= s.face * 1.5; shake = Math.max(shake, 2); }
    else beep(gun.k === 'star' ? 1500 : 900, 500, 0.06, 'square', 0.025);
  }
  function explode(x, y) {
    for (let i = 0; i < 26; i++) particles.push({ x, y, vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 8, t: 26, life: 26, r: 3 + Math.random() * 4, c: ['#ffb02e', '#ff5a2e', '#fff3a0'][i % 3] });
    shake = Math.max(shake, 5); beep(120, 40, 0.35, 'sawtooth', 0.07);
    for (const e of enemies) if (!e.dead && Math.hypot(e.x + 9 - x, e.y + 12 - y) < 70) squash(e, true);
  }
  function hitBoss(d, x, y) {
    const b = boss; if (b.dead || b.st === 'intro') return;
    const dmg = d * (b.st === 'stunned' ? 2 : 1);
    b.hp -= dmg; b.flash = 6;
    popups.push({ text: '-' + (Math.round(dmg * 10) / 10), x: x - 8, y: y - 10, t: 35 });
    for (let i = 0; i < 5; i++) particles.push({ x, y, vx: (Math.random() - .5) * 5, vy: (Math.random() - .7) * 5, t: 20, c: BOSS[L.w].fur });
    beep(220, 120, 0.06, 'square', 0.03);
    if (!b.half && b.hp < b.max / 2 && b.hp > 0) { // half way: he drops a heart and gets angry
      b.half = true; items.push({ type: 'heart', mover: true, x: b.x + 24, y: b.y, w: 16, h: 16, vx: -1.5 * b.face, vy: -6 });
      popups.push({ text: '😡 The Monster King is ANGRY!', x: 0, y: 230, t: 100, big: true, screen: true });
    }
    if (b.hp <= 0) defeatBoss();
  }
  function defeatBoss() {
    const b = boss; b.dead = true; b.dt = 0; arena.done = true; arena.on = false;
    for (let r = 0; r < ROWS - 2; r++) { grid[r][arenaC] = '.'; grid[r][arenaC + arenaW - 1] = '.'; }
    foes = foes.filter(f => !f.wave);
    for (const e of enemies) if (!e.dead && e.x > arena.x0) squash(e, true);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    for (let i = 0; i < 10; i++) {
      const hue = (i * 36) % 360;
      items.push({ type: 'gift', x: cx, y: cy, w: 16, h: 16, hue, color: `hsl(${hue},80%,52%)`, pop: true, vy: -8 - Math.random() * 5, vx: (Math.random() - .5) * 8 });
      getGift(cx, cy, `hsl(${hue},90%,60%)`);
    }
    for (let i = 0; i < 80; i++) particles.push({ x: cx, y: cy, vx: (Math.random() - .5) * 12, vy: (Math.random() - .8) * 10, t: 70, life: 70, conf: true, c: `hsl(${(Math.random() * 360) | 0},90%,60%)` });
    explode(cx, cy); shake = 16; freeze = 10;
    score += 1500 + b.lvl * 250;
    popups.push({ text: '👑 MONSTER KING DEFEATED!', x: 0, y: 170, t: 150, big: true, screen: true });
    popups.push({ text: `+${1500 + b.lvl * 250}`, x: 0, y: 205, t: 120, screen: true });
    Music.stop(); Music.jingle('win');
    setTimeout(() => { if (phase === 'play' && levelIndex === b.lvl) Music.play(WORLDS[L.w].music); }, 1800);
  }
  function updateBoss(slowK) {
    const b = boss;
    if (b.inv > 0) b.inv--; if (b.flash > 0) b.flash--;
    b.sq += (1 - b.sq) * 0.15;
    b.rage = b.hp < b.max / 2;
    const sp = (b.rage ? 1.35 : 1) * slowK;
    // gravity, floor and walls
    b.vy = Math.min(b.vy + 0.6 * slowK, 14);
    const wasGround = b.ground;
    b.x += b.vx * sp; b.y += b.vy * slowK;
    const minX = arena.x0 + TS + 4, maxX = arena.x1 - TS - b.w - 4;
    let wall = false;
    if (b.x < minX) { b.x = minX; wall = true; } if (b.x > maxX) { b.x = maxX; wall = true; }
    b.ground = false;
    if (b.y + b.h >= FLOOR()) { b.y = FLOOR() - b.h; b.vy = 0; b.ground = true; }
    if (b.ground && !wasGround) { b.sq = 0.72; shake = Math.max(shake, 8); dust(b.x + b.w / 2, FLOOR(), 12); beep(80, 40, 0.3, 'sawtooth', 0.08);
      if (b.st === 'leap') { // shockwaves both ways
        foes.push({ wave: true, x: b.x - 6, y: FLOOR(), vx: -4.2, vy: 0, t: 0, r: 8 }, { wave: true, x: b.x + b.w + 6, y: FLOOR(), vx: 4.2, vy: 0, t: 0, r: 8 });
        b.st = 'recover'; b.t = 45;
      }
    }
    if (b.ground && Math.abs(b.vx) > 0.2) b.walk += Math.abs(b.vx) * 0.12 * sp;
    b.t -= sp;
    const toward = s.x + s.w / 2 < b.x + b.w / 2 ? -1 : 1;
    switch (b.st) {
      case 'intro': b.vx = 0; b.face = toward; if (b.t % 20 < 1) shake = Math.max(shake, 5); if (b.t <= 0) { b.st = 'walk'; b.t = 70; } break;
      case 'walk': b.face = toward; b.vx = b.face * 1.1; if (b.t <= 0) pickAttack(); break;
      case 'recover': b.vx = 0; if (b.t <= 0) { b.st = 'walk'; b.t = b.rage ? 40 : 70; } break;
      case 'leap': if (b.ground && b.vy === 0 && b.t < 50) { b.st = 'recover'; b.t = 30; } break;
      case 'throw':
        b.vx = 0; b.face = toward;
        if (b.t <= 0) {
          const dx = s.x - (b.x + b.w / 2);
          foes.push({ rock: true, x: b.x + b.w / 2 + b.face * 26, y: b.y + 10, vx: dx / 58 + (Math.random() - .5), vy: -7.5, r: 9 });
          beep(200, 90, 0.15, 'triangle', 0.05);
          b.shots--; b.t = b.rage ? 16 : 24; b.arm = 10;
          if (b.shots <= 0) { b.st = 'recover'; b.t = 40; }
        }
        break;
      case 'summon':
        b.vx = 0;
        if (b.t <= 0) {
          for (const x of [arena.x0 + 2 * TS, arena.x1 - 3 * TS]) enemies.push({ t: Math.random() < 0.5 ? 'runner' : 'elf', x, y: FLOOR() - 40, w: 18, h: 24, vx: x < b.x ? 1.4 : -1.4, vy: 0, cd: 120 });
          popups.push({ text: '📣 Elves, help me!', x: b.x, y: b.y - 20, t: 70 });
          b.st = 'recover'; b.t = 50;
        }
        break;
      case 'windup': b.vx = 0; b.face = toward; b.shakeX = (Math.random() - .5) * 4; if (b.t <= 0) { b.st = 'charge'; b.shakeX = 0; beep(150, 400, 0.4, 'sawtooth', 0.06); } break;
      case 'charge':
        b.vx = b.face * 6.5;
        if ((frames | 0) % 3 === 0) dust(b.x + b.w / 2 - b.face * 30, FLOOR(), 1);
        if (wall) { b.vx = 0; b.st = 'stunned'; b.t = 100; shake = 12; beep(70, 40, 0.5, 'square', 0.08); popups.push({ text: '💫 Dizzy! Hit him now!', x: 0, y: 230, t: 90, screen: true }); }
        break;
      case 'stunned': b.vx = 0; if (b.t <= 0) { b.st = 'walk'; b.t = 50; } break;
      case 'rain':
        b.vx = 0; b.face = toward;
        if (b.t <= 0) {
          const n = b.rage ? 9 : 6, look = BOSS[L.w].rain || 'ice';
          for (let k = 0; k < n; k++) {
            const x = arena.x0 + 2 * TS + Math.random() * (arena.x1 - arena.x0 - 4 * TS);
            foes.push({ drop: true, look, rock: true, x, y: FLOOR() - 330, vx: 0, vy: 0, r: 9, warn: 50 + k * 9 });
          }
          b.st = 'recover'; b.t = 70;
        }
        break;
      case 'breath':
        b.vx = 0; b.face = toward; b.breathing = 14;
        if (b.t <= 0) {
          foes.push({ shard: true, look: BOSS[L.w].breath || 'ice', x: b.x + b.w / 2 + b.face * 40, y: FLOOR() - 12, vx: b.face * 5.2, t: 0 });
          beep(500, 200, 0.15, 'sawtooth', 0.04);
          b.shots--; b.t = b.rage ? 26 : 34;
          if (b.shots <= 0) { b.st = 'recover'; b.t = 45; }
        }
        break;
    }
    // Santa touches the Monster King: stomp his head, or get hurt
    if (!b.dead && overlap(s, { x: b.x + 6, y: b.y + 6, w: b.w - 12, h: b.h - 6 })) {
      if (s.vy > 0 && s.y + s.h - b.y < 30 && b.inv <= 0) {
        b.inv = 30; hitBoss(4, s.x + 12, b.y); b.sq = 0.8;
        s.vy = -JUMP * 1.05; s.ground = false; s.sx = 0.7; s.sy = 1.3; freeze = 5; shake = Math.max(shake, 6);
        popups.push({ text: 'STOMP! 💥', x: b.x + 10, y: b.y - 16, t: 45 });
      } else if (invuln <= 0 && pw.shield <= 0) { hurt(toward > 0 ? -1 : 1); s.vx = -toward * 6; s.vy = -7; }
    }
  }
  function pickAttack() {
    const b = boss, opts = ['leap', 'throw', 'throw'];
    if (b.lvl >= 1) opts.push('summon');
    if (b.lvl >= 3) opts.push('windup', 'windup');
    if (b.rage) opts.push('leap');
    for (const x of BOSS[L.w].attacks || []) opts.push(x);
    const a = opts[Math.floor(Math.random() * opts.length)];
    b.st = a;
    if (a === 'leap') { b.vy = -14; b.ground = false; b.vx = Math.max(-5, Math.min(5, (s.x - b.x - b.w / 2 + 12) / 50)); b.t = 120; b.sq = 1.3; beep(120, 300, 0.25, 'triangle', 0.06); }
    else if (a === 'throw') { b.shots = b.rage ? 5 : 3; b.t = 20; }
    else if (a === 'summon') { b.t = 40; }
    else if (a === 'rain') { b.t = 45; shake = Math.max(shake, 6); popups.push({ text: '☄️ Look up! Watch the shadows!', x: 0, y: 230, t: 70, screen: true }); beep(110, 70, 0.5, 'sawtooth', 0.07); }
    else if (a === 'breath') { b.shots = b.rage ? 5 : 3; b.t = 40; popups.push({ text: '🔥 Jump over the breath!', x: 0, y: 230, t: 60, screen: true }); }
    else if (a === 'windup') { b.t = 50; popups.push({ text: '⚠️ He is going to charge!', x: 0, y: 230, t: 60, screen: true }); }
  }
  function updateMama() {
    const m = mama; m.t++;
    if (m.caged && arena.done) {
      m.caged = false; m.freed = 0;
      for (let i = 0; i < 30; i++) particles.push({ x: m.x, y: m.y - 30, vx: (Math.random() - .5) * 7, vy: (Math.random() - .9) * 6, t: 40, life: 40, c: i % 2 ? '#cfefff' : '#fff' });
      beep(1200, 2400, 0.4, 'triangle', 0.06);
    }
    if (!m.caged) {
      m.freed++;
      const tx = s.x - 34 * s.face, dx = tx - m.x;
      if (Math.abs(dx) > 6) { m.x += Math.sign(dx) * Math.min(3.6, Math.abs(dx) * 0.08); m.face = Math.sign(dx); m.walking = true; } else m.walking = false;
      if (m.freed % 24 === 0) particles.push({ x: m.x + (Math.random() - .5) * 20, y: m.y - 50, vx: 0, vy: -0.6, t: 50, life: 50, heart: true, c: '#ff6b9a' });
    }
  }

  // ---------- boss / Mama / gun art
  function drawBoss() {
    const b = boss, C = BOSS[L.w], cx = b.x + b.w / 2 + (b.shakeX || 0), fy = b.y + b.h;
    // shadow on the floor
    const h = Math.min(1, (FLOOR() - fy) / 220), sg = ctx.createRadialGradient(cx, FLOOR(), 2, cx, FLOOR(), 46);
    sg.addColorStop(0, `rgba(0,0,0,${0.4 * (1 - h)})`); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(cx, FLOOR(), 46 * (1 - h * 0.5), 9, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(cx, fy);
    if (b.dead) { ctx.globalAlpha = Math.max(0, 1 - b.dt / 60); ctx.translate(0, -b.dt * 1.5); ctx.rotate(b.dt * 0.08); }
    ctx.scale(2 - b.sq, b.sq);
    ctx.scale(b.face, 1);
    const fl = b.flash > 0, step = Math.sin(b.walk) * 6, t = frames;
    // royal cape behind
    ctx.fillStyle = shade(-10, -40, 40, lighten(C.cape), darken(C.cape));
    ctx.beginPath(); ctx.moveTo(-18, -66); ctx.quadraticCurveTo(-52 - Math.abs(b.vx) * 3, -30 + Math.sin(t * 0.2) * 4, -40, 0); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill();
    if (C.wings) { // big frosty dragon wings
      const fl = Math.sin(t * 0.16) * 0.35;
      for (const k of [0, 1]) {
        ctx.save(); ctx.translate(-8 + k * 10, -62); ctx.rotate(-0.5 + fl - k * 0.25);
        ctx.fillStyle = k ? darken(C.dark) : shade(-30, -10, 40, lighten(C.fur), C.dark);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -44); ctx.lineTo(-62, -34); ctx.lineTo(-48, -14); ctx.lineTo(-64, -6); ctx.lineTo(-44, 6); ctx.lineTo(-54, 18); ctx.lineTo(-6, 14); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = C.dark; ctx.beginPath(); ctx.moveTo(-26, -14); ctx.quadraticCurveTo(-60, -4 + Math.sin(t * 0.1) * 6, -70, -26); ctx.lineTo(-62, -10); ctx.quadraticCurveTo(-48, 2, -24, -2); ctx.fill(); // tail
    }
    // feet
    ctx.fillStyle = shade(0, -4, 14, C.dark, darken(C.dark));
    ctx.beginPath(); ctx.ellipse(-14 + step, -6, 13, 8, 0, 0, 7); ctx.ellipse(16 - step, -6, 13, 8, 0, 0, 7); ctx.fill();
    // furry body
    ctx.fillStyle = fl ? '#fff' : shade(0, -40, 40, lighten(C.fur), C.dark);
    ctx.beginPath(); ctx.ellipse(0, -40, 34, 36, 0, 0, 7); ctx.fill();
    ctx.fillStyle = fl ? '#fff' : C.fur;
    for (let i = 0; i < 9; i++) { const a = Math.PI * 0.15 + i * Math.PI * 0.09; ctx.beginPath(); ctx.arc(Math.cos(a) * 32, -40 + Math.sin(a) * 34, 6, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(8, -30, 18, 20, 0, 0, 7); ctx.fill(); // belly
    if (C.icing) { // white icing zigzags and gumdrop buttons
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const yy of [-66, -16]) { ctx.beginPath(); for (let i = 0; i <= 10; i++) ctx.lineTo(-24 + i * 5, yy + (i % 2 ? 4 : -2)); ctx.stroke(); }
      ['#ff5a8a', '#7dff9e', '#7ab8ff'].forEach((c, i) => { ctx.fillStyle = shade(10, -40 + i * 11, 5, '#fff', c); ctx.beginPath(); ctx.arc(10, -42 + i * 11, 4.5, 0, 7); ctx.fill(); });
    }
    // arms (one raised when throwing)
    const throwing = b.st === 'throw' && (b.arm = (b.arm || 0) - 1) > 0;
    limb(-20, -50, -30, -22 + step * 0.5, 13, fl ? '#fff' : C.dark);
    limb(22, -50, throwing ? 30 : 34, throwing ? -86 : -22 - step * 0.5, 13, fl ? '#fff' : C.dark);
    if (b.st === 'throw' && !throwing) { ctx.fillStyle = shade(36, -22, 10, '#ffffff', '#8fb3d9'); ctx.beginPath(); ctx.arc(36, -20, 9, 0, 7); ctx.fill(); }
    // horns
    ctx.fillStyle = shade(0, -80, 14, '#ffffff', C.horn);
    ctx.beginPath(); ctx.moveTo(-20, -66); ctx.quadraticCurveTo(-34, -88, -22, -98); ctx.quadraticCurveTo(-24, -82, -10, -70); ctx.fill();
    ctx.beginPath(); ctx.moveTo(22, -66); ctx.quadraticCurveTo(36, -88, 24, -98); ctx.quadraticCurveTo(26, -82, 12, -70); ctx.fill();
    // face: angry eyes, big mouth with teeth
    const angry = b.rage || b.st === 'windup' || b.st === 'charge';
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(2, -56, 7, 8, 0, 0, 7); ctx.ellipse(20, -56, 7, 8, 0, 0, 7); ctx.fill();
    if (b.st === 'stunned') {
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2; for (const ex of [2, 20]) { ctx.beginPath(); ctx.arc(ex, -56, 4, t * 0.3, t * 0.3 + 5); ctx.stroke(); }
    } else {
      ctx.fillStyle = angry ? '#e0283c' : '#2a2a3a'; ctx.beginPath(); ctx.arc(5, -55, 3.6, 0, 7); ctx.arc(23, -55, 3.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(6, -56.5, 1.2, 0, 7); ctx.arc(24, -56.5, 1.2, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = darken(C.dark); ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -68); ctx.lineTo(8, -63); ctx.moveTo(28, -68); ctx.lineTo(15, -63); ctx.stroke();
    const open = b.st === 'intro' || b.st === 'windup' || throwing ? 9 : 5;
    ctx.fillStyle = '#4a0e1a'; ctx.beginPath(); ctx.ellipse(12, -38, 15, open, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(1 + i * 7, -38 - open + 1); ctx.lineTo(4.5 + i * 7, -38 - open + 6); ctx.lineTo(8 + i * 7, -38 - open + 1); ctx.fill(); }
    // golden crown with gems
    ctx.save(); ctx.translate(4, -78); ctx.rotate(b.st === 'stunned' ? Math.sin(t * 0.2) * 0.3 : -0.08);
    ctx.fillStyle = shade(0, -8, 16, '#fff1a8', '#c99400');
    ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-15, -14); ctx.lineTo(-8, -6); ctx.lineTo(0, -18); ctx.lineTo(8, -6); ctx.lineTo(15, -14); ctx.lineTo(15, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e0283c'; ctx.beginPath(); ctx.arc(0, -5, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#3e8ee0'; ctx.beginPath(); ctx.arc(-9, -4, 2, 0, 7); ctx.arc(9, -4, 2, 0, 7); ctx.fill();
    ctx.restore();
    if (b.st === 'breath' && !b.dead) { // breath cloud from the mouth
      const fire = C.breath === 'fire', k = Math.abs(Math.sin(t * 0.4));
      ctx.fillStyle = fire ? `rgba(255,${150 + k * 80 | 0},40,.55)` : `rgba(200,240,255,${0.45 + k * 0.3})`;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(30 + i * 9, -38 + i * 6, 6 + i * 2 + k * 2, 0, 7); ctx.fill(); }
    }
    if (b.st === 'stunned') { ctx.font = '14px serif'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const a = t * 0.12 + i * 2.1; ctx.fillText('⭐', 10 + Math.cos(a) * 26, -100 + Math.sin(a) * 7); } }
    if (b.rage && !b.dead && t % 20 < 10) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(-24, -86 - (t % 20), 5, 0, 7); ctx.arc(30, -86 - (t % 20), 5, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function bubble(x, y, text) {
    ctx.font = 'bold 12px ' + FONT; ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + 16;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; roundRect(x - w / 2 + 2, y - 22 + 3, w, 22, 9); ctx.fill();
    ctx.fillStyle = '#fff'; roundRect(x - w / 2, y - 22, w, 22, 9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 6, y - 1); ctx.lineTo(x, y + 7); ctx.lineTo(x + 6, y - 1); ctx.fill();
    ctx.fillStyle = '#c1121f'; ctx.fillText(text, x, y - 7);
  }
  function drawMama() {
    const m = mama, x = m.x, fy = m.y, t = frames;
    const sg = ctx.createRadialGradient(x, fy, 1, x, fy, 18); sg.addColorStop(0, 'rgba(0,0,0,.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(x, fy, 18, 4, 0, 0, 7); ctx.fill();
    const hop = m.caged ? Math.abs(Math.sin(t * 0.12)) * 3 : m.walking ? Math.abs(Math.sin(t * 0.3)) * 2 : 0;
    ctx.save(); ctx.translate(x, fy - hop); ctx.scale(m.face || -1, 1);
    Heroes.draw(captive().id, { t, run: t * 0.3, moving: !!m.walking, waving: m.caged });
    ctx.restore();
    if (m.caged) { // ice cage
      ctx.fillStyle = 'rgba(180,230,255,.25)'; roundRect(x - 22, fy - 66, 44, 66, 6); ctx.fill();
      for (let i = 0; i < 6; i++) { const bx = x - 20 + i * 8; const g = ctx.createLinearGradient(bx, 0, bx + 4, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#6fb7e0'); ctx.fillStyle = g; ctx.fillRect(bx, fy - 64, 4, 64); }
      ctx.fillStyle = shade(x, fy - 66, 26, '#e8f6ff', '#6fa0c8'); roundRect(x - 25, fy - 70, 50, 8, 4); ctx.fill(); roundRect(x - 25, fy - 6, 50, 6, 3); ctx.fill();
      ctx.font = '14px serif'; ctx.textAlign = 'center'; ctx.fillText('🔒', x, fy - 26);
      const lines = arena.on ? (boss.st === 'windup' ? ['Watch out! He\'s charging!'] : boss.st === 'leap' ? ['Jump over the shockwave!'] : [`Help me, ${Heroes.get(heroId()).name}! 💕`, 'You can do it! 💪', 'Jump on his head!', 'Grab the crates! 📦'])
        : ['Over here! 💕'];
      if (t % 200 < 130) bubble(x, fy - 76, lines[Math.floor(t / 200) % lines.length]);
    } else if (m.freed < 160) bubble(x, fy - 60, m.freed < 80 ? 'My hero! 💕' : "Let's go home!");
  }
  function drawCrate(it) {
    const x = it.x + 12, y = it.y + 10 + (it.chute ? 0 : Math.sin(frames * 0.08 + it.x) * 2);
    if (it.chute) {
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 18, y - 30); ctx.lineTo(x - 8, y - 8); ctx.moveTo(x + 18, y - 30); ctx.lineTo(x + 8, y - 8); ctx.stroke();
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#2fb36b'; ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.arc(x, y - 30, 20, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4); ctx.closePath(); ctx.fill(); }
    }
    const isHeart = it.k === 'heart', G = GUNS[it.k] || { icon: '❤️', color: '#ff5a6e' };
    ctx.save(); ctx.translate(x, y);
    ctx.shadowColor = G.color; ctx.shadowBlur = 14 + Math.sin(frames * 0.12) * 6;
    ctx.fillStyle = shade(0, 0, 14, '#c98a4a', '#6a3d14'); roundRect(-12, -10, 24, 20, 3); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#e0a868'; ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-8, -13); ctx.lineTo(16, -13); ctx.lineTo(12, -10); ctx.fill();
    ctx.fillStyle = '#5a3410'; ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(16, -13); ctx.lineTo(16, 7); ctx.lineTo(12, 10); ctx.fill();
    ctx.strokeStyle = '#5a3410'; ctx.lineWidth = 2; ctx.strokeRect(-12, -10, 24, 20);
    ctx.font = '14px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(isHeart ? '❤️' : G.icon, 0, 1); ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }
  function drawFoe(f) {
    if (f.wave) {
      ctx.fillStyle = 'rgba(207,239,255,.9)';
      for (let i = 0; i < 3; i++) { const h = 16 - i * 4; ctx.beginPath(); ctx.moveTo(f.x - 8 - i * 6 * Math.sign(f.vx), f.y); ctx.lineTo(f.x - 4 - i * 6 * Math.sign(f.vx), f.y - h); ctx.lineTo(f.x - i * 6 * Math.sign(f.vx), f.y); ctx.fill(); }
      return;
    }
    if (f.roll) {
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(f.x, f.y + f.r, f.r, 3.5, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.spin);
      const cookie = L.w === 3;
      ctx.fillStyle = shade(0, 0, f.r, cookie ? '#f0b070' : '#ffffff', cookie ? '#9a5a24' : '#9fbfe0'); ctx.beginPath(); ctx.arc(0, 0, f.r, 0, 7); ctx.fill();
      ctx.fillStyle = cookie ? '#4a2a10' : 'rgba(120,160,200,.5)';
      for (let i = 0; i < 4; i++) { const a = i * 1.7; ctx.beginPath(); ctx.arc(Math.cos(a) * f.r * 0.5, Math.sin(a) * f.r * 0.5, cookie ? 2.4 : 1.8, 0, 7); ctx.fill(); }
      ctx.restore(); return;
    }
    if (f.shard) {
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(Math.sign(f.vx), 1);
      const fire = f.look === 'fire', g = ctx.createLinearGradient(-14, 0, 8, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, fire ? '#ffb02e' : '#bfe8ff');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-16, -5); ctx.lineTo(9, 0); ctx.lineTo(-16, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = fire ? '#fff3a0' : '#fff'; ctx.beginPath(); ctx.arc(4, 0, 3, 0, 7); ctx.fill();
      ctx.restore(); return;
    }
    if (f.drop && f.warn > 0) { // warning shadow on the floor
      const k = Math.max(0, Math.min(1, 1 - f.warn / 60)); ctx.fillStyle = `rgba(200,30,40,${0.2 + 0.3 * Math.abs(Math.sin(frames * 0.3))})`;
      ctx.beginPath(); ctx.ellipse(f.x, FLOOR(), 8 + k * 10, 4, 0, 0, 7); ctx.fill(); return;
    }
    if (f.drop && f.look === 'gum') { ctx.fillStyle = shade(f.x, f.y, 10, '#ffffff', ['#ff5a8a', '#7dff9e', '#7ab8ff', '#ffe27a'][Math.floor(f.x) % 4]); ctx.beginPath(); ctx.arc(f.x, f.y + 2, 9, Math.PI, 0); ctx.lineTo(f.x + 9, f.y + 8); ctx.lineTo(f.x - 9, f.y + 8); ctx.fill(); return; }
    if (f.drop) { const g = ctx.createLinearGradient(f.x - 6, 0, f.x + 6, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#7fbfe8'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(f.x - 7, f.y - 12); ctx.lineTo(f.x + 7, f.y - 12); ctx.lineTo(f.x, f.y + 12); ctx.fill(); return; }
    if (f.rock) { ctx.fillStyle = shade(f.x, f.y, 10, '#ffffff', '#7fa6cf'); ctx.beginPath(); ctx.arc(f.x, f.y, 9, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(80,130,180,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(f.x - 4, f.y - 3); ctx.lineTo(f.x + 1, f.y + 1); ctx.lineTo(f.x + 5, f.y - 2); ctx.stroke(); return; }
    ctx.fillStyle = shade(f.x, f.y, f.r, '#ffffff', '#b8cfe6'); ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
  }
  function drawShot(c) {
    if (!c.kind) return drawCane(c.x, c.y, c.rot, 1.2);
    if (c.kind === 'cookie') { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.t * 0.3); ctx.fillStyle = shade(0, 0, 6, '#d98c4a', '#8a4a1a'); ctx.beginPath(); ctx.arc(0, -3, 2.6, 0, 7); ctx.fill(); ctx.fillRect(-2.5, -1, 5, 5); ctx.fillRect(-5, 0, 10, 2); ctx.fillStyle = '#fff'; ctx.fillRect(-1, 1, 2, 1); ctx.restore(); return; }
    if (c.kind === 'shuriken') { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.t * 0.6); ctx.fillStyle = '#c8cdd8'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 1.8 : 6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(0, 0, 1.2, 0, 7); ctx.fill(); ctx.restore(); return; }
    if (c.kind === 'icicle') { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(c.vy, c.vx)); const g = ctx.createLinearGradient(-8, 0, 7, 0); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, '#bfe8ff'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(7, 0); ctx.lineTo(-8, 3); ctx.closePath(); ctx.fill(); ctx.restore(); return; }
    if (c.kind === 'pistol') { ctx.fillStyle = shade(c.x, c.y, 5, '#ffffff', '#9fc6e0'); ctx.beginPath(); ctx.arc(c.x, c.y, 4.5, 0, 7); ctx.fill(); }
    else if (c.kind === 'shotgun') { ctx.fillStyle = `hsl(${c.hue},90%,62%)`; ctx.beginPath(); ctx.arc(c.x, c.y, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c.x - 1, c.y - 1, 1.3, 0, 7); ctx.fill(); }
    else if (c.kind === 'star') { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.t * 0.4); ctx.fillStyle = '#ffe27a'; ctx.shadowColor = '#ffe27a'; ctx.shadowBlur = 8; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 2.5 : 6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore(); }
    else if (c.kind === 'bazooka') { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(c.vy, c.vx)); ctx.fillStyle = '#e0483e'; ctx.fillRect(-7, -5, 12, 10); ctx.fillStyle = '#ffd35c'; ctx.fillRect(-2, -5, 3, 10); ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(-14 - Math.random() * 6, 0); ctx.lineTo(-7, 4); ctx.fill(); ctx.restore(); }
  }
  function drawGunInHand(hx, hy) {
    if (pw.cane > 0 || !gun) return;
    const G = GUNS[gun.k];
    ctx.save(); ctx.translate(hx, hy - 1);
    const len = gun.k === 'bazooka' ? 22 : gun.k === 'shotgun' ? 18 : 13;
    ctx.fillStyle = '#2b2f3a'; roundRect(-2, -3, len, 6, 2); ctx.fill();
    ctx.fillStyle = G.color; ctx.fillRect(len - 5, -3, 4, 6);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(0, -3, len - 4, 1.5);
    ctx.fillStyle = '#2b2f3a'; ctx.fillRect(1, 2, 4, 5);
    if (s.aimT > 7) { ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(len + 2, 0, 3 + Math.random() * 2, 0, 7); ctx.fill(); }
    ctx.restore();
  }


  // Santa's Castle: candy-striped towers, glowing windows, twinkling lights, smoking chimney
  function drawCastle(it) {
    const cx = it.x + it.w / 2, base = it.y + it.h, t = frames;
    const stone = (x, y, w, h, light, dark) => { const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, light); g.addColorStop(1, dark); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); };
    const sg = ctx.createRadialGradient(cx, base, 10, cx, base, 150); sg.addColorStop(0, 'rgba(0,0,0,.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(cx + 10, base, 150, 14, 0, 0, 7); ctx.fill();
    // chimney with smoke on the keep
    stone(cx + 22, base - 196, 22, 40, '#c9583f', '#7d2f20');
    ctx.fillStyle = '#fff'; roundRect(cx + 19, base - 200, 28, 8, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 4; i++) { const k = (t * 0.6 + i * 25) % 100; ctx.beginPath(); ctx.arc(cx + 33 + Math.sin(k * 0.08) * 8, base - 206 - k * 0.9, 5 + k * 0.1, 0, 7); ctx.fill(); }
    // keep
    stone(cx - 70, base - 160, 140, 160, '#fbf6ef', '#cdbfae');
    ctx.strokeStyle = 'rgba(120,100,80,.18)'; ctx.lineWidth = 1;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 7; c++) ctx.strokeRect(cx - 70 + c * 20 + (r % 2) * 10, base - 160 + r * 16, 20, 16);
    for (let i = 0; i < 7; i++) stone(cx - 70 + i * 21, base - 174, 14, 16, '#fbf6ef', '#cdbfae'); // battlements
    // towers with candy-cane stripes and cone roofs
    for (const side of [-1, 1]) {
      const tx = cx + side * 86 - 22, top = base - 210;
      stone(tx, top, 44, 210, '#ffffff', '#c9c0b4');
      ctx.save(); ctx.beginPath(); ctx.rect(tx, top, 44, 210); ctx.clip();
      ctx.fillStyle = 'rgba(224,40,60,.85)';
      for (let k = -2; k < 10; k++) { ctx.beginPath(); ctx.moveTo(tx, top + k * 30); ctx.lineTo(tx + 44, top + k * 30 - 18); ctx.lineTo(tx + 44, top + k * 30 - 6); ctx.lineTo(tx, top + k * 30 + 12); ctx.fill(); }
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(tx + 30, top, 14, 210);
      ctx.restore();
      const rg = ctx.createLinearGradient(tx - 6, 0, tx + 50, 0); rg.addColorStop(0, '#ff6b7a'); rg.addColorStop(1, '#8a0a14');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(tx - 8, top); ctx.lineTo(tx + 22, top - 56); ctx.lineTo(tx + 52, top); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; roundRect(tx - 9, top - 4, 62, 8, 4); ctx.fill();
      // waving golden flag
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx + 22, top - 56); ctx.lineTo(tx + 22, top - 82); ctx.stroke();
      ctx.fillStyle = '#ffd35c'; ctx.beginPath(); ctx.moveTo(tx + 22, top - 82);
      for (let k = 0; k <= 6; k++) ctx.lineTo(tx + 22 + k * 3.5, top - 82 + Math.sin(t * 0.15 + k * 0.7 + side) * 2 + (k === 6 ? 6 : 0));
      ctx.lineTo(tx + 22, top - 70); ctx.fill();
      // round glowing window
      const wl = 0.75 + Math.sin(t * 0.07 + side) * 0.25;
      ctx.fillStyle = `rgba(255,210,90,${wl})`; ctx.shadowColor = '#ffd35c'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(tx + 22, top + 50, 8, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#7d2f20'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(tx + 14, top + 50); ctx.lineTo(tx + 30, top + 50); ctx.moveTo(tx + 22, top + 42); ctx.lineTo(tx + 22, top + 58); ctx.stroke();
    }
    // keep windows
    for (const wx of [cx - 46, cx + 30]) {
      ctx.fillStyle = `rgba(255,210,90,${0.8 + Math.sin(t * 0.05 + wx) * 0.2})`; ctx.shadowColor = '#ffd35c'; ctx.shadowBlur = 12;
      roundRect(wx, base - 128, 16, 24, 8); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#7d2f20'; ctx.lineWidth = 2; ctx.stroke();
    }
    // big arched door with wreath
    const dx = it.x - 2, dw = it.w + 4;
    ctx.fillStyle = '#5a3418'; ctx.beginPath(); ctx.moveTo(dx - 4, base); ctx.lineTo(dx - 4, base - 66); ctx.arc(dx + dw / 2, base - 66, dw / 2 + 4, Math.PI, 0); ctx.lineTo(dx + dw + 4, base); ctx.fill();
    const dg = ctx.createLinearGradient(dx, 0, dx + dw, 0); dg.addColorStop(0, '#b0702e'); dg.addColorStop(1, '#6a3a14');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.moveTo(dx, base); ctx.lineTo(dx, base - 66); ctx.arc(dx + dw / 2, base - 66, dw / 2, Math.PI, 0); ctx.lineTo(dx + dw, base); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.5; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(dx + k * dw / 4, base); ctx.lineTo(dx + k * dw / 4, base - 80); ctx.stroke(); }
    ctx.fillStyle = '#ffd35c'; ctx.beginPath(); ctx.arc(dx + dw * 0.7, base - 40, 3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#1f9a4a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, base - 96, 11, 0, 7); ctx.stroke();
    ctx.fillStyle = '#e0283c'; ctx.beginPath(); ctx.moveTo(cx, base - 86); ctx.lineTo(cx - 7, base - 80); ctx.lineTo(cx - 6, base - 90); ctx.moveTo(cx, base - 86); ctx.lineTo(cx + 7, base - 80); ctx.lineTo(cx + 6, base - 90); ctx.fill();
    // twinkling lights along the battlements
    for (let i = 0; i < 14; i++) {
      const lx = cx - 68 + i * 10.5, ly = base - 158 + Math.sin(i * 0.9) * 3, on = (Math.floor(t / 12) + i) % 3;
      ctx.fillStyle = ['#ff5a6e', '#7dff9e', '#ffe27a'][on]; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(lx, ly, 2.4, 0, 7); ctx.fill();
    }
    ctx.shadowBlur = 0;
    // sign
    ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center';
    const sw2 = 104; ctx.fillStyle = 'rgba(0,0,0,.25)'; roundRect(cx - sw2 / 2 + 2, base - 154, sw2, 20, 8); ctx.fill();
    ctx.fillStyle = '#e0283c'; roundRect(cx - sw2 / 2, base - 157, sw2, 20, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText("Santa's Castle", cx, base - 143);
    if (!arena.done) { ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 12px ' + FONT; ctx.fillText('🏠 HOME', cx, it.y - 140 + Math.sin(t * 0.1) * 3); }
  }
  // ---------- art: same cast as Santa's Mafia (mafia Santa, coloured elves, glowing gifts, star piñatas)
  const ELF_LOOK = {
    elf:     { suit: '#2a9d8f', hat: '#1b4332' },
    flyer:   { suit: '#9b5de5', hat: '#f15bb5' },
    spiky:   { suit: '#4a4e5c', hat: '#9aa0ad' },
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
    if (phase === 'win') ctx.globalAlpha = Math.max(0, 1 - phaseT / 50);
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
    if (s.flip > 0) ctx.rotate(-s.flip * Math.PI * 2 / 24), s.flip--; // ninja double-jump flip
    if (heroId() === 'penguin' && s.ground && Math.abs(s.vx) > 4.6 && !ride) { ctx.translate(0, -8); ctx.rotate(1.35 * s.face); ctx.translate(0, 8); } // belly slide
    ctx.scale(ride ? 1 : s.face, 1);
    if (s.aimT > 0) s.aimT--;
    Heroes.draw(heroId(), { t, float: s.float, run: s.run, moving: s.ground && Math.abs(s.vx) > 0.5 && !ride, air, vy: s.vy, vx: s.vx, ride: !!ride, aim: s.aimT > 0,
      item: (hx, hy) => { if (pw.cane > 0) drawCane(hx + 2, hy - 4, 0.3, 0.8); else drawGunInHand(hx, hy); } });
    ctx.restore();
  }
  function drawElfArt(e, noShadow) {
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
    if (!e.dead && !noShadow) { const sg = ctx.createRadialGradient(0, 0, 1, 0, 0, 12); sg.addColorStop(0, 'rgba(0,0,0,.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(0, 0, 12, 3.5, 0, 0, 7); ctx.fill(); }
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
    for (const ex of [2.2, 6.4]) { // big cartoon eyes with a cheeky glint
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, -22, 2.1, 2.6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#1b1530'; ctx.beginPath(); ctx.arc(ex + 0.6, -21.6, 1.35, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 1.1, -22.4, 0.5, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#2a1e2e'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(3.4, -24.8); ctx.moveTo(8.6, -26); ctx.lineTo(5.2, -24.8); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,130,.45)'; ctx.beginPath(); ctx.arc(-1.5, -19, 1.6, 0, 7); ctx.fill();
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
    ctx.save(); ctx.translate(x, y); ctx.rotate(it.pop ? it.spin || 0 : Math.sin(frames * 0.05 + it.x) * 0.1);
    // soft coloured glow
    const gl = ctx.createRadialGradient(0, 1, 2, 0, 1, 16); gl.addColorStop(0, `hsla(${hue},95%,65%,.45)`); gl.addColorStop(1, `hsla(${hue},95%,65%,0)`);
    ctx.fillStyle = gl; ctx.fillRect(-16, -15, 32, 32);
    // box with lid, lit from the top-left
    const bg = ctx.createLinearGradient(-8, -4, 8, 9); bg.addColorStop(0, `hsl(${hue},90%,66%)`); bg.addColorStop(1, `hsl(${hue},80%,40%)`);
    ctx.fillStyle = bg; roundRect(-7.5, -3, 15, 11.5, 2.5); ctx.fill();
    const lg = ctx.createLinearGradient(0, -7, 0, -1); lg.addColorStop(0, `hsl(${hue},95%,74%)`); lg.addColorStop(1, `hsl(${hue},85%,52%)`);
    ctx.fillStyle = lg; roundRect(-9, -7, 18, 5, 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-7.5, -2, 15, 1.5);
    // satin ribbon
    const rg = ctx.createLinearGradient(-2, 0, 2, 0); rg.addColorStop(0, '#fff4d6'); rg.addColorStop(0.5, '#ffffff'); rg.addColorStop(1, '#f0d9a8');
    ctx.fillStyle = rg; ctx.fillRect(-1.6, -7, 3.2, 15.5); ctx.fillRect(-7.5, 1.5, 15, 2.6);
    // bow: two loops and a knot
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.bezierCurveTo(-7, -14, -9, -6, 0, -7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.bezierCurveTo(7, -14, 9, -6, 0, -7); ctx.fill();
    ctx.fillStyle = `hsl(${hue},70%,85%)`; ctx.beginPath(); ctx.arc(0, -7.2, 1.8, 0, 7); ctx.fill();
    // glossy shine sweep
    ctx.save(); roundRect(-7.5, -3, 15, 11.5, 2.5); ctx.clip();
    const sx = ((frames * 0.6 + it.x) % 60) - 20; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(sx, -3); ctx.lineTo(sx + 4, -3); ctx.lineTo(sx - 4, 9); ctx.lineTo(sx - 8, 9); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; roundRect(-6.5, -6.2, 5, 1.6, 0.8); ctx.fill();
    if ((frames + it.x) % 90 < 12) { const k = ((frames + it.x) % 90) / 12; ctx.fillStyle = `rgba(255,255,255,${1 - k})`; sparkle(9, -9, 3 + k * 2); }
    ctx.restore();
  }
  function sparkle(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); }
  // power-ups: glass orbs with a glowing rim and the icon inside
  function drawPowerArt(it) {
    const x = it.x + 8, y = it.y + 8 + Math.sin(frames * 0.07 + it.x) * 3;
    ctx.save(); ctx.translate(x, y);
    if (it.type === 'cane') {
      ctx.shadowColor = '#ff8aa0'; ctx.shadowBlur = 16; drawCane(0, 2, Math.sin(frames * 0.05) * 0.2, 1.3); ctx.shadowBlur = 0;
    } else if (it.type === 'heart') {
      const k = 1 + Math.sin(frames * 0.15) * 0.1; ctx.scale(k, k);
      const gl = ctx.createRadialGradient(0, 0, 2, 0, 0, 18); gl.addColorStop(0, 'rgba(255,90,110,.5)'); gl.addColorStop(1, 'rgba(255,90,110,0)');
      ctx.fillStyle = gl; ctx.fillRect(-18, -18, 36, 36);
      heartIcon(0, 1, 9, true);
    } else {
      const P = POWER_INFO[it.type], pulse = Math.sin(frames * 0.1);
      const gl = ctx.createRadialGradient(0, 0, 6, 0, 0, 22 + pulse * 3); gl.addColorStop(0, P.color + '88'); gl.addColorStop(1, P.color + '00');
      ctx.fillStyle = gl; ctx.fillRect(-26, -26, 52, 52);
      const og = ctx.createRadialGradient(-4, -5, 1, 0, 0, 14); og.addColorStop(0, 'rgba(255,255,255,.95)'); og.addColorStop(0.35, P.color + 'cc'); og.addColorStop(1, P.color + '55');
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 13, frames * 0.06, frames * 0.06 + 2); ctx.stroke();
      ctx.font = '14px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(P.icon, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-4, -7, 4, 2, -0.5, 0, 7); ctx.fill();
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
  function drawPendulum(p) {
    // hook, chain and a spiky Christmas ornament
    ctx.fillStyle = shade(p.ax, p.ay - 6, 10, '#e8ecf4', '#6a7284'); roundRect(p.ax - 10, p.ay - 10, 20, 10, 4); ctx.fill();
    ctx.strokeStyle = '#c9a26a'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(p.ax, p.ay); ctx.lineTo(p.bx, p.by); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.translate(p.bx, p.by); ctx.rotate(-p.a);
    const col = ['#e0283c', '#ff5a8a', '#7ab8ff', '#d98c2a', '#9b5de5'][L.w];
    ctx.fillStyle = '#c9d0dc';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.25) * 12, Math.sin(a - 0.25) * 12); ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.lineTo(Math.cos(a + 0.25) * 12, Math.sin(a + 0.25) * 12); ctx.fill(); }
    ctx.fillStyle = shade(0, 0, 14, lighten(col), darken(col)); ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(-5, -5, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-14, -2, 28, 4);
    ctx.fillStyle = '#ffd35c'; roundRect(-5, -19, 10, 6, 2); ctx.fill();
    ctx.restore();
    // shadow on the ground under the ornament
    const gy = (ROWS - 2) * TS, k = Math.max(0, 1 - (gy - p.by) / 160);
    ctx.fillStyle = `rgba(0,0,0,${0.25 * k})`; ctx.beginPath(); ctx.ellipse(p.bx, gy, 14, 3.5, 0, 0, 7); ctx.fill();
  }
  function drawGoldStar(it) {
    const cx = it.x + 12, cy = it.y + 12 + Math.sin(frames * 0.08 + it.x) * 3, old = SS.gstars(levelIndex) & (1 << (it.k || 0));
    ctx.save(); ctx.translate(cx, cy); ctx.scale(Math.cos(frames * 0.06), 1);
    const star = r => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); };
    if (old) { ctx.globalAlpha = 0.45; star(14); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = 'rgba(255,226,122,.25)'; ctx.fill(); }
    else {
      ctx.save(); ctx.scale(1 / Math.max(0.2, Math.abs(Math.cos(frames * 0.06))), 1); ctx.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) { const a = frames * 0.08 + i * 2.1; sparkle(Math.cos(a) * 22, Math.sin(a) * 12, 2.5 + Math.sin(frames * 0.2 + i)); }
      ctx.restore();
      ctx.shadowColor = '#ffd35c'; ctx.shadowBlur = 18; star(15); ctx.fillStyle = shade(0, 0, 15, '#fff8c8', '#e0a000'); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#a86a00'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#5a3a00'; ctx.fillRect(-4, -3, 2, 5); ctx.fillRect(2, -3, 2, 5);
    }
    ctx.restore();
  }
  function drawThing(it) {
    if (it.type === 'gstar') return drawGoldStar(it);
    if (it.type === 'check') {
      ctx.fillStyle = '#fff'; ctx.fillRect(it.x + 6, it.y + 10, 5, 56);
      ctx.fillStyle = '#e0283c'; for (let i = 0; i < 7; i++) ctx.fillRect(it.x + 6, it.y + 14 + i * 8, 5, 3);
      ctx.font = '22px ' + FONT; ctx.textAlign = 'center';
      ctx.globalAlpha = it.on ? 1 : 0.35; ctx.fillText('⭐', it.x + 8, it.y + 10); ctx.globalAlpha = 1;
    } else if (it.type === 'chimney') { drawCastle(it);
    } else if (it.type === 'gift') drawGiftArt(it); else if (it.type === 'gun') drawCrate(it); else drawPowerArt(it);
  }
  function drawEnemy(e) {
    if (!e.dead) { const cx = e.x + e.w / 2, fy = e.y + e.h, sg = ctx.createRadialGradient(cx, fy, 1, cx, fy, 12); sg.addColorStop(0, 'rgba(0,0,0,.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(cx, fy, 12, 3.5, 0, 0, 7); ctx.fill(); }
    if (e.dead) drawElfArt(e, true); else sticker(e.x - 24, e.y - 22, e.w + 48, e.h + 26, () => drawElfArt(e, true));
    if (e.dead) return;
    const cx = e.x + e.w / 2, top = e.y + e.h - 30;
    if (e.t === 'spiky') { // spiked helmet
      ctx.fillStyle = shade(cx, top, 9, '#e8ecf4', '#6a7284'); ctx.beginPath(); ctx.ellipse(cx, top + 2, 9, 5, 0, Math.PI, 0); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(cx - 9 + i * 5, top + 1); ctx.lineTo(cx - 6.5 + i * 5, top - 8); ctx.lineTo(cx - 4 + i * 5, top + 1); ctx.fill(); }
    } else if (e.t === 'flyer') { // candy-copter
      ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, top - 8); ctx.stroke();
      const sp = Math.cos(frames * 0.9) * 14;
      ctx.fillStyle = '#ff5a8a'; ctx.beginPath(); ctx.ellipse(cx, top - 9, Math.abs(sp) + 2, 2.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, top - 9, 2.5, 0, 7); ctx.fill();
    }
  }
  function drawHUD() {
    ctx.save(); ctx.translate(0, safeTop);
    const M = 12, pillH = 58, Wd = WORLDS[L.w];
    // left pill: level, score, time, turbo
    const lw = 206;
    glass(M, 10, lw, pillH, 18);
    ctx.textAlign = 'left';
    const tag = `${L.w + 1}-${levelIndex % 3 + 1}`;
    ctx.font = font(11, 800); const tw = ctx.measureText(tag).width + 14;
    ctx.fillStyle = Wd.sky[0]; roundRect(M + 12, 19, tw, 18, 9); ctx.fill();
    ctx.fillStyle = L.w === 2 || L.w === 4 ? '#fff' : '#14213d'; ctx.fillText(tag, M + 19, 32);
    ctx.font = font(14, 800); ctx.fillStyle = '#fff'; ctx.fillText(L.name, M + 20 + tw, 33);
    ctx.font = font(12, 600); ctx.fillStyle = '#c9d8ee'; ctx.fillText(`${score.toLocaleString()} pts`, M + 12, 54);
    ctx.textAlign = 'right'; ctx.fillText(`⏱ ${SS.fmtTime(elapsed)}`, M + lw - 12, 54);
    const ready = turbo >= TURBO_NEED, tf = turbo / TURBO_NEED;
    ctx.fillStyle = 'rgba(255,255,255,.12)'; roundRect(M + 12, 60, lw - 24, 4, 2); ctx.fill();
    ctx.fillStyle = ready ? (Math.floor(frames / 8) % 2 ? '#ffe27a' : '#ffb02e') : '#7ab8ff';
    roundRect(M + 12, 60, Math.max(4, (lw - 24) * tf), 4, 2); ctx.fill();
    // right pill: hearts, gifts, golden stars
    const rw = Math.max(150, MAX_HEARTS * 19 + 24), rx = W - M - rw;
    glass(rx, 10, rw, pillH, 18);
    for (let i = 0; i < MAX_HEARTS; i++) heartIcon(rx + 20 + i * 19, 28, 7.5, i < hearts);
    ctx.textAlign = 'left'; ctx.font = font(13, 800); ctx.fillStyle = '#fff'; ctx.fillText(`🎁 ${gifts}`, rx + 12, 54);
    ctx.textAlign = 'right'; ctx.font = font(14, 800);
    const gm = SS.gstars(levelIndex); let gs = ''; for (let k = 0; k < 3; k++) gs += gm & (1 << k) ? '★' : '☆';
    ctx.fillStyle = '#ffd35c'; ctx.fillText(gs, rx + rw - 12, 54);
    // boss bar
    let toastY = 82;
    if (arena.on && !boss.dead) {
      const bx = 24, bw = W - 48, byy = 78, f = Math.max(0, boss.hp / boss.max);
      glass(bx, byy, bw, 40, 16, { tint: 'rgba(200,20,40,.12)' });
      ctx.textAlign = 'center'; ctx.font = font(12, 800); ctx.fillStyle = '#ffe27a';
      ctx.fillText('👑 ' + BOSS[L.w].name + (boss.rage ? '  😡' : ''), W / 2, byy + 16);
      ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(bx + 14, byy + 24, bw - 28, 8, 4); ctx.fill();
      const hg = ctx.createLinearGradient(bx, 0, bx + bw, 0); hg.addColorStop(0, '#ff9a6a'); hg.addColorStop(1, '#e0283c');
      ctx.fillStyle = hg; roundRect(bx + 14, byy + 24, Math.max(8, (bw - 28) * f), 8, 4); ctx.fill();
      toastY = 128;
    }
    // stacked toasts: newest at the bottom, never on top of each other
    const toasts = popups.filter(q => q.screen).slice(-3);
    for (const q of toasts) {
      let size = q.big ? 19 : 13; ctx.font = font(size, q.big ? 800 : 700);
      while (ctx.measureText(q.text).width > W - 72 && size > 10) ctx.font = font(--size, q.big ? 800 : 700);
      const w = ctx.measureText(q.text).width + 32, h = q.big ? 36 : 28;
      const enter = Math.min(1, (q.age || 0) / 8), alpha = Math.min(1, q.t / 18) * enter;
      ctx.globalAlpha = alpha;
      const yy = toastY - (1 - enter) * 10;
      glass(W / 2 - w / 2, yy, w, h, h / 2, { tint: q.big ? 'rgba(255,190,60,.12)' : null, blur: 10 });
      ctx.textAlign = 'center'; ctx.fillStyle = q.big ? '#ffe27a' : '#fff'; ctx.fillText(q.text, W / 2, yy + h / 2 + size * 0.36);
      ctx.globalAlpha = 1; toastY += h + 8;
    }
    // bottom: gun + powers on the left, sleigh / rocket on the right
    const by = H - safeTop - safeBottom - 40, ch = 28;
    let px = M;
    const chip = (wid, draw) => { glass(px, by, wid, ch, 14, { blur: 8 }); draw(px); px += wid + 6; };
    { const G = GUNS[gun.k], wid = gun.k === 'pistol' ? 36 : 84;
      chip(wid, x => { ctx.textAlign = 'left'; ctx.font = font(15, 700); ctx.fillText(G.icon, x + 9, by + 19);
        if (gun.k !== 'pistol') { ctx.fillStyle = 'rgba(255,255,255,.18)'; roundRect(x + 32, by + 12, 42, 5, 2.5); ctx.fill(); ctx.fillStyle = G.color; roundRect(x + 32, by + 12, Math.max(3, 42 * gun.t / G.dur), 5, 2.5); ctx.fill(); } }); }
    for (const k of ['cane', 'shield', 'jump', 'magnet', 'slow']) {
      if (pw[k] <= 0) continue;
      const info = POWER_INFO[k];
      chip(78, x => { ctx.textAlign = 'left'; ctx.font = font(15, 700);
        if (k === 'cane') drawCane(x + 15, by + 14, 0, 0.9); else ctx.fillText(info.icon, x + 8, by + 20);
        ctx.fillStyle = 'rgba(255,255,255,.18)'; roundRect(x + 30, by + 12, 40, 5, 2.5); ctx.fill();
        ctx.fillStyle = info.color; roundRect(x + 30, by + 12, Math.max(3, 40 * pw[k] / info.dur), 5, 2.5); ctx.fill(); });
    }
    const rideChip = (kind, x) => {
      const cd = rideCD[kind], flying = ride && ride.kind === kind, w = 70;
      glass(x, by, w, ch, 14, { blur: 8, tint: !cd && !ride ? 'rgba(255,210,80,.14)' : null });
      ctx.textAlign = 'center'; ctx.font = font(12, 800); ctx.fillStyle = cd || (ride && !flying) ? '#9fb0c8' : '#ffe27a';
      ctx.fillText(`${kind === 'rocket' ? '🚀' : '🛷'} ${flying ? 'GO!' : cd ? Math.ceil(cd / 60) + 's' : '×' + (kind === 'rocket' ? 10 : 5)}`, x + w / 2, by + 19);
    };
    rideChip('rocket', W - M - 70); rideChip('sleigh', W - M - 146);
    if (tapStreak >= 2 && performance.now() - lastTapAt < STREAK_GAP) {
      ctx.font = font(16, 800); const t2 = `${tapStreak} ${tapStreak >= 5 ? '🛷' : ''} … 10 = 🚀`, w = ctx.measureText(t2).width + 28;
      glass(W / 2 - w / 2, by - 42, w, 32, 16); ctx.textAlign = 'center'; ctx.fillStyle = tapStreak >= 5 ? '#ffb02e' : '#fff'; ctx.fillText(t2, W / 2, by - 20);
    }
    ctx.restore();
  }
  function heartIcon(x, y, r, full) {
    ctx.save(); ctx.translate(x, y); ctx.beginPath();
    ctx.moveTo(0, r * 0.9); ctx.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.7, -r * 1.3, 0, -r * 0.45); ctx.bezierCurveTo(r * 0.7, -r * 1.3, r * 1.6, -r * 0.2, 0, r * 0.9);
    if (full) { const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#ff8a9a'); g.addColorStop(1, '#e0283c'); ctx.fillStyle = g; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-r * 0.45, -r * 0.35, r * 0.22, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.restore();
  }

  window.SS = SS;
})();
