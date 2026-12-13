// All map, location, photo and gallery data.
import { photos as photoFiles } from './photos.js';

export const maps = {
  green:  { image: 'map-green.png',  ambient: 'green' },
  burned: { image: 'map-burned.png', ambient: 'burned' },
};

// A photo is burned if its file name contains any of these; otherwise it's green.
// Burned photos are left out of the green galleries.
const BURNED_NAMES = ['burned', 'paperclips', 'me_staring_at_fire'];
const isBurned = (f) => BURNED_NAMES.some((n) => f.toLowerCase().includes(n));

// A location's photos, from photos.js (npm run photos rebuilds it from location_photos/):
// { 'barn/01_a.jpg': { type: 'image', src: 'photos/barn/01_a.jpg', burned: false }, ... }
const photoSet = (dir) => Object.fromEntries((photoFiles[dir] ?? []).map((f) => [
  `${dir}/${f}`,
  { type: f.endsWith('.mp4') ? 'video' : 'image', src: `photos/${dir}/${encodeURIComponent(f)}`, burned: isBurned(f) },
]));

// pos: pip tip in source px. Leave out a mode to hide the pip there.
// size: 'big' | 'small' (see PIPS in config.js).
// labelOffset (optional): [dx, dy] source px per mode, added to the shared position.
// photos: in viewing order (file-name order).
// pair: [green, burned] files for the burned map's gallery. Chosen by MJ.
export const locations = {
  barn: {
    name: 'the barn',
    size: 'big',
    pos: { green: [277.6, 602.2], burned: [1624.7, 611.9] },
    photos: photoSet('barn'),
    pair: ['0.1_painting_at_barn.jpg', '02_burned_kitchen.jpg'],
  },
  bear: {
    name: 'the bear',
    size: 'small',
    pos: { green: [113.4, 826], burned: [1592.7, 286.9] },
    labelOffset: { green: [30, 0] }, // keep it on screen at the left edge
    photos: photoSet('bear'),
    pair: ['01_bear_green.jpg', '02_bear_burned.jpg'],
  },
  bridge: {
    name: 'the bridge',
    size: 'small',
    pos: { green: [366.3, 684.4], burned: [1508.7, 555.5] },
    photos: photoSet('bridge'),
    pair: ['01_bridge_old.jpg', '02_bridge_burned.jpg'],
  },
  house: {
    name: 'the house',
    size: 'big',
    pos: { green: [475.6, 732.5], burned: [1408.3, 435.7] },
    photos: photoSet('house'),
    pair: ['05_talking_by_fireplace.jpg', '04_me_staring_at_fire.mp4'],
  },
  meadow: {
    name: 'the meadow',
    size: 'small',
    pos: { green: [843.5, 987.3], burned: [788.7, 436.6] },
    photos: photoSet('meadow'),
    pair: ['01_meadow_deer.jpg', '02_hills_burned_detail.jpg'],
  },
  lake: {
    name: 'the lake',
    size: 'big',
    pos: { green: [1256.4, 789], burned: [1076.8, 529.9] },
    photos: photoSet('lake'),
    pair: ['01_lake_lush.jpg', '03_lake_burned.jpg'],
  },
  river: {
    name: 'the river',
    size: 'small',
    pos: { green: [1608.5, 471.4], burned: [567.9, 675.2] },
    photos: photoSet('river'),
    pair: ['01_river_green.jpg', '02_river_burned.jpg'],
  },
  road: {
    name: 'the road',
    size: 'small',
    pos: { green: [359, 408.7], burned: [1788.7, 436.1] },
    labelOffset: { burned: [-70, 0] }, // keep it on screen at the right edge
    photos: photoSet('road'),
    pair: ['01_road_green.jpg', '03_road_burned.jpg'],
  },
};

// The photo IDs a gallery shows, in order. Called once when the gallery opens.
// Green map: every green photo. Burned map: one green photo, then its burned one.
export function galleryFor(id, burned) {
  const { photos, pair } = locations[id];
  const ids = burned ? pair.map((f) => `${id}/${f}`) : Object.keys(photos).filter((p) => !photos[p].burned);
  return ids.filter((p) => photos[p] || console.warn(`missing photo: ${p}`));
}
