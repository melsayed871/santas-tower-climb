// Santa's Tower Climb: background music.
// Chiptune arrangements made in code with WebAudio (no files needed, works offline):
// an original title tune plus public-domain Christmas carols.
// If real audio files are added later (for example tracks made in Google Flow Music),
// list them in MUSIC_FILES and they are played instead of the chiptune version.
(function () {
  'use strict';
  const MUSIC_FILES = {
    // title: 'music/title.mp3', tower: 'music/tower.mp3', world1: 'music/world1.mp3', ...
  };

  const NOTE = n => { // 'C5', 'F#4', 'Bb3' -> Hz
    const m = /^([A-G])([#b]?)(\d)$/.exec(n);
    const i = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 440 * Math.pow(2, (i - 9) / 12 + (+m[3] - 4));
  };
  // melody: 'NOTE:beats ...' ('-' is a rest); bass: one root note per bar
  const parse = s => s.trim().split(/\s+/).map(t => { const [n, b] = t.split(':'); return [n, +b]; });

  const TRACKS = {
    // original tune
    title: { bpm: 112, bar: 4, wave: 'triangle',
      mel: parse(`C5:1 E5:1 G5:1 E5:1  F5:1 A5:1 G5:2  E5:1 G5:1 C6:1 B5:1  A5:1 G5:1 E5:2
                  D5:1 F5:1 A5:1 F5:1  E5:1 G5:1 C5:1 E5:1  D5:1 E5:1 F5:1 D5:1  C5:4`),
      bass: 'C3 F3 C3 F3 D3 C3 G2 C3' },
    // Jingle Bells (James Lord Pierpont, 1857: public domain)
    tower: { bpm: 168, bar: 4, wave: 'square',
      mel: parse(`E5:1 E5:1 E5:2  E5:1 E5:1 E5:2  E5:1 G5:1 C5:1.5 D5:0.5  E5:4
                  F5:1 F5:1 F5:1.5 F5:0.5  F5:1 E5:1 E5:1 E5:0.5 E5:0.5  E5:1 D5:1 D5:1 E5:1  D5:2 G5:2
                  E5:1 E5:1 E5:2  E5:1 E5:1 E5:2  E5:1 G5:1 C5:1.5 D5:0.5  E5:4
                  F5:1 F5:1 F5:1.5 F5:0.5  F5:1 E5:1 E5:1 E5:0.5 E5:0.5  G5:1 G5:1 F5:1 D5:1  C5:4`),
      bass: 'C3 C3 C3 C3 F3 C3 D3 G2 C3 C3 C3 C3 F3 C3 G2 C3' },
    // Deck the Halls (traditional Welsh: public domain)
    world1: { bpm: 140, bar: 4, wave: 'square',
      mel: parse(`G5:1.5 F5:0.5 E5:1 D5:1  C5:1 D5:1 E5:1 C5:1  D5:0.5 E5:0.5 F5:0.5 D5:0.5 E5:1.5 D5:0.5  C5:1 B4:1 C5:2
                  G5:1.5 F5:0.5 E5:1 D5:1  C5:1 D5:1 E5:1 C5:1  D5:0.5 E5:0.5 F5:0.5 D5:0.5 E5:1.5 D5:0.5  C5:1 B4:1 C5:2
                  D5:1.5 E5:0.5 F5:1 D5:1  E5:1.5 F5:0.5 G5:1 D5:1  E5:0.5 F#5:0.5 G5:1 A5:0.5 B5:0.5 C6:1  B5:1 A5:1 G5:2
                  G5:1.5 F5:0.5 E5:1 D5:1  C5:1 D5:1 E5:1 C5:1  A5:0.5 A5:0.5 A5:0.5 A5:0.5 G5:1.5 F5:0.5  E5:1 D5:1 C5:2`),
      bass: 'C3 C3 G2 C3 C3 C3 G2 C3 G2 C3 D3 G2 C3 C3 F3 C3' },
    // We Wish You a Merry Christmas (traditional English: public domain)
    world2: { bpm: 176, bar: 3, wave: 'square',
      mel: parse(`-:2 D5:1  G5:1 G5:0.5 A5:0.5 G5:0.5 F#5:0.5  E5:1 E5:1 E5:1  A5:1 A5:0.5 B5:0.5 A5:0.5 G5:0.5
                  F#5:1 D5:1 D5:1  B5:1 B5:0.5 C6:0.5 B5:0.5 A5:0.5  G5:1 E5:1 D5:0.5 D5:0.5  E5:1 A5:1 F#5:1  G5:2 D5:1
                  G5:1 G5:1 G5:1  F#5:2 F#5:1  G5:1 F#5:1 E5:1  D5:2 A5:1  B5:1 A5:1 G5:1  D6:1 D5:1 D5:0.5 D5:0.5  E5:1 A5:1 F#5:1  G5:3`),
      bass: 'D3 G2 C3 A2 D3 E3 C3 D3 G2 G2 D3 C3 D3 G2 B2 D3 G2' },
    // God Rest Ye Merry Gentlemen (traditional English: public domain)
    boss: { bpm: 160, bar: 4, wave: 'sawtooth', // original boss-fight tune
      mel: parse(`A4:1 A4:1 C5:1 A4:1  E5:1 A4:1 D5:1 C5:1  A4:1 A4:1 C5:1 A4:1  G5:1 F5:1 E5:1 D5:1
                  F4:1 F4:1 A4:1 F4:1  C5:1 F4:1 B4:1 A4:1  G4:1 G4:1 B4:1 G4:1  E5:2 G#4:2`),
      bass: 'A2 A2 A2 A2 F2 F2 G2 E2' },
    // original tunes for the new worlds
    world4: { bpm: 152, bar: 4, wave: 'square',
      mel: parse(`F5:1 A5:1 C6:1 A5:1  Bb5:1 G5:1 E5:2  F5:1 A5:1 G5:1 F5:1  E5:1 D5:1 C5:2
                  D5:1 F5:1 Bb5:1 A5:1  G5:1 C6:1 Bb5:1 A5:1  G5:0.5 A5:0.5 Bb5:1 A5:1 G5:1  F5:4`),
      bass: 'F3 C3 F3 C3 Bb2 C3 C3 F3' },
    world5: { bpm: 144, bar: 4, wave: 'sawtooth',
      mel: parse(`D5:1 F5:1 A5:1 D6:1  C6:1 A5:1 F5:2  G5:1 Bb5:1 A5:1 G5:1  F5:1 E5:1 D5:2
                  D5:1 F5:1 A5:1 D6:1  E6:1 D6:1 C6:1 A5:1  Bb5:1 A5:1 G5:1 E5:1  D5:4`),
      bass: 'D3 F3 G2 A2 D3 C3 G2 D3' },
    world3: { bpm: 132, bar: 4, wave: 'sawtooth',
      mel: parse(`E5:1 E5:1 B5:1 B5:1  A5:1 G5:1 F#5:1 E5:1  D5:1 E5:1 F#5:1 G5:1  A5:1 B5:3
                  E5:1 E5:1 B5:1 B5:1  A5:1 G5:1 F#5:1 E5:1  D5:1 E5:1 F#5:1 G5:1  A5:1 B5:3
                  B5:1 C6:1 A5:1 B5:1  C6:1 D6:1 E6:1 B5:1  A5:1 G5:1 E5:1 F#5:1  G5:2 A5:2
                  B5:2 C6:1 B5:1  A5:1 G5:1 F#5:1 E5:1  D5:1 E5:1 F#5:1 G5:1  E5:4`),
      bass: 'E3 A2 D3 B2 E3 A2 D3 B2 C3 C3 A2 E3 G2 A2 D3 E3' },
  };

  let ac = null, master = null, timer = null, cur = null, audioEl = null;
  let enabled = true;

  function ctx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (!master) { master = ac.createGain(); master.gain.value = 0.16; master.connect(ac.destination); }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (ac.state !== 'running') ac.resume();
    return ac;
  }
  function tone(freq, t, dur, wave, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = wave; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.05, dur * 0.92));
    o.connect(g).connect(master); o.start(t); o.stop(t + dur);
  }
  let noiseBuf = null;
  function hat(t, vol) {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 7000;
    s.buffer = noiseBuf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    s.connect(f).connect(g).connect(master); s.start(t);
  }
  function kick(t) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.15);
  }

  // look-ahead scheduler: notes are queued ~0.25 s ahead so timing stays tight
  function schedule() {
    if (!cur || !ac) return;
    const tr = cur.track, spb = 60 / tr.bpm;
    while (cur.next < ac.currentTime + 0.25) {
      const t = cur.next;
      const [n, beats] = tr.mel[cur.i];
      if (n !== '-') tone(NOTE(n), t, beats * spb, tr.wave, tr.wave === 'sawtooth' ? 0.09 : 0.13);
      // bass and drums on every beat inside this note
      for (let b = 0; b < beats - 1e-6; b += 0.5) {
        const beat = cur.beat + b, tb = t + b * spb;
        if (Math.abs(beat - Math.round(beat)) < 1e-6) {
          const bar = Math.floor(beat / tr.bar), roots = tr.bassArr;
          const root = NOTE(roots[bar % roots.length]);
          const inBar = Math.round(beat) % tr.bar;
          tone(inBar % 2 ? root * 1.5 : root, tb, spb * 0.9, 'triangle', 0.22);
          if (inBar === 0 || (tr.bar === 4 && inBar === 2)) kick(tb);
        }
        hat(tb, 0.05);
      }
      cur.beat += beats; cur.next += beats * spb; cur.i++;
      if (cur.i >= tr.mel.length) { cur.i = 0; cur.beat = 0; }
    }
  }

  function stopAll() {
    clearInterval(timer); timer = null; cur = null;
    if (audioEl) { audioEl.pause(); audioEl = null; }
  }

  const Music = {
    name: null,
    get on() { return enabled; },
    setEnabled(v) { enabled = v; if (!v) stopAll(); else if (this.name) { const n = this.name; this.name = null; this.play(n); } },
    play(name) {
      if (this.name === name && (cur || audioEl)) return;
      stopAll(); this.name = name;
      if (!enabled || !name) return;
      if (MUSIC_FILES[name]) {
        audioEl = new Audio(MUSIC_FILES[name]); audioEl.loop = true; audioEl.volume = 0.5;
        audioEl.play().catch(() => {}); return;
      }
      const tr = TRACKS[name]; if (!tr || !ctx()) return;
      tr.bassArr = tr.bassArr || tr.bass.split(/\s+/);
      cur = { track: tr, i: 0, beat: 0, next: ac.currentTime + 0.08 };
      schedule(); timer = setInterval(schedule, 60);
    },
    stop() { stopAll(); this.name = null; },
    pause() { if (cur) { clearInterval(timer); timer = null; } if (audioEl) audioEl.pause(); },
    resume() {
      if (!enabled) return;
      if (cur && !timer) { cur.next = Math.max(cur.next, ac.currentTime + 0.05); timer = setInterval(schedule, 60); }
      else if (audioEl) audioEl.play().catch(() => {});
      else if (this.name) { const n = this.name; this.name = null; this.play(n); }
    },
    // short tunes for wins and losses
    jingle(kind) {
      if (!enabled || !ctx()) return;
      const seq = kind === 'win' ? ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'] : kind === 'checkpoint' ? ['G5', 'C6', 'E6'] : ['G4', 'E4', 'C4', 'G3'];
      const step = kind === 'lose' ? 0.18 : 0.09;
      seq.forEach((n, i) => tone(NOTE(n), ac.currentTime + i * step, step * (i === seq.length - 1 ? 4 : 1.1), 'square', 0.14));
    },
  };
  window.Music = Music;
})();
