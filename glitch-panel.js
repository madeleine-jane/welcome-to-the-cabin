// Temporary tuning panel for the glitch. Sliders change the live GLITCH settings;
// Copy gives a line to paste into config.js (or hand to Claude).
// Turn it off with SHOW_GLITCH_PANEL in config.js.
const SLIDERS = [
  { key: 'length', name: 'length',       min: 0.2, max: 3,   step: 0.05, unit: 's' },
  { key: 'pixel',  name: 'pixel size',   min: 1,   max: 40,  step: 1,    unit: 'px' },
  { key: 'amount', name: 'static amount', min: 0.2, max: 2,  step: 0.05, unit: '×' },
  { key: 'strips', name: 'strip count',  min: 1,   max: 30,  step: 1,    unit: '' },
  { key: 'volume', name: 'volume',       min: 0,   max: 0.6, step: 0.01, unit: '' },
];
const STORE = 'cabin-glitch';

export function createGlitchPanel(settings, play) {
  const defaults = { ...settings };
  const base = JSON.stringify(defaults);

  // Keep the sliders across reloads, until the defaults in config.js change.
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved?.base === base) for (const { key } of SLIDERS) if (Number.isFinite(saved.now[key])) settings[key] = saved.now[key];
  } catch { /* no storage: just use the defaults */ }

  const panel = document.createElement('div');
  panel.id = 'glitch-panel';
  const rows = SLIDERS.map(({ key, name, min, max, step, unit }) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    const value = document.createElement('output');
    Object.assign(input, { type: 'range', min, max, step });
    label.append(name, input, value);
    panel.append(label);
    input.addEventListener('input', () => { settings[key] = Number(input.value); show(); });
    return () => { input.value = settings[key]; value.textContent = settings[key] + unit; };
  });

  const text = () => `GLITCH = { ${SLIDERS.map(({ key }) => `${key}: ${settings[key]}`).join(', ')} }`;
  const line = document.createElement('code');
  const button = (name, fn) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.addEventListener('click', () => fn(b));
    return b;
  };
  const buttons = document.createElement('div');
  buttons.append(
    button('play (g)', play),
    button('copy settings', async (b) => {
      try {
        await navigator.clipboard.writeText(text());
        b.textContent = 'copied';
      } catch {
        getSelection().selectAllChildren(line); // blocked: select it for Cmd+C
        b.textContent = 'press ⌘C';
      }
      setTimeout(() => { b.textContent = 'copy settings'; }, 1200);
    }),
    button('reset', () => { Object.assign(settings, defaults); show(); }),
  );
  panel.append(buttons, line);

  function show() {
    rows.forEach((update) => update());
    line.textContent = text();
    try { localStorage.setItem(STORE, JSON.stringify({ base, now: settings })); } catch { /* fine */ }
  }

  // Arrow keys on a focused slider move the slider, not the gallery. After a
  // mouse drag the slider lets go of focus, so arrows drive the gallery again.
  panel.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); });
  panel.addEventListener('pointerup', () => setTimeout(() => document.activeElement?.blur()));

  show();
  document.body.append(panel);
  return panel;
}
