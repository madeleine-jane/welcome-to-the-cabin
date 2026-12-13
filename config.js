// Tunables. All sizes are in minimap source pixels (1920×1080).

export const IMG_W = 1920;
export const IMG_H = 1080;

// Pip art per map (green unfilled, burned filled). Small art is the same shape
// at 65% but keeps the 6px outline, so it's a separate file, not a scaled one.
export const PIPS = {
  green:  { big: 'art/pip-green.svg',  small: 'art/pip-green-small.svg' },
  burned: { big: 'art/pip-burned.svg', small: 'art/pip-burned-small.svg' },
};
// Each SVG's viewBox size, and the y of the pin's tip in it.
export const PIP_SIZES = {
  big:   { w: 69.97, h: 103.02, tipY: 99.17 },
  small: { w: 47.74, h: 69.61,  tipY: 65.76 },
};

// Trying out: every pip big, ignoring each location's size. false = big and small.
export const ALL_PIPS_BIG = true;

// After the intro, pips fade in one at a time, left to right.
export const PIP_FADE_S = 0.25;    // each pip's fade
export const PIP_STAGGER_S = 0.094; // time between one pip starting and the next

// Labels sit centered below the pip tip, this far down.
// Per-location overrides live in locations.js (labelOffset).
export const LABEL_GAP = 14;

export const AMBIENT = {
  green: 'audio/meadow.wav', // assets/meadow_sounds.wav
  burned: 'audio/wind.wav',  // assets/wind.wav
};
export const AMBIENT_FADE_S = 0.5; // crossfade time for setAmbient()

// Story button. It appears on a minimap once the viewer has been in this many
// different galleries there, and moves to the next label after each new one.
export const STORY_AFTER = 2;
export const STORY_LABELS = {
  green: ['time to grow up.', "it can't last forever.", 'burn it down.'], // plays the news clip
  burned: ['check on the next door neighbors?', "move on, when you're ready."], // opens NEIGHBORS_URL, then ends the piece
};
// The last green label follows the mouse, and nothing else on the map can be clicked.
export const STORY_FOLLOW = true;
export const NEIGHBORS_URL = 'https://www.denver7.com/news/wildfire/family-members-say-they-believe-couple-died-in-grand-lake-home-when-east-troublesome-fire-roared-through';
// The end: fade to black (picture and sound), stay black, then this page.
export const END_FADE_S = 0.5;
export const END_BLACK_S = 0.5;
export const ENDING_URL = 'https://en.wikipedia.org/wiki/East_Troublesome_Fire';

// Burned galleries: how long the green photo holds before the glitch.
export const BURNED_HOLD_S = 0.75;

// Static glitch between two photos. The rhythm is BEATS in glitch.js; the look is its shader.
// MJ tunes these with the on-page sliders (glitch-panel.js) and sends back the copied line.
export const GLITCH = {
  length: 0.55,   // seconds
  pixel: 9,    // size of one speck of static, in source px
  amount: 0.35,   // how much static: multiplies every beat's noise level
  strips: 24,   // strip count: more = thinner strips
  volume: 0.32, // 0 to 1. Noise is loud: go up in small steps
};
// The glitch's static: hiss, slowed down and muffled. Lower speed = crunchier, lower lowpass = duller.
// gain makes up for the loudness the filter takes away; GLITCH.volume sets the level.
export const STATIC_SOUND = { speed: 0.35, lowpass: 1200, gain: 2.2 };
export const SHOW_GLITCH_PANEL = false; // temporary: the slider panel

// Debug keys
export const KEYS = {
  placement: 'p',    // show cursor position in source pixels; click copies [x, y]
  toggleBurned: 'b', // temporary: flip green/burned, on the minimap only
  glitchPanel: 'c',  // show or hide the glitch sliders
  glitch: 'g',       // test: plays the open gallery's burned sequence (the bear's if none is open)
  skip: 's',         // skip the intro video or the news clip
  mute: 'm',         // same as the mute button
};
