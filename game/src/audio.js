// audio.js — a tiny procedural soundscape: plucked-string road melody,
// wind, birdsong by day and crickets by night. No audio files, so the
// game stays a handful of static files that play offline.

let ctx = null, master = null, started = false;
let nightFactor = 0;

export function startAudio() {
  if (started) return;
  started = true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  windLoop();
  melodyLoop();
  creatureLoop();
}

export function setAudioNight(t) { nightFactor = t; }

function windLoop() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // pinkish noise
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

// A wandering pentatonic pluck line over a soft drone: the road song.
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
function pluck(freq, when, vol = 0.16, decay = 1.6) {
  const osc = ctx.createOscillator();
  osc.type = 'triangle'; osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(vol, when + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
  osc.connect(gain); gain.connect(master);
  osc.start(when); osc.stop(when + decay + 0.1);
}
function melodyLoop() {
  let step = 3;
  const tick = () => {
    if (!ctx) return;
    const now = ctx.currentTime;
    step = Math.max(0, Math.min(SCALE.length - 1, step + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
    pluck(SCALE[step], now, 0.13);
    if (Math.random() < 0.3) pluck(SCALE[step] / 2, now + 0.02, 0.09, 2.6);
    if (Math.random() < 0.22) pluck(SCALE[Math.min(step + 2, SCALE.length - 1)], now + 0.42, 0.08);
    setTimeout(tick, 780 + Math.random() * 900);
  };
  tick();
}

function chirp(freq, when, dur = 0.14, vol = 0.05) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, when);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.35, when + dur * 0.6);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.9, when + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(vol, when + 0.02);
  gain.gain.linearRampToValueAtTime(0, when + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(when); osc.stop(when + dur + 0.05);
}
function creatureLoop() {
  const tick = () => {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (nightFactor < 0.5) { // birdsong
      const base = 2400 + Math.random() * 1600;
      chirp(base, now); chirp(base * 1.12, now + 0.18); 
      if (Math.random() < 0.5) chirp(base * 0.94, now + 0.36, 0.2);
    } else { // crickets
      for (let i = 0; i < 5; i++) chirp(4300 + Math.random() * 300, now + i * 0.09, 0.05, 0.022);
    }
    setTimeout(tick, 1600 + Math.random() * 3200);
  };
  tick();
}

// One-shot effects used by gameplay.
export function sfx(name) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (name === 'pickup') { pluck(880, now, 0.18, 0.9); pluck(1318, now + 0.09, 0.14, 1.1); }
  else if (name === 'quest') { [523, 659, 784, 1046].forEach((f, i) => pluck(f, now + i * 0.14, 0.16, 1.8)); }
  else if (name === 'beacon') { [392, 523, 659, 784, 1046].forEach((f, i) => pluck(f, now + i * 0.17, 0.18, 2.4)); }
  else if (name === 'swing') {
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.05, now); g.gain.linearRampToValueAtTime(0, now + 0.17);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200;
    osc.connect(f); f.connect(g); g.connect(master);
    osc.start(now); osc.stop(now + 0.2);
  }
  else if (name === 'hit') { pluck(196, now, 0.22, 0.5); }
  else if (name === 'hurt') { pluck(147, now, 0.24, 0.7); }
  else if (name === 'coin') { pluck(1568, now, 0.12, 0.6); pluck(2093, now + 0.07, 0.1, 0.8); }
  else if (name === 'jump') { chirp(520, now, 0.16, 0.05); }
}
