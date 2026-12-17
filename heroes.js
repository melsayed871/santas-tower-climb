// Playable characters, shared by Tower Climb and Super Santa.
// Heroes.draw(id, st) draws one at the origin: feet at y = 0, facing right (+x). The caller sets position,
// direction and squash. st: { t, run, moving, air, vy, vx, ride, aim, waving, item(hx, hy) }
(function () {
  const LIST = [
    { id: 'santa',   name: 'Santa',       perk: 'All-round hero',          color: '#e0283c' },
    { id: 'mama',    name: 'Mama Santa',  perk: '+1 heart · hold jump to float · throws cookies', color: '#ff6b9a' },
    { id: 'penguin', name: 'Ice Penguin', perk: 'Runs faster · belly-slides', color: '#3e8ee0' },
    { id: 'iceman',  name: 'Ice Man',     perk: 'Icicles can\'t hurt him · shoots icicles', color: '#7ad7ff' },
    { id: 'ninja',   name: 'Ninja Santa', perk: 'Double jump · throws ninja stars', color: '#8a8f9c' },
  ];

  function shade(x, y, r, light, dark) {
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, light); g.addColorStop(1, dark); return g;
  }
  function limb(x0, y0, x1, y1, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  function ball(x, y, r, light, dark) { ctx.fillStyle = shade(x, y, r, light, dark); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  function eye(x, y, t, size = 1, iris = '#3a6fd8') {
    size *= 1.18;
    if ((t + 40) % 200 < 6) { ctx.strokeStyle = '#2a1e2e'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y - 1, 2.4 * size, 0.2, Math.PI - 0.2); ctx.stroke(); return; }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y - 0.5, 2.7 * size, 3.3 * size, 0, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(x + 0.9 * size, y + 0.4 * size, 0.2, x + 0.8 * size, y, 2.1 * size);
    g.addColorStop(0, iris); g.addColorStop(0.55, '#1b1530'); g.addColorStop(1, '#0c0a18');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x + 0.8 * size, y, 1.9 * size, 2.3 * size, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 1.5 * size, y - 1.1 * size, 0.8 * size, 0, 7); ctx.fill();
    ctx.globalAlpha *= 0.8; ctx.beginPath(); ctx.arc(x + 0.1 * size, y + 1 * size, 0.4 * size, 0, 7); ctx.fill(); ctx.globalAlpha /= 0.8;
    ctx.strokeStyle = 'rgba(30,20,40,.55)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x, y - 0.5, 2.7 * size, 3.3 * size, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  }

  // pose shared by the two-legged heroes
  function pose(st) {
    const moving = st.moving, ph = st.run || 0, sw = moving ? Math.sin(ph) : 0;
    let b1, b2;
    if (st.ride) { b1 = [8, -8]; b2 = [12, -6]; }
    else if (st.air) { const up = st.vy < 0; b1 = [7, up ? -9 : -4]; b2 = [-6, up ? -3 : -1]; }
    else { b1 = [3 + sw * 7, -Math.max(0, -Math.cos(ph)) * 4 * (moving ? 1 : 0)]; b2 = [-3 - sw * 7, -Math.max(0, Math.cos(ph)) * 4 * (moving ? 1 : 0)]; }
    const bob = moving ? -Math.abs(Math.cos(ph)) * 2.5 : st.air || st.ride ? 0 : Math.sin(st.t * 0.07) * 0.8;
    const ba = moving ? -sw * 0.9 : st.air ? -1.9 : st.waving ? -2.6 + Math.sin(st.t * 0.3) * 0.5 : 0.25;
    const fa = st.aim ? -1.45 : moving ? sw * 0.9 : st.air ? -2.3 : st.waving ? -2.6 - Math.sin(st.t * 0.3) * 0.5 : -0.25;
    return { b1, b2, bob, ba, fa, sw };
  }
  function frontArm(P, st, col, mitten, mittenDark) {
    const hx = 2 + Math.sin(P.fa) * 11, hy = -26 + Math.cos(P.fa) * 11;
    limb(2, -26, hx, hy, 5.5, col);
    if (st.item) st.item(hx, hy);
    ball(hx, hy, 3.6, mitten, mittenDark);
  }
  function floppyHat(st, light, dark, trim) {
    const flop = Math.max(-0.5, Math.min(0.6, -(st.vx || 0) * 0.08 * (st.ride ? 0 : 1) + (st.air ? (st.vy || 0) * 0.03 : 0))) + Math.sin(st.t * 0.15) * 0.05;
    ctx.save(); ctx.translate(2, -45);
    ctx.fillStyle = shade(0, -6, 12, light, dark);
    const px = -10 - 8 * Math.cos(flop), py = -8 - 10 * Math.sin(-flop);
    ctx.beginPath(); ctx.moveTo(-9, 1); ctx.quadraticCurveTo(-4, -16, px, py); ctx.quadraticCurveTo(0, -10, 10, 1); ctx.closePath(); ctx.fill();
    ball(px, py, 3.6, '#ffffff', '#c9d3e3');
    ctx.fillStyle = shade(0, 0, 11, '#ffffff', trim || '#cfd8e6'); roundRect(-10, -2, 21, 5.5, 2.7); ctx.fill();
    ctx.restore();
  }
  function beard() {
    ctx.fillStyle = shade(4, -31, 10, '#ffffff', '#cfd8e6'); ctx.beginPath(); ctx.arc(4, -33, 8, 0, Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(-2, -34, 4, 0, 7); ctx.arc(10, -34, 4, 0, 7); ctx.arc(4, -28, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4f6fb'; ctx.beginPath(); ctx.ellipse(7, -34.5, 4, 2, -0.2, 0, 7); ctx.fill();
  }
  function legs(P, back, front, boot) {
    limb(-3, -13, P.b2[0], P.b2[1] - 3, 6, back);
    ctx.fillStyle = boot; ctx.beginPath(); ctx.ellipse(P.b2[0] + 1.5, P.b2[1] - 1.5, 5, 3, 0, 0, 7); ctx.fill();
    return () => { limb(3, -13, P.b1[0], P.b1[1] - 3, 6, front); ctx.fillStyle = boot; ctx.beginPath(); ctx.ellipse(P.b1[0] + 2, P.b1[1] - 1.5, 5.5, 3, 0, 0, 7); ctx.fill(); };
  }
  function coat(st, light, dark, tail, belt) {
    ctx.fillStyle = shade(0, -21, 13, light, dark); ctx.beginPath(); ctx.ellipse(0, -21, 12.5, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = tail; ctx.beginPath(); ctx.moveTo(-10, -16); ctx.quadraticCurveTo(-16 - Math.abs(st.vx || 0) * 1.2, -8 + Math.sin(st.t * 0.4) * 2, -8, -10); ctx.fill();
    ctx.fillStyle = belt; ctx.fillRect(-12.5, -19, 25, 4); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(-12.5, -19, 25, 1);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(1, -20, 6, 6); ctx.fillStyle = belt; ctx.fillRect(3, -18, 2, 2);
  }

  const DRAW = {
    santa(st) {
      const P = pose(st); ctx.translate(0, P.bob);
      const front = legs(P, '#8d0f18', '#a3121f', '#151515');
      limb(-1, -25, -1 + Math.sin(P.ba) * 10, -25 + Math.cos(P.ba) * 10, 5, '#9c111c');
      coat(st, '#ff4d5a', '#8a0a14', '#a30f1b', '#111');
      ctx.fillStyle = '#fff'; ctx.fillRect(2, -32, 4, 13);
      front();
      ball(3, -38, 8.5, '#ffe7cf', '#e8a882');
      ctx.fillStyle = 'rgba(255,120,120,.45)'; ctx.beginPath(); ctx.arc(8, -35, 2.6, 0, 7); ctx.fill();
      beard(); eye(7, -40, st.t);
      ctx.strokeStyle = '#eef1f6'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(4.5, -44.5); ctx.lineTo(9.5, -44); ctx.stroke();
      ball(11.5, -36.5, 2.4, '#ff9d93', '#d65a50');
      floppyHat(st, '#ff4d5a', '#8a0a14');
      frontArm(P, st, '#d0202c', '#3fbf63', '#145a28');
    },
    ninja(st) { // dark red ninja suit, black hood with an eye slit, white beard poking out, flowing headband
      const P = pose(st); ctx.translate(0, P.bob);
      const tailLen = 10 + Math.min(14, Math.abs(st.vx || 0) * 3 + (st.air ? 6 : 0));
      ctx.strokeStyle = '#e0283c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(-5, -44); ctx.quadraticCurveTo(-5 - tailLen * 0.6, -44 + Math.sin(st.t * 0.4 + i) * 4, -5 - tailLen, -40 + i * 5 + Math.sin(st.t * 0.5 + i) * 3); ctx.stroke(); }
      // katana on the back
      limb(-12, -16, 6, -50, 3, '#5a5f6e'); limb(3, -45, 7, -51, 3.5, '#3a2a1a');
      const front = legs(P, '#4a0a12', '#5e0e18', '#0c0c0c');
      limb(-1, -25, -1 + Math.sin(P.ba) * 10, -25 + Math.cos(P.ba) * 10, 5, '#4a0a12');
      coat(st, '#a8202e', '#4a0a12', '#5e0e18', '#0c0c0c');
      front();
      ball(3, -38, 8.5, '#3a3d48', '#0c0c10'); // hood
      ctx.fillStyle = shade(4, -31, 9, '#ffffff', '#cfd8e6'); ctx.beginPath(); ctx.arc(5, -31, 6, 0, Math.PI); ctx.fill(); ctx.beginPath(); ctx.arc(5, -29, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe1c8'; roundRect(1, -43, 12, 6, 3); ctx.fill(); // eye slit
      eye(8, -40, st.t, 0.9);
      ctx.strokeStyle = '#0c0c0c'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(5, -44); ctx.lineTo(11, -42.5); ctx.stroke();
      ctx.fillStyle = '#e0283c'; ctx.fillRect(-6, -46, 17, 3.5); // headband
      frontArm(P, st, '#a8202e', '#1a1a1a', '#000');
    },
    mama(st) { // red dress with puffy skirt, white apron, curly white hair, bonnet with holly, pearls, rosy cheeks
      const P = pose(st); ctx.translate(0, P.bob);
      const float = st.float ? 1 : 0;
      ctx.fillStyle = '#151515'; ctx.beginPath(); ctx.ellipse(P.b2[0] * 0.5, -1.5, 4.5, 2.6, 0, 0, 7); ctx.ellipse(P.b1[0] * 0.5 + 2, -1.5, 4.5, 2.6, 0, 0, 7); ctx.fill();
      limb(-1, -27, -1 + Math.sin(P.ba) * 10, -27 + Math.cos(P.ba) * 10, 4.5, '#a8121e');
      const flare = (st.air ? 3 : P.sw * 1.5) + float * 7;
      // puffy skirt with scalloped fur hem
      ctx.fillStyle = shade(0, -18, 20, '#ff6b7a', '#8a0a14');
      ctx.beginPath(); ctx.moveTo(-8, -31); ctx.lineTo(8, -31); ctx.quadraticCurveTo(16 + flare, -18, 15 + flare, -5); ctx.lineTo(-15 - flare, -5); ctx.quadraticCurveTo(-16 - flare, -18, -8, -31); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(0, -5, 16, '#ffffff', '#cfd8e6');
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-13 - flare + i * (26 + flare * 2) / 5, -5, 3.4, 0, 7); ctx.fill(); }
      // apron with a heart pocket
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.moveTo(-5, -27); ctx.lineTo(6, -27); ctx.lineTo(8, -10); ctx.quadraticCurveTo(1, -7, -6, -10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff6b9a'; ctx.font = '7px serif'; ctx.textAlign = 'center'; ctx.fillText('❤', 1, -15);
      // pearls
      ctx.fillStyle = '#fffaf0'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-3 + i * 2, -30.5 + Math.abs(i - 2) * -0.4, 1, 0, 7); ctx.fill(); }
      // head
      ball(2, -38, 7.8, '#ffe7cf', '#e8a882');
      // curly white hair
      ctx.fillStyle = shade(-1, -44, 10, '#ffffff', '#c9d3e3');
      for (const [hx, hy, r] of [[-5, -40, 3.4], [-5, -35.5, 3], [-3, -44, 3.6], [2, -46, 3.6], [7, -45, 3.2]]) { ctx.beginPath(); ctx.arc(hx, hy, r, 0, 7); ctx.fill(); }
      // bonnet with white frill and a holly sprig
      ctx.fillStyle = shade(1, -50, 10, '#ff5a6a', '#9a0e1c'); ctx.beginPath(); ctx.ellipse(0, -48, 9, 5.5, -0.15, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-8 + i * 3.2, -47.5 + Math.sin(i) * 0.6, 1.9, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#1f9a4a'; ctx.beginPath(); ctx.ellipse(-6, -53, 3.6, 1.7, -0.6, 0, 7); ctx.ellipse(-2, -54, 3.6, 1.7, 0.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0283c'; ctx.beginPath(); ctx.arc(-4, -52, 1.6, 0, 7); ctx.arc(-2.6, -53.6, 1.3, 0, 7); ctx.fill();
      // face
      ctx.fillStyle = 'rgba(255,110,130,.55)'; ctx.beginPath(); ctx.arc(-1, -35, 2.2, 0, 7); ctx.arc(8.5, -35, 2.2, 0, 7); ctx.fill();
      eye(6.5, -39.5, st.t, 0.9);
      ctx.strokeStyle = '#3a2a2a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(8.5, -42.5); ctx.lineTo(10.5, -44); ctx.moveTo(9.5, -42); ctx.lineTo(11.5, -43); ctx.stroke(); // lashes
      ctx.strokeStyle = '#d4a85a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(6.5, -39.5, 3.1, 0, 7); ctx.moveTo(3.4, -39.5); ctx.lineTo(-1, -40.5); ctx.stroke();
      ctx.fillStyle = '#c2364a'; ctx.beginPath(); ctx.arc(5.5, -34.6, 2.4, 0.1, Math.PI - 0.1); ctx.fill();
      ball(9.5, -36.8, 1.4, '#ffb0a0', '#e07a6a');
      if (st.t % 90 < 14) { ctx.fillStyle = '#fff'; ctx.font = '8px serif'; ctx.textAlign = 'center'; ctx.fillText('✨', 14, -48); }
      const hx = 2 + Math.sin(P.fa) * 10, hy = -27 + Math.cos(P.fa) * 10;
      limb(2, -27, hx, hy, 4.5, '#d0202c');
      if (st.item) st.item(hx, hy);
      ball(hx, hy, 3.2, '#ffe7cf', '#e8a882');
    },
    penguin(st) { // waddling ice penguin with a blue scarf
      const ph = st.run || 0, moving = st.moving;
      const wad = moving ? Math.sin(ph) * 0.14 : 0, hop = moving ? -Math.abs(Math.cos(ph)) * 2 : Math.sin(st.t * 0.07) * 0.6;
      ctx.fillStyle = shade(0, -2, 6, '#ffb347', '#d9661a');
      const f1 = moving ? Math.sin(ph) * 4 : 0;
      ctx.beginPath(); ctx.ellipse(-5 - f1, -1.5, 6, 2.6, 0, 0, 7); ctx.ellipse(6 + f1, -1.5, 6, 2.6, 0, 0, 7); ctx.fill();
      ctx.translate(0, hop); ctx.rotate(wad);
      // flipper behind
      const fl = st.air ? -1.2 : moving ? Math.sin(ph) * 0.5 : st.waving ? -1.5 + Math.sin(st.t * 0.3) * 0.5 : 0.2;
      ctx.save(); ctx.translate(-8, -24); ctx.rotate(0.3 - fl); ctx.fillStyle = '#1c2333'; ctx.beginPath(); ctx.ellipse(0, 8, 3.5, 10, 0, 0, 7); ctx.fill(); ctx.restore();
      ctx.fillStyle = shade(-2, -24, 18, '#3b4a6b', '#0d1322'); ctx.beginPath(); ctx.ellipse(0, -21, 13, 19, 0, 0, 7); ctx.fill();
      ctx.fillStyle = shade(4, -17, 12, '#ffffff', '#c6d6ea'); ctx.beginPath(); ctx.ellipse(4, -17, 8.5, 13, 0, 0, 7); ctx.fill();
      // scarf
      ctx.fillStyle = shade(0, -30, 12, '#6fc3ff', '#1f6fb8'); roundRect(-11, -33, 22, 5, 2.5); ctx.fill();
      ctx.save(); ctx.translate(-9, -31); ctx.rotate(0.5 + Math.sin(st.t * 0.3) * 0.2 + Math.min(0.8, Math.abs(st.vx || 0) * 0.15));
      ctx.fillStyle = '#2f8ee0'; roundRect(-12, -2, 13, 4.5, 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-11, -2, 2, 4.5); ctx.restore();
      eye(5, -39, st.t);
      ctx.fillStyle = shade(13, -36, 5, '#ffc060', '#e07a1a'); ctx.beginPath(); ctx.moveTo(9, -38); ctx.lineTo(17, -35.5); ctx.lineTo(9, -33); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,140,160,.5)'; ctx.beginPath(); ctx.arc(8, -33, 2, 0, 7); ctx.fill();
      // little ice crown on the head
      ctx.fillStyle = shade(0, -42, 6, '#ffffff', '#7fc6ee'); ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(-5, -44); ctx.lineTo(-2, -41); ctx.lineTo(1, -46); ctx.lineTo(3, -41); ctx.lineTo(6, -44); ctx.lineTo(6, -38); ctx.closePath(); ctx.fill();
      // front flipper with item
      const hx = 8 + Math.sin(-fl) * 9, hy = -24 + Math.cos(fl) * 9;
      ctx.save(); ctx.translate(8, -24); ctx.rotate(-0.3 + fl * -1); ctx.fillStyle = '#26304a'; ctx.beginPath(); ctx.ellipse(0, 8, 3.5, 10, 0, 0, 7); ctx.fill(); ctx.restore();
      if (st.item) st.item(hx, hy);
    },
    iceman(st) { // a friendly snowman made of sparkling ice, with a beanie, scarf and stick arms
      const ph = st.run || 0, moving = st.moving;
      const hop = moving ? -Math.abs(Math.sin(ph)) * 4 : st.air ? 0 : Math.sin(st.t * 0.07) * 0.6;
      ctx.translate(0, hop);
      const P = pose(st);
      limb(-6, -26, -6 + Math.sin(P.ba) * 13, -26 + Math.cos(P.ba) * 13, 2.2, '#6b4423');
      ball(0, -9, 10.5, '#ffffff', '#86c4ea');
      ball(1, -25, 8.5, '#ffffff', '#86c4ea');
      ctx.fillStyle = '#1f2a3a'; for (const y of [-27, -21]) { ctx.beginPath(); ctx.arc(4, y, 1.3, 0, 7); ctx.fill(); }
      ball(2, -38, 7.5, '#ffffff', '#93cdef');
      ctx.fillStyle = shade(0, -32, 10, '#ff7a85', '#a8121e'); roundRect(-7, -33, 17, 4, 2); ctx.fill();
      ctx.save(); ctx.translate(-5, -31); ctx.rotate(0.4 + Math.sin(st.t * 0.3) * 0.2); ctx.fillStyle = '#d0202c'; roundRect(-10, -1.5, 11, 4, 2); ctx.fill(); ctx.restore();
      eye(5, -40, st.t, 0.75); eye(0, -40.5, st.t, 0.6);
      ctx.fillStyle = shade(10, -37, 4, '#ffa040', '#d0601a'); ctx.beginPath(); ctx.moveTo(6, -38.5); ctx.lineTo(15, -36.5); ctx.lineTo(6, -35); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2a3445'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(4, -35, 2.4, 0.3, Math.PI - 0.6); ctx.stroke();
      // beanie
      ctx.fillStyle = shade(1, -46, 9, '#6fc3ff', '#1f5fa8'); ctx.beginPath(); ctx.arc(2, -43, 7.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff'; roundRect(-6, -44, 16, 3.5, 1.7); ctx.fill(); ball(2, -51, 2.8, '#ffffff', '#c9d3e3');
      // ice sparkle
      if (st.t % 70 < 12) { ctx.fillStyle = '#fff'; ctx.font = '8px serif'; ctx.textAlign = 'center'; ctx.fillText('✦', -6, -14); }
      const hx = 6 + Math.sin(P.fa) * 13, hy = -26 + Math.cos(P.fa) * 13;
      limb(6, -26, hx, hy, 2.2, '#6b4423');
      if (st.item) st.item(hx, hy);
    },
  };

  window.Heroes = {
    LIST,
    get(id) { return LIST.find(h => h.id === id) || LIST[0]; },
    // every hero gets the outlined "sticker" look; the held item is drawn on top afterwards
    draw(id, st) {
      const item = st.item; let hand = null;
      const st2 = Object.assign({}, st, { item: item ? (hx, hy) => { hand = [hx, hy, ctx.getTransform()]; } : null });
      const go = () => { ctx.save(); try { (DRAW[id] || DRAW.santa)(st2); } finally { ctx.restore(); } };
      if (typeof sticker === 'function') {
        let base = null;
        sticker(-46, -68, 92, 76, () => { base = ctx.getTransform(); go(); });
        if (hand && base) { ctx.save(); ctx.transform(...(() => { const r = base.inverse().multiply(hand[2]); return [r.a, r.b, r.c, r.d, r.e, r.f]; })()); try { item(hand[0], hand[1]); } finally { ctx.restore(); } }
      } else { ctx.save(); try { (DRAW[id] || DRAW.santa)(st); } finally { ctx.restore(); } }
    },
  };
})();
