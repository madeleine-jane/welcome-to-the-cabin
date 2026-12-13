// One controller for the ambient tracks. All tracks play continuously from the
// first click; setAmbient() crossfades their volumes.

export function createAudio(srcs) {
  const tracks = {};
  for (const [name, src] of Object.entries(srcs)) {
    const a = new Audio(src);
    a.loop = true;
    a.volume = 0;
    a.preload = 'auto';
    a.addEventListener('error', () => console.warn(`[audio] '${name}' track not found: ${src}`));
    tracks[name] = a;
  }

  let current = null;
  let raf = 0;
  let fadeS = 0;
  let last = 0;

  // The glitch static is generated, not a file.
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  // Must be called from inside a click handler, so the browser allows sound.
  function unlock() {
    ctx.resume().catch(() => {});
    for (const a of Object.values(tracks)) a.play().catch(() => {});
  }

  function step(now) {
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    const delta = fadeS > 0 ? dt / fadeS : 1;
    let moving = false;
    for (const [name, a] of Object.entries(tracks)) {
      const target = name === current ? 1 : 0;
      const v = a.volume + Math.sign(target - a.volume) * Math.min(delta, Math.abs(target - a.volume));
      a.volume = Math.min(1, Math.max(0, v));
      if (a.volume !== target) moving = true;
    }
    raf = moving ? requestAnimationFrame(step) : 0;
  }

  // name: a key of srcs, or null for silence.
  function setAmbient(name, seconds) {
    if (name === current) return;
    fadeS = seconds;
    current = name;
    if (!raf) { last = 0; raf = requestAnimationFrame(step); }
  }

  // One burst per glitch beat (see BEATS in glitch.js), cut in and out hard so
  // the sound jumps with the picture.
  let bus = null;

  function playStatic(beats, volume, sound) {
    if (ctx.state !== 'running') return; // not unlocked: it would play late
    stopStatic();
    bus = ctx.createGain();
    bus.gain.value = volume * sound.gain;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = sound.lowpass;
    filter.Q.value = 0.7;
    bus.connect(filter).connect(master);
    const t0 = ctx.currentTime;
    for (const beat of beats) {
      if (!beat.sound) continue;
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      src.buffer = noise;
      src.loop = true;
      src.playbackRate.value = sound.speed * (0.6 + Math.random() * 0.8); // varies per burst
      g.gain.value = beat.sound;
      src.connect(g).connect(bus);
      src.start(t0 + beat.at / 1000, Math.random());
      src.stop(t0 + (beat.at + beat.ms) / 1000);
      src.onended = () => g.disconnect();
    }
  }

  function stopStatic() {
    bus?.disconnect();
    bus = null;
  }

  // Mute without stopping, so the loops keep their place and the crossfade state.
  function setMuted(muted) {
    for (const a of Object.values(tracks)) a.muted = muted;
    master.gain.value = muted ? 0 : 1;
  }

  return { unlock, setAmbient, setMuted, playStatic, stopStatic, tracks, ctx, master };
}
