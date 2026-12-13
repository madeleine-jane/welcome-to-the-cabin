// Static glitch that turns one photo into another. A p5 canvas covers the stage
// and draws both photos through a shader, so it can cut between them and make
// them slip under the static. Hidden and paused when not running.
import p5 from 'p5';

p5.disableFriendlyErrors = true;

const VERT = `
attribute vec3 aPosition;
attribute vec2 aTexCoord;
varying vec2 vUv;
void main() {
  vUv = aTexCoord;
  gl_Position = vec4(aPosition.x * 2.0 - 1.0, 1.0 - aPosition.y * 2.0, 0.0, 1.0); // y flipped: photos are top-down
}`;

// The glitch is a run of beats. Each one snaps in and holds: nothing eases.
// Levels are 0 to 1. A beat with none set is a clean photo, which is what makes
// the next hit feel sudden.
//   len    relative length (the whole run is scaled to GLITCH.length)
//   b      0 = old photo, 1 = new photo
//   noise  share of strips replaced by black and white static
//   roll   1 = picture slips vertically
//   shake  1 = re-jumps every SHAKE_MS inside the beat
//   sound  static volume
// Brightness: the photos only fully trade places a couple of times, and static is
// grain at a steady mid grey. Don't add fast full-screen light/dark flashes (seizure risk).
const BEATS = [
  { len: 60,  noise: .35, sound: .5 },
  { len: 110 },
  { len: 50,  noise: .7,  sound: .9 },
  { len: 45 },
  { len: 120, noise: .6,  roll: 1, shake: 1, sound: 1 },
  { len: 50,  noise: .3,  b: 1, sound: .4 },
  { len: 85,  noise: .75, roll: 1, shake: 1, sound: .9 },
  { len: 140, noise: 1,   sound: 1 },
  { len: 90,  noise: .65, b: 1, roll: 1, shake: 1, sound: .8 },
  { len: 100, b: 1 },
  { len: 45,  noise: .5,  b: 1, sound: .9 },
  { len: 130, b: 1 },
  { len: 40,  noise: .3,  b: 1, sound: .4 },
];
const SWAP_BEAT = 7; // the real slide changes here, under solid static
const SHAKE_MS = 40;
const GRAIN_MS = 33;

const CLEAN = { noise: 0, b: 0, roll: 0, shake: 0, sound: 0 };

// Beat lengths vary a bit each run, so it never plays the same way twice.
function makeBeats(ms) {
  const lens = BEATS.map((b) => b.len * (0.7 + Math.random() * 0.6));
  const scale = ms / lens.reduce((a, b) => a + b);
  let at = 0;
  return BEATS.map((b, i) => {
    const beat = { ...CLEAN, ...b, at, ms: lens[i] * scale };
    at += beat.ms;
    return beat;
  });
}

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uMix, uNoise, uRoll;
uniform float uPixel, uStrips; // from GLITCH in config.js
uniform float uSeed;  // changes when the picture jumps
uniform float uGrain; // changes when the static refreshes

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 uv = vUv;

  // Vertical slip, like a TV losing hold.
  uv.y = fract(uv.y + uRoll * (hash(vec2(uSeed, 3.0)) - 0.5) * 0.8);      // <- how far

  // Uneven strips: a few big bands, each cut into 1 to 8 thinner ones.
  float y = vUv.y * uStrips + hash(vec2(uSeed, 1.0));
  float band = floor(y);
  float cuts = 1.0 + floor(hash(vec2(band, uSeed + 5.0)) * 8.0);          // <- max cuts
  float strip = band * 10.0 + floor(fract(y) * cuts);

  vec3 col = mix(texture2D(uA, uv).rgb, texture2D(uB, uv).rgb, uMix);

  // Static: pure black and white specks. Whole strips turn solid, and the rest
  // of the photo gets a light dusting.
  vec2 speck = floor(vUv * vec2(1920.0, 1080.0) / uPixel);
  float n = hash(speck + vec2(mod(uGrain, 97.0) * 13.0, mod(uGrain, 89.0) * 29.0));
  float solid = step(1.0 - uNoise, hash(vec2(strip, uSeed + 61.0)));
  float dust = step(1.0 - uNoise * 0.25, hash(speck.yx + uGrain * 7.0));  // <- dusting
  col = mix(col, vec3(step(0.6, n)), max(solid, dust));                   // <- higher = darker

  gl_FragColor = vec4(col, 1.0);
}`;

// Draws a photo or video into a stage-shaped buffer, the same way
// object-fit: contain shows it, so the canvas lines up with the real slide.
function drawContained(g, el) {
  const w = el.naturalWidth || el.videoWidth;
  const h = el.naturalHeight || el.videoHeight;
  g.background(0);
  if (!w) return;
  const k = Math.min(g.width / w, g.height / h);
  g.drawingContext.drawImage(el, (g.width - w * k) / 2, (g.height - h * k) / 2, w * k, h * k);
}

export function createGlitch(host) {
  let run = null;
  let shader, bufA, bufB;

  const sketch = new p5((p) => {
    p.setup = () => {
      p.pixelDensity(1); // sized in real pixels by trigger()
      p.createCanvas(16, 9, p.WEBGL);
      p.noStroke();
      shader = p.createShader(VERT, FRAG);
      p.noLoop();
    };
    p.draw = () => {
      if (!run) return;
      // The first draw is slow (it loads the photos and shader), so it shows the
      // clean old photo, and the clock and sound only start after it.
      const warmup = run.start === null;
      const t = warmup ? 0 : performance.now() - run.start;
      const i = run.beats.findIndex((b) => t < b.at + b.ms);
      if ((i < 0 || i >= SWAP_BEAT) && !run.swapped) { run.swapped = true; run.onSwap(); }
      if (i < 0) return finish();
      const beat = warmup ? CLEAN : run.beats[i];
      const jumps = beat.shake ? Math.floor((t - beat.at) / SHAKE_MS) : 0;
      if (run.from.videoWidth) drawContained(bufA, run.from);
      if (run.to.videoWidth) drawContained(bufB, run.to);
      p.shader(shader);
      shader.setUniform('uA', bufA);
      shader.setUniform('uB', bufB);
      shader.setUniform('uMix', beat.b);
      shader.setUniform('uNoise', Math.min(1, beat.noise * run.settings.amount));
      shader.setUniform('uPixel', run.settings.pixel);
      shader.setUniform('uStrips', run.settings.strips);
      shader.setUniform('uRoll', beat.roll);
      shader.setUniform('uSeed', run.seed + i * 17 + jumps * 3);
      shader.setUniform('uGrain', Math.floor(t / GRAIN_MS));
      p.rect(0, 0, p.width, p.height);
      host.hidden = false; // only once there's a frame to show
      if (warmup) { run.start = performance.now(); run.onStart?.(run.beats); }
    };
  }, host);

  function finish() {
    const { done } = run;
    run = null;
    sketch.noLoop();
    host.hidden = true;
    done();
  }

  // from, to: loaded <img>/<video> elements. settings: GLITCH. onStart gets the beats, for the
  // sound. onSwap runs under the solid static: change the real slide there.
  // Resolves when the effect is over (or stopped early).
  function trigger(from, to, settings, { onStart, onSwap }) {
    if (run) return Promise.resolve();
    const box = host.parentElement.getBoundingClientRect();
    const px = Math.min(window.devicePixelRatio, 2);
    const w = Math.round(box.width * px);
    const h = Math.round(box.height * px);
    if (sketch.width !== w || sketch.height !== h || !bufA) {
      sketch.resizeCanvas(w, h, true);
      bufA?.remove();
      bufB?.remove();
      [bufA, bufB] = [0, 1].map(() => {
        const g = sketch.createGraphics(w, h);
        g.pixelDensity(1);
        return g;
      });
    }
    drawContained(bufA, from);
    drawContained(bufB, to);
    return new Promise((done) => {
      const beats = makeBeats(settings.length * 1000);
      run = { from, to, settings, beats, onStart, onSwap, done, start: null, seed: Math.floor(Math.random() * 500), swapped: false };
      sketch.loop();
    });
  }

  // End early without swapping the photo.
  const stop = () => { if (run) finish(); };

  return { trigger, stop, get running() { return !!run; } };
}
