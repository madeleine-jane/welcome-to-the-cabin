import { maps, locations, galleryFor } from './locations.js';
import { IMG_W, IMG_H, LABEL_GAP, AMBIENT, AMBIENT_FADE_S, KEYS, PIPS, PIP_SIZES, PIP_FADE_S, PIP_STAGGER_S, ALL_PIPS_BIG, STORY_AFTER, STORY_LABELS, STORY_FOLLOW, NEIGHBORS_URL, ENDING_URL, END_FADE_S, END_BLACK_S, BURNED_HOLD_S, GLITCH, STATIC_SOUND, SHOW_GLITCH_PANEL } from './config.js';
import { createAudio } from './audio.js';
import { buildSlide } from './gallery.js';
import { createGlitch } from './glitch.js';
import { createGlitchPanel } from './glitch-panel.js';
import { gsap } from 'gsap';

const state = {
  screen: 'welcome',   // 'welcome' | 'intro' | 'minimap' | 'gallery' | 'news' | 'end'
  burned: false,
  gallery: null,       // resolved array of photo IDs for the open gallery
  loc: null,           // id of the location whose gallery is open
  index: 0,
  visited: { green: [], burned: [] }, // locations whose gallery was opened and left, per map
  neighbors: false,    // the neighbors' story has been opened
  placement: false,    // debug overlay
  muted: false,
};

const $ = (s) => document.querySelector(s);
const stage = $('#stage');
const layers = { welcome: $('#welcome'), intro: $('#intro'), minimap: $('#minimap'), gallery: $('#gallery'), news: $('#news') };
const welcomeVideo = $('#welcome-video');
const introVideo = $('#intro-video');
const newsVideo = $('#news-video');
const storyBtn = $('#story-btn');
const mapImg = $('#map-img');
const slideHost = $('#slide-host');
const glitch = createGlitch($('#glitch'));
const audio = createAudio(AMBIENT);
const blackout = $('#blackout'); // the fade itself is in style.css
blackout.style.transitionDuration = `${END_FADE_S}s`;

// Start loading fonts and both maps now, so they're ready when the intro ends.
document.fonts.load('206px "west-end-decorate-shadow"');
document.fonts.load('52px "lumios-typewriter-new"');
for (const m of Object.values(maps)) new Image().src = m.image;
for (const p of Object.values(PIPS)) for (const src of Object.values(p)) new Image().src = src;

// ---------- pips (built once; render() positions them) ----------
const sizeOf = (loc) => (ALL_PIPS_BIG ? 'big' : loc.size);
const pipEls = {};
for (const [id, loc] of Object.entries(locations)) {
  const btn = document.createElement('button');
  btn.className = 'loc';
  const size = PIP_SIZES[sizeOf(loc)];
  btn.style.setProperty('--gap', LABEL_GAP);
  btn.style.setProperty('--pip-w', size.w);
  btn.style.setProperty('--pip-h', size.h);
  btn.style.setProperty('--pip-tip', size.tipY);
  btn.innerHTML = `<img class="pip" alt=""><span class="label"></span>`;
  btn.querySelector('.label').textContent = loc.name;
  btn.setAttribute('aria-label', loc.name);
  btn.addEventListener('click', () => openGallery(id));
  btn.addEventListener('mouseenter', () => bouncePip(btn.querySelector('.pip'), size));
  for (const ev of ['mouseenter', 'mouseleave', 'focus', 'blur']) btn.addEventListener(ev, updateCovered);
  $('#pips').append(btn);
  pipEls[id] = btn;
}

// Hop up and bounce back down on the tip. Animates the <img>, never the
// button, so the hit area stays put. yPercent scales with the stage.
// Tuning: hop height (yPercent), stretch (scaleX/Y), landing length (duration).
// The bounces scale with the hop height, so a lower hop = smaller bounces.
function bouncePip(img, size) {
  gsap.killTweensOf(img);
  gsap.set(img, { transformOrigin: `50% ${size.tipY / size.h * 100}%` }); // the pin's tip
  gsap.timeline()
    .to(img, { yPercent: -6, scaleY: 1.03, scaleX: 0.98, duration: 0.16, ease: 'power2.out' })
    .to(img, { yPercent: 0, scaleY: 1, scaleX: 1, duration: 0.5, ease: 'bounce.out' });
}

// While a label shows, fade out any other pip it overlaps (CSS does the fade).
// Same for "burn it down." as it follows the mouse.
// The faded pip still takes the mouse, so moving onto it swaps the two.
function updateCovered() {
  const all = Object.values(pipEls);
  const shown = all.filter((el) => el.matches(':hover, :focus-visible'));
  const rects = shown.map((el) => {
    const label = el.querySelector('.label');
    if (state.burned) return label.getBoundingClientRect(); // visible box
    const range = document.createRange(); // green has no box, so just the text
    range.selectNodeContents(label);
    return range.getBoundingClientRect();
  });
  if (follow.on) rects.push(storyBtn.getBoundingClientRect());
  for (const el of all) {
    const p = el.getBoundingClientRect();
    const hit = (r) => r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top;
    el.classList.toggle('covered', !shown.includes(el) && rects.some(hit));
  }
}

// "burn it down." follows the mouse, so it's all the viewer can click.
let mouse = null; // last known position
const follow = { on: false };

function setFollow(on) {
  if (on === follow.on) return;
  follow.on = on;
  gsap.set(storyBtn, { clearProps: 'transform' });
  storyBtn.classList.toggle('following', on);
  $('#pips').inert = on;
  if (on && mouse) placeFollow(); // appears right at the mouse
}

// Centered on the mouse, but kept inside the stage (the mouse is still over it at the edges).
function placeFollow() {
  const r = stage.getBoundingClientRect();
  const { offsetLeft: left, offsetTop: top, offsetWidth: w, offsetHeight: h } = storyBtn;
  const x = gsap.utils.clamp(0, r.width - w, mouse.x - r.left - w / 2);
  const y = gsap.utils.clamp(0, r.height - h, mouse.y - r.top - h / 2);
  gsap.set(storyBtn, { x: x - left, y: y - top });
  updateCovered();
}

function trackMouse(e) {
  mouse = { x: e.clientX, y: e.clientY };
  if (follow.on) placeFollow();
}
window.addEventListener('mousemove', trackMouse);
window.addEventListener('mousedown', trackMouse);

// Pips appear one at a time, left to right, right after the intro. fromTo()
// hides them immediately, so they never flash before fading in.
function fadeInPips() {
  const x = (id) => locations[id].pos[mode()]?.[0] ?? 0;
  const els = Object.keys(pipEls).filter((id) => locations[id].pos[mode()]).sort((a, b) => x(a) - x(b)).map((id) => pipEls[id]);
  gsap.fromTo(els, { opacity: 0 },
    { opacity: 1, duration: PIP_FADE_S, stagger: PIP_STAGGER_S, ease: 'power1.out', clearProps: 'opacity' });
}

// ---------- helpers ----------
const mode = () => (state.burned ? 'burned' : 'green');
const currentPhoto = () => {
  if (state.screen !== 'gallery') return null;
  return locations[state.loc].photos[state.gallery[state.index]];
};

// ---------- render: everything visible/audible is derived from state ----------
let shownSlide = '';
let readySlide = null; // { key, el }: a slide built ahead by the glitch, so its photo or video carries on

function render() {
  const m = mode();
  stage.dataset.mode = m;
  stage.dataset.screen = state.screen;

  // Layers. The minimap stays visible under the intro and the news clip, so both cut straight to it.
  layers.welcome.hidden = state.screen !== 'welcome';
  layers.intro.hidden = state.screen !== 'intro';
  layers.minimap.hidden = !['intro', 'news', 'minimap', 'end'].includes(state.screen);
  layers.gallery.hidden = state.screen !== 'gallery';
  layers.news.hidden = state.screen !== 'news';
  $('#placement').hidden = !state.placement;

  // Videos
  if (state.screen === 'welcome') welcomeVideo.play().catch(() => {});
  else welcomeVideo.pause();
  if (state.screen === 'intro') {
    introVideo.play().catch(endIntro);
  } else introVideo.pause();
  newsVideo.muted = state.muted; // the only video with its own sound
  if (state.screen === 'news') newsVideo.play().catch(endNews);
  else newsVideo.pause();

  // Map + pips
  const mapSrc = maps[m].image;
  if (mapImg.getAttribute('src') !== mapSrc) mapImg.setAttribute('src', mapSrc);
  for (const [id, loc] of Object.entries(locations)) {
    const el = pipEls[id];
    const p = loc.pos[m];
    el.hidden = !p;
    if (!p) continue;
    const img = el.querySelector('.pip');
    const src = PIPS[m][sizeOf(loc)];
    if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    el.style.left = (p[0] / IMG_W * 100) + '%';
    el.style.top = (p[1] / IMG_H * 100) + '%';
    const [dx, dy] = loc.labelOffset?.[m] ?? [0, 0];
    el.style.setProperty('--dx', dx);
    el.style.setProperty('--dy', dy);
  }

  // Gallery slide (rebuilt only when it changes, so videos don't restart)
  const key = state.screen === 'gallery' ? `${state.loc}/${state.index}` : '';
  if (key !== shownSlide) {
    shownSlide = key;
    slideHost.replaceChildren();
    if (key) {
      const loc = locations[state.loc];
      slideHost.append(readySlide?.key === key ? readySlide.el : buildSlide(loc, currentPhoto(), state.index, state.gallery.length));
    }
  }
  // Burned galleries play themselves: no arrows (or arrow keys), only the "x".
  $('#prev').hidden = state.burned;
  $('#next').hidden = state.burned;
  $('#prev').disabled = state.index === 0;

  // Story button
  const labels = STORY_LABELS[m];
  const step = state.visited[m].length - STORY_AFTER;
  storyBtn.hidden = step < 0;
  const labelIndex = state.burned ? Number(state.neighbors) : Math.min(Math.max(step, 0), labels.length - 1);
  storyBtn.textContent = labels[labelIndex];
  setFollow(STORY_FOLLOW && state.screen === 'minimap' && !state.burned && step >= labels.length - 1);

  // Ambient. Each map's sound carries on over its galleries. The news clip has its own.
  let want = null;
  if (state.screen === 'intro') want = 'green';
  else if (state.screen === 'gallery' || state.screen === 'minimap') want = maps[m].ambient;
  audio.setAmbient(want, state.screen === 'end' ? END_FADE_S : AMBIENT_FADE_S);

  // Mute button: hidden on the welcome page (nothing is playing yet).
  const muteBtn = $('#mute-btn');
  muteBtn.hidden = state.screen === 'welcome';
  muteBtn.setAttribute('aria-pressed', state.muted);
  muteBtn.setAttribute('aria-label', state.muted ? 'Unmute' : 'Mute');
  audio.setMuted(state.muted);

  updateCovered();
}

function toggleMute() {
  state.muted = !state.muted;
  render();
}

// ---------- actions ----------
function enter() {
  if (state.screen !== 'welcome') return;
  document.documentElement.requestFullscreen?.().catch(() => {});
  audio.unlock();
  state.screen = 'intro';
  render();
}

function endIntro() {
  if (state.screen !== 'intro') return;
  state.screen = 'minimap';
  render();
  fadeInPips();
}

// The story button. Green map: news clip. Burned map: the neighbors' story, then the end.
function pressStory() {
  if (state.burned) {
    if (state.neighbors) state.screen = 'end'; // fades to black, then goes to ENDING_URL
    else {
      window.open(NEIGHBORS_URL, '_blank', 'noopener');
      state.neighbors = true;
    }
    return render();
  }
  newsVideo.currentTime = 0;
  state.burned = true; // now, so the burned map is already drawn under the clip when it ends
  state.screen = 'news';
  render();
}

function endNews() {
  if (state.screen !== 'news') return;
  state.screen = 'minimap';
  render();
  fadeInPips();
}

function openGallery(id) {
  if (state.placement) return;
  const gallery = galleryFor(id, state.burned);
  if (!gallery.length) return console.warn(`no photos for ${id}`);
  stopSequence();
  state.loc = id;
  state.gallery = gallery;
  state.index = 0;
  state.screen = 'gallery';
  render();
  if (state.burned) playBurned();
}

function next() {
  if (glitch.running || $('#next').hidden) return;
  if (state.index === state.gallery.length - 1) return closeGallery();
  state.index++;
  render();
}

function prev() {
  if (glitch.running || $('#prev').hidden || state.index === 0) return;
  state.index--;
  render();
}

function closeGallery() {
  stopSequence();
  const seen = state.visited[mode()];
  if (!seen.includes(state.loc)) seen.push(state.loc);
  state.screen = 'minimap';
  state.gallery = null;
  state.loc = null;
  state.index = 0;
  render();
}

// Burned gallery: the green photo holds, then glitches into the burned one.
// Each run gets a number, so leaving partway cancels whatever is still waiting.
let sequence = 0;

function stopSequence() {
  sequence++;
  glitch.stop();
  audio.stopStatic();
  readySlide?.el.querySelector('video')?.pause();
  readySlide = null;
}

async function playBurned() {
  const me = sequence;
  if (state.gallery.length < 2) { state.index = state.gallery.length - 1; return render(); }
  const from = slideHost.querySelector('img, video');
  const key = `${state.loc}/1`;
  const loc = locations[state.loc];
  const el = buildSlide(loc, loc.photos[state.gallery[1]], 1, 2);
  const to = el.querySelector('img, video');
  const swap = () => { readySlide = { key, el }; state.index = 1; render(); };
  try {
    const loaded = to.decode ? to.decode() : new Promise((ok, fail) => { to.oncanplay = ok; to.onerror = fail; });
    loaded.catch(() => {}); // handled below; this stops a warning if the viewer leaves first
    await from.decode?.(); // the hold starts once the green photo is really showing
    await new Promise((done) => setTimeout(done, BURNED_HOLD_S * 1000));
    await loaded;
  } catch {
    if (me === sequence) swap(); // a photo didn't load: skip the effect, don't get stuck
    return;
  }
  if (me !== sequence) return;
  if (to.play) to.play().catch(() => {});
  await glitch.trigger(from, to, GLITCH, {
    onStart: (beats) => audio.playStatic(beats, GLITCH.volume, STATIC_SOUND),
    onSwap: swap,
  });
  if (me !== sequence) to.pause?.(); // left partway through
}

// The g key: replay the burned sequence for the open gallery, or the bear's.
function testGlitch() {
  audio.unlock();
  const id = state.loc ?? 'bear';
  state.burned = true;
  openGallery(id);
}

const glitchPanel = SHOW_GLITCH_PANEL ? createGlitchPanel(GLITCH, testGlitch) : null;

// ---------- wiring ----------
$('#welcome-btn').addEventListener('click', enter);
introVideo.addEventListener('ended', endIntro);
newsVideo.addEventListener('ended', endNews);
storyBtn.addEventListener('click', pressStory);
// replace() drops the cabin from the tab's history, so Back doesn't return to it.
blackout.addEventListener('transitionend', () => {
  setTimeout(() => location.replace(ENDING_URL), END_BLACK_S * 1000);
});
$('#close-btn').addEventListener('click', closeGallery);
$('#mute-btn').addEventListener('click', toggleMute);
$('#next').addEventListener('click', next);
$('#prev').addEventListener('click', prev);

window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || state.screen === 'end') return;
  if (state.screen === 'gallery' && e.key === 'ArrowRight') next();
  else if (state.screen === 'gallery' && e.key === 'ArrowLeft') prev();
  else if (e.key === KEYS.toggleBurned && state.screen === 'minimap') { state.burned = !state.burned; render(); }
  else if (e.key === KEYS.glitch && !e.repeat) testGlitch();
  else if (e.key === KEYS.glitchPanel && glitchPanel) glitchPanel.hidden = !glitchPanel.hidden;
  else if (e.key === KEYS.skip && state.screen === 'intro') endIntro();
  else if (e.key === KEYS.skip && state.screen === 'news') endNews();
  else if (e.key === KEYS.mute && state.screen !== 'welcome') toggleMute();
  else if (e.key === KEYS.placement) { state.placement = !state.placement; updateReadout(); render(); }
});

// ---------- placement mode ----------
let lastXY = null;

function toSource(e) {
  const r = stage.getBoundingClientRect();
  return [
    Math.round((e.clientX - r.left) / r.width * IMG_W),
    Math.round((e.clientY - r.top) / r.height * IMG_H),
  ];
}

function updateReadout(copied) {
  const xy = lastXY ? `[${lastXY[0]}, ${lastXY[1]}]` : '—';
  $('#placement-readout').textContent =
    `placement · ${mode()} map\n${xy}${copied ? '  copied' : ''}\nclick to copy · ${KEYS.placement} to exit`;
}

$('#placement').addEventListener('mousemove', (e) => { lastXY = toSource(e); updateReadout(); });
$('#placement').addEventListener('click', (e) => {
  lastXY = toSource(e);
  const text = `[${lastXY[0]}, ${lastXY[1]}]`;
  console.log(`${mode()}: ${text}`);
  navigator.clipboard?.writeText(text).then(() => updateReadout(true), () => updateReadout());
});

// Dev only: inspect from the browser console, e.g. cabin.state, cabin.audio.tracks
if (import.meta.env.DEV) window.cabin = { state, audio, render, glitch };

render();
