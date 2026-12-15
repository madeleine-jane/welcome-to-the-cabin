# Cabin Project — Brief

_Last updated: 2026-12-13 MT_

An interactive photo experience in the browser. A full-screen landscape "minimap" with clickable pips opens photo galleries. Ambient audio plays throughout, and the viewer is pushed from a green version of the world into a burned one.

Owner: MJ. MJ is a software engineer who's comfortable with JS and p5.js and is moving fast. Keep things simple and direct, and iterate in small steps. No frameworks unless there's a clear reason.

---

## Tech decisions (settled)

- **Git**: repo at https://github.com/madeleine-jane/welcome-to-the-cabin.git. Only the code and `public/` are committed. The source media folders (`assets`, `cabin_photos`, `cabin_videos`, `location_photos`, `unused_location_photos`) are in `.gitignore`.
- **Plain HTML/CSS/JS with Vite** (`npm create vite@latest`, vanilla template). Vite is only the dev server with hot reload, not a framework.
- **Runs locally on MJ's laptop** (macOS, MacBook screen is 16:10). **GitHub Pages being set up (2026-12-14):** `.github/workflows/pages.yml` builds with Vite and deploys `dist/` on every push to `main`; `base: './'` in `vite.config.js` keeps asset URLs relative so it works under `/welcome-to-the-cabin/`. MJ decided to make the repo and site **public** (2026-12-14), so every photo in `public/` and in git history is public: keep metadata (GPS) stripped. Site: https://madeleine-jane.github.io/welcome-to-the-cabin/. The Adobe Fonts kit must list `madeleine-jane.github.io`.
- **Custom gallery viewer**, not PhotoSwipe or similar, because galleries mix images, looping videos and distortion overlays.
- **GSAP** (installed) for small animations, e.g. the pip hover bounce (`bouncePip()` in `main.js`). MJ compared it with Motion and chose GSAP. Animate the pip `<img>`, never the `<button>` hit area. CSS transitions are fine where they're enough (labels fade in with CSS).
- **p5.js in instance mode** (installed, 1.11) for live distortion. One persistent instance in `glitch.js`, paused with `noLoop()` and hidden when idle. Its canvas sits over the gallery slide with `pointer-events: none` and is **opaque**: it draws both photos through a WebGL shader, so it can cut between them and make them slip.
- Visual distortion and video work also happens in Premiere and After Effects. Pre-rendered effects are just `type: 'video'` gallery items.

---

## Terminology (use these names in code and conversation)

The two modes are **green** and **burned** (formerly "normal/light" and "dark"). Use green/burned everywhere: mode, minimaps, ambient tracks, state, file names.

- **Welcome page**: the **welcome video** (`click_to_enter.mp4`, 1920×1080, 5.2s) loops full-stage behind one button, the **welcome button**. It reads **"welcome to..."** (design below). The video is `muted autoplay loop playsinline`. Muted autoplay needs no click in Chrome, Safari or Firefox, so it starts as soon as the page loads. It stops when the intro starts. Clicking the button requests fullscreen, starts the intro video, and starts green ambient audio. That click is also what unlocks audio in the browser.
- **Welcome button design** (reference: `cabin photos/SVG/intro_board.svg`, don't pull assets from it): white Lumios Typewriter New text, **52px, the same size as the map labels (MJ: all text is this size, except the map title; was 64px)**, inside a rounded-rectangle outline: white 5px stroke, corner radius 42px, no fill, all in 1080px source units scaled with the stage. Size the pill with padding around the text, not a fixed width (the reference pill was about 372×114px for "welcome...", and the longer text needs a wider pill). Text centered in the pill. Sits in the **bottom-right corner, 96px from the right and bottom edges** (MJ's placement was approximate, about 133px right / 98px bottom; equal margins chosen). Cursor pointer. Hover: a subtle fill such as `rgba(255,255,255,.12)` (Claude's suggestion; MJ can change it).
- **Intro video**: plays full screen with no audio of its own. Its final frame matches the green minimap photo exactly.
- **Green minimap**: full-screen photo with pips. Green ambient audio plays.
- **Burned minimap**: a different photo, with pips at **different coordinates**. Burned ambient audio plays. Same pip and label art and the same behavior as the green minimap.
- **Map title**: the title text shown on the minimaps, rendered as HTML text (it was burned into the minimap images; MJ is re-exporting the images without it). Font **West End Decorate Shadow** from the same Adobe Fonts kit (`font-family: "west-end-decorate-shadow"; font-weight: 400`), **206px** at 1080px source size, white fill, `#434343` stroke. Text **"The Cabin"**, stroke **3px**, anchored at **x 492.5, y 303.8** (Illustrator point-text anchor: left edge and baseline, in 1920×1080 source px; matches the burned-in title in the current PNGs). **Identical on both minimaps.** Render it as an inline `<svg viewBox="0 0 1920 1080">` over the stage with `<text x="492.5" y="303.8">`, which positions by baseline exactly like Illustrator and scales with the stage. Illustrator centers the stroke on the outline, which is SVG's default; match that unless MJ prefers the stroke outside the letters (`paint-order: stroke`). **The intro keeps its burned-in title** (`green_cabin_intro_titled.mp4`). At the cut to the minimap, the drawn title replaces the video's title; the two may differ by a pixel or so, and MJ accepts that slight flicker. Check the cut by eye. Load the font during the welcome page (`document.fonts.load('206px "west-end-decorate-shadow"')`) so it is ready before the intro ends; otherwise the title flashes in a fallback font.

- **Pip**: a map-pin SVG whose **tip** sits on a location's XY coordinate. On hover, the location's **label** appears below the pip and **the pip stays visible**. Clicking opens that location's photo gallery. **Green map: unfilled pip** (`assets/svg/unfilled_pip.svg`, white 6px outline, no fill, 69.97×103.02, tip y 99.17). **Burned map: filled pip** (`assets/svg/filled_pip.svg`, `#606060` fill, white 6px outline, 69.97×103.02, tip y 99.17; same shape and size as the unfilled pip). **Two sizes, the same on both maps:** big (barn, house, lake) and small (bear, bridge, meadow, river, road). Small is 65% of big with the same 6px outline, so it has its own art (`public/art/pip-*-small.svg`, 47.74×69.61, tip y 65.76). See `PIPS` and `PIP_SIZES` in `config.js`. **MJ is trying all pips big:** `ALL_PIPS_BIG` in `config.js` (currently true) overrides the sizes.
- **Label**: HTML text, not an image. Font **Lumios Typewriter New** (Adobe Fonts kit: `<link rel="stylesheet" href="https://use.typekit.net/voc4ffa.css">` in `index.html`, which also holds the map title font, CSS `font-family: "lumios-typewriter-new", monospace; font-weight: 400`; needs internet; replaced ClickClack), white, **52px** at the 1080px source size (scaled with the stage), lowercase, e.g. "the lake". On the burned minimap the label sits on a `#606060` box (the filled pip's grey) with rounded corners (10px). Labels use **one shared offset** below the pip tip (in `config.js`). A location can set an optional per-label offset override; MJ will adjust some by eye. Labels are **display-only**: only the pip responds to the mouse, because some labels cover neighboring pips. While a label shows, any pip it overlaps fades out, and fades back in as the label goes (`updateCovered()`).
- **Photo gallery**: an ordered sequence of photos and looping videos for one location, navigated with on-screen left/right arrows or the arrow keys.
- **Distortion**: a static glitch that **turns one photo into another**. MJ wants it **harsh and jumpy, not smooth**: a run of beats (`BEATS` in `glitch.js`) that snap in and hold with no easing, cutting between clean photo, strips of static, vertical slips and solid static. **Pure black and white static only: no color effects** (color split, torn strips and blocks were tried and removed). Beat lengths and patterns are randomized each run. `glitch.trigger(from, to, settings, { onStart, onSwap })`. **Sound:** a burst of generated static only (no beeps or buzz), cut hard on the same beats (`audio.playStatic()`), obeys mute. **One static sound for every burned gallery** (`STATIC_SOUND` in `config.js`): slowed, muffled hiss. MJ picked it from eight per-gallery sounds that were tried and dropped. **Settings:** `GLITCH` in `config.js` (length, static pixel size, static amount, strip count, volume). MJ tunes them with an on-page slider panel (`glitch-panel.js`, off for now: `SHOW_GLITCH_PANEL`) and pastes back a `GLITCH = { ... }` line; put those values in `config.js`. The current values are MJ's picks (2026-12-13). **Used in every burned gallery** (see Gallery). No fast full-screen light/dark strobing (seizure risk).
- **Burned mode**: a flag, independent of which screen is showing.

---

## Behavior spec

### Flow (refactored 2026-12-13)
`welcome → intro → green minimap ⇄ green galleries → story button → news clip → burned minimap ⇄ burned galleries → story button (neighbors' story, then the end) → fade to black → Wikipedia page`

There is no random flipping and no way back to green; reloading the page starts over. Backup from before the refactor: `../cabin_project_backup_2026-12-13_1553`.

- **Story button**: looks and sits exactly like the welcome button (shared `.pill` class), except that on the burned minimap it's filled `#606060` like the burned pips. It appears on a minimap after the viewer has left **2 different** galleries there, by the "x" or by reaching the end. Reopening a gallery doesn't count. Each new gallery after that moves to the next label, and the last label stays. Clickable from the start. Labels, count and link are in `config.js` (`STORY_LABELS`, `STORY_AFTER`, `NEIGHBORS_URL`, `ENDING_URL`).
  - **On the green map** the button sits in the bottom-right corner, 28px from the bottom instead of 96 so the white road doesn't run through it (the lower spot is Claude's choice). Growing text in the bottom-left corner was tried and dropped.
  - **"burn it down." follows the mouse**, and nothing else can be clicked: the pips are `inert` but still visible (one fades out while the button is over it), and the button covers the mute button (the `m` key still works). It appears right at the mouse (a glide from its corner was tried and dropped). `STORY_FOLLOW` in `config.js`, `setFollow()` in `main.js`.
  - Green: "time to grow up." → "it can't last forever." → "burn it down." Plays the **news clip** (`public/news.mp4`, 29.4s, **with its own sound**, obeys mute), then cuts from black straight to the burned minimap, which doesn't fade in (it's already drawn under the clip). The pips fade in as after the intro.
  - `public/news.mp4` is `cabin_videos/newsclip.mp4` trimmed to 00:00-29:09 (MJ's cut; frame 879 included, just before the clip dissolves into its next shot), with a fade in from black (0.7s) and out to black (0.9s) on picture and sound, like MJ's Premiere fades. `newsclip_trimmed.mp4` is not used: its audio is silent. To rebuild:
    `ffmpeg -i newsclip.mp4 -vf "fade=t=in:s=0:n=21,fade=t=out:s=853:n=26" -af "afade=t=in:d=0.7,afade=t=out:st=28.46:d=0.9,atrim=end=29.3627" -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -frames:v 880 -c:a aac -b:a 192k -movflags +faststart news.mp4`
  - Burned, two steps (`state.neighbors`): **"check on the next door neighbors?"** opens the Denver7 story in a new tab (`NEIGHBORS_URL`). The button then says **"move on, when you're ready."**, which fades the whole page and the wind to black over 0.5s (`END_FADE_S`, `#blackout`, screen `'end'`), holds black for 0.5s (`END_BLACK_S`), then loads the Wikipedia page on the East Troublesome Fire in the cabin's own tab (`ENDING_URL`). Back doesn't return to the cabin. Closing the tab was tried and dropped.
- When the intro video ends, the minimap appears with no visible change. Either keep the paused final frame or swap to the still underneath. The still should be extracted from the *encoded* video so the colors match:
  `ffmpeg -sseof -1 -i intro.mp4 -update 1 -q:v 1 map-green.jpg`
- Right after the intro, the pips **fade in one at a time, left to right** (`fadeInPips()`; `PIP_FADE_S` / `PIP_STAGGER_S` in `config.js`). Only then: returning from a gallery or switching maps shows them all at once.
- The intro only plays at the start in green mode.

### Gallery
- An **"x"** (top right) leaves at any time. Left arrow on the first photo does nothing. Right arrow past the last photo returns to the minimap.
- **Green map: every green photo** of the location in file-name order, no burned ones. A photo is burned if its file name contains a `BURNED_NAMES` entry in `locations.js` (`burned`, `paperclips`, `me_staring_at_fire`).
- **Burned map: a pair.** One green photo for 0.75 seconds (`BURNED_HOLD_S`), the glitch, then the burned photo, which stays until the "x". No arrows or arrow keys in burned galleries, only the "x". Plays again on every opening. `playBurned()` in `main.js`.
- The pairs are `pair` in `locations.js`, **all confirmed by MJ (2026-12-13)**: barn `0.1_painting_at_barn` → `02_burned_kitchen`; bear `01_bear_green` → `02_bear_burned`; bridge `01_bridge_old` → `02_bridge_burned`; house `05_talking_by_fireplace` → `04_me_staring_at_fire` (video); lake `01_lake_lush` → `03_lake_burned`; meadow `01_meadow_deer` → `02_hills_burned_detail`; river `01_river_green` → `02_river_burned`; road `01_road_green` → `03_road_burned`.
- The list is **built when the gallery opens** (`galleryFor()` in `locations.js`) and stays fixed while it's open.
- Gallery videos are **muted, looping, autoplay, playsinline**. Play on show, pause on leave.
- Arrows are **plain placeholders** for now (MJ will draw art later).
- Photos with no `src` render a shared placeholder image, with the location name and slide number written on top.

### Audio
- Two looping tracks: **green ambient** (`assets/meadow_sounds.wav`, 3:00, copied to `public/audio/meadow.wav`) and **burned ambient** (`assets/wind.wav`, 1:04, copied to `public/audio/wind.wav`). Kept as WAV: MP3 encoding adds a small silence at each end, which leaves a gap every time a loop repeats.
- Green ambient starts **when the intro video starts** and keeps looping into the green minimap.
- **Gallery sound.** Each map's ambient carries on over its galleries: meadow in green, wind in burned, with the glitch static on top. News clip: only its own sound.
- Burned ambient plays on the burned minimap and in its galleries.
- Work out the track from state in `render()`, never set it ad hoc:
  ```js
  let want = null;
  if (screen === 'intro') want = 'green';
  else if (screen === 'gallery' || screen === 'minimap') want = maps[mode()].ambient;
  ```
- One audio controller, with `setAmbient('green' | 'burned')` crossfading the volume.
- **Mute button**: small white speaker icon in the bottom-right corner of the stage (28px in from the edges, 56px, in source units), on every screen except the welcome page. The `m` key does the same. Muting silences the tracks without stopping them (`state.muted`, applied in `render()`).

### Fullscreen
- The welcome button calls `requestFullscreen()` on click.

### Placement mode
- Toggle with a key. It shows the mouse position **in minimap source-image pixel coordinates**, not screen pixels, for both the green and burned map. MJ will read off coordinates and send a list, and they get hardcoded into the data file.

---

## Architecture

### Stage (positioning)
Everything sits inside a fixed-aspect-ratio `#stage` sized to "contain" the viewport (letterboxed, nothing cropped). Pips are positioned in **percent of the stage**, converted from source-image pixel coords:
```css
#stage { position: relative; aspect-ratio: 16 / 9; /* match the video */
         width: min(100vw, 100vh * 16 / 9); margin: auto; }
.pip   { position: absolute; transform: translate(-50%, -50%); }
```
```js
el.style.left = (x / IMG_W * 100) + '%';
el.style.top  = (y / IMG_H * 100) + '%';
```
Asset sizes (`w`) are also given in source-image pixels and converted to percent, so the art scales with the map. Checked 2026-11-27: the intro video and both minimaps are all **1920×1080 (16:9)**, so one IMG_W/IMG_H works for everything.

### Hover (avoid flicker)
Each location is one `<button>` the size of its pip. The pip `<img>` and the label have `pointer-events: none`, and `:hover` on the button shows the label (on top, via `z-index`). The label must not catch the mouse: some labels cover a neighbor's pip.

### State
```js
const state = {
  screen: 'welcome', // 'welcome' | 'intro' | 'minimap' | 'gallery' | 'news' | 'end'
  burned: false,
  gallery: null,     // resolved array of photo IDs for the open gallery
  loc: null,         // id of the location whose gallery is open
  index: 0,
  visited: { green: [], burned: [] }, // galleries left, per map; drives the story button

};
```
A single `render()` derives **everything** from state: visible layer, map image, pip positions, ambient track, distortion on/off. Nothing else swaps images or plays sound.

### Data (sketch)
```js
export const maps = {
  green:  { image: 'map-green.jpg', ambient: 'green', w: 0, h: 0 },
  burned: { image: 'map-burned.jpg',   ambient: 'burned',  w: 0, h: 0 },
};

export const locations = {
  boathouse: {
    pos: { green: [1820, 940], burned: [1610, 1200] }, // leave out a mode to hide the pip there
    pip:   { src: 'art/pip-boathouse.png',   w: 80 },
    label: { src: 'art/label-boathouse.png', w: 320 }, // centered on same point as the pip
    photos: {
      'bh-01': { type: 'image' },                                    // no src = placeholder
      'bh-02': { type: 'video', src: 'photos/bh-02.mp4' },
      'bh-03': { type: 'image', src: 'photos/bh-03.jpg', ambient: 'burned' },
      'bh-04': { type: 'image', src: 'photos/bh-04.jpg', distortion: 'glitch' },
    },
  },
};

export const galleries = {
  boathouse: (state) => ['bh-01', 'bh-02', 'bh-03', 'bh-04'],
};
```

### Suggested file layout
```
index.html
main.js          state + render
gallery.js
audio.js
locations.js     all location/photo/gallery data
config.js        story button, glitch settings and other tunables
style.css
public/
  enter.mp4  intro.mp4  map-green.png  map-burned.png  placeholder.jpg   (videos copied with audio stripped)
  art/pip.svg  photos/  audio/green.mp3  audio/burned.mp3 (audio not provided yet)
```
Run with `npm run dev` (Vite on port 5173). Debug keys: `p` placement mode (click copies `[x, y]`), `b` toggle green/burned, `g` replays the open gallery's burned sequence (the bear's if none is open; switches to burned), `c` show/hide the glitch sliders when they're on. `s` skips the video that's playing (intro or news clip).

---

## Assets

MJ is providing: intro video, green minimap, burned minimap, pip art, a placeholder photo, green and burned ambient audio.

### Received in `assets/` (source; copy into `public/` with clean names, don't modify)
- `cabin_videos/click_to_enter.mp4`: the welcome-page loop, remuxed from MJ's `.mov` to match the intro (1920×1080 H.264, 29.97 fps). Its audio track is not used.
- `green_cabin_intro_titled.mp4`: **the intro in use** (copied to `public/intro.mp4`), with its fade-in. 1920×1080 H.264, 7.4s. MJ tried `green_cabin_intro_no_fadein.mp4` (6.4s, no fade-in) and went back to this one. It has an AAC track, so play it `muted`. Not pixel-identical to the untitled `green_minimap.png` (about 40 dB PSNR, from export compression), so check the cut by eye.
- `green_minimap.png`, `burned_minimap.png`: 1920×1080 backgrounds.
- `svg/unfilled_pip.svg` (green map) and `svg/filled_pip.svg` (burned map): copied to `public/art/pip-green.svg` and `pip-burned.svg`. Anchor each at its tip, not its center. `minimap_pip.svg` (the original gold pin) is no longer used.
- `minimaps.svg`: **outdated** (see `cabin_photos/minimaps.svg` below), reference only. Two artboards (green at x=0, burned at x=2132.05). Shows where MJ placed the pips and labels. Don't pull assets from it.

### Locations, pip coordinates and photos
Pip tips in source px, read from `cabin_photos/minimaps.svg` (green artboard at x=0, burned at x=2132.05). It replaces `assets/minimaps.svg`. From its burned artboard, take **only pip positions**; ignore its styling.

| location | size | green | burned |
|---|---|---|---|
| the barn   | big   | 277.6, 602.2 | 1624.7, 611.9 |
| the bear   | small | 113.4, 826   | 1592.7, 286.9 |
| the bridge | small | 366.3, 684.4 | 1508.7, 555.5 |
| the house  | big   | 475.6, 732.5 | 1408.3, 435.7 |
| the meadow | small | 843.5, 987.3 | 788.7, 436.6 |
| the lake   | big   | 1256.4, 789  | 1076.8, 529.9 |
| the river  | small | 1608.5, 471.4 | 567.9, 675.2 |
| the road   | small | 359, 408.7   | 1788.7, 436.1 |



Don't copy the reference label positions; use the shared offset. Overrides so far, to stay on screen: the bear on green, the road on burned.

**Gallery photos** come from `location_photos/<location>/` (source, don't modify), shown in file-name order. Photos MJ took out are in `unused_location_photos/`, next to it. After any change there, run **`npm run photos`** (`scripts/photos.mjs`): it updates the copies in `public/photos/` (auto-rotated, fit within 2880×1800; videos without audio), deletes copies whose original is gone, and rewrites `photos.js`, which `locations.js` reads. `public/photos/` and `photos.js` are generated: don't edit them.

This folder already contains `cabin_photos/`: MJ's source photos, a phone video and a .zip. Treat it as source material. **Do not rename, move or delete anything in it.** Copy what's needed into `public/` with clean file names. Some files appear to be duplicates, e.g. `PXL_20201119_195352011.jpg` and `... (1).jpg` have the same size. Ask before assuming which photos belong to which location.

---

## Open questions (ask MJ before building the parts they affect)

1. **Escape always exits fullscreen**, and browsers don't let a page block that. Proposed fix: a small button or key to re-enter fullscreen. Confirm?
2. Dropped: random flipping was removed.
3. Dropped, same reason.
4. Dropped, same reason.
5. Answered: see Gallery sound.
6. Answered: the glitch plays in every burned gallery.
7. Answered: the photo pairs are confirmed (see Gallery).

---

## First build step (done 2026-11-27)
Welcome page → intro video → green minimap, plus placement mode and one location with placeholder photos. Also a temporary debug key to toggle burned mode, so both minimaps and both soundtracks can be checked before the random switching is wired up.
