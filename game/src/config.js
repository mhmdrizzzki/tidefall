// config.js — every tuning number, colour and content table of Tidefall in one place: the field the
// game is drawn in, the palette and font, the two tables that make the bay different at different
// spots and hours, and the gear sold at the Dock Shack. The systems elsewhere read these; nothing
// here draws or decides a rule by itself, so a designer can retune the whole game from this file.

/** The fixed logical play area; the canvas letterboxes into it, so a screenshot is always the same frame. */
export const FIELD = { width: 1280, height: 720 };

/** y of the waterline: sky above it, the bay below. */
export const HORIZON = 300;

export const PALETTE = {
  ink: '#08171d',
  deepInk: '#041014',
  text: '#eaf4f5',
  dim: '#9db7bd',
  faint: 'rgba(233,243,244,0.32)',
  panel: 'rgba(9,26,32,0.88)',
  panelSolid: '#0a1d23',
  panelEdge: '#274d57',
  gold: '#f4c95d',
  green: '#84d69a',
  amber: '#e0a24a',
  red: '#e2695a',
  blue: '#6fc2da',
  rodWood: '#6d4a2e',
  rodWrap: '#c9b28a',
  hank: 'rgba(238,247,248,0.72)',
  hankTaut: '#ffe6a8',
  hankDanger: '#f0876f',
};

/**
 * The type family carries the mood: a warm slab for headings, a clean sans for the rest. Both are
 * named by family only, so the game loads no font file over the network.
 */
export const FONT = {
  family: "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif",
  ui: "'Trebuchet MS', 'Segoe UI', system-ui, -apple-system, sans-serif",
  mono: "'Consolas', 'DejaVu Sans Mono', monospace",
};

/**
 * The rules a player feels but never reads: how long a cast charges, how long a bite takes to come,
 * the window to set the hook, and the tension band the line survives in. Times are seconds.
 */
export const RULES = {
  castsPerDay: 12,
  chargeSeconds: 1.15,
  hookWindowSeconds: 1.15,
  biteMinSeconds: 1.2,
  biteMaxSeconds: 6.0,
  tensionBandLow: 0.28,
  tensionBandHigh: 0.76,
  tensionSnap: 1.0,
  // How fast tension moves: the fish's pull is scaled by these, and the line's strength divides it.
  tensionPull: 0.42,      // the share of a fish's run the line feels each second
  restPullFactor: 0.22,   // how much a resting fish still pulls
  tensionReel: 0.30,      // tension a second added by reeling
  tensionRelax: 0.90,     // tension a second shed by a hand off the reel
  reelProgressPerSec: 0.42,
  fightEscapePerSec: 0.05,
  slackGraceSeconds: 1.6,
  dayEndBanner: 3.4,
};

/** The spots along the shore: where you stand changes the reach of a cast and which fish are near. */
export const SPOTS = [
  {
    id: 'pier',
    name: 'The Old Pier',
    blurb: 'Planks over the shallows — easy water, small fish.',
    depth: 0.85,
    reachMul: 1.0,
    biteMul: 1.15,
    reelMul: 1.0,
  },
  {
    id: 'reeds',
    name: 'Reed Bank',
    blurb: 'Weed and cover — shy fish with quick, sharp bites.',
    depth: 1.0,
    reachMul: 0.95,
    biteMul: 0.9,
    reelMul: 0.85,
  },
  {
    id: 'shelf',
    name: 'Sundown Shelf',
    blurb: 'The drop-off — the big ones patrol the dark.',
    depth: 1.35,
    reachMul: 1.28,
    biteMul: 0.8,
    reelMul: 1.2,
  },
];

/** The day, dawn to dusk: the sky, the light on the water, and how eagerly fish feed in each hour. */
export const HOURS = [
  {
    id: 'dawn',
    name: 'Dawn',
    skyTop: '#1c2a44',
    skyMid: '#4a4a6a',
    skyBottom: '#8a5f66',
    sun: { x: 0.2, y: 0.66, r: 34, color: '#f6b27a' },
    light: 0.62,
    waterTop: '#28505c',
    waterBottom: '#0d2b36',
    tint: '#203d4d',
    biteMul: 1.15,
  },
  {
    id: 'morning',
    name: 'Morning',
    skyTop: '#3f7fa0',
    skyMid: '#8dbccb',
    skyBottom: '#cfe6e8',
    sun: { x: 0.44, y: 0.34, r: 30, color: '#ffe9b0' },
    light: 0.9,
    waterTop: '#2f7889',
    waterBottom: '#0f3a48',
    tint: '#2b6675',
    biteMul: 1.0,
  },
  {
    id: 'noon',
    name: 'Noon',
    skyTop: '#5aa2c4',
    skyMid: '#a9d6e0',
    skyBottom: '#e2f0f1',
    sun: { x: 0.62, y: 0.18, r: 32, color: '#fff4cf' },
    light: 1.0,
    waterTop: '#3c93a6',
    waterBottom: '#12495a',
    tint: '#357f93',
    biteMul: 0.78,
  },
  {
    id: 'dusk',
    name: 'Dusk',
    skyTop: '#252a4a',
    skyMid: '#6b4a66',
    skyBottom: '#c8704a',
    sun: { x: 0.82, y: 0.64, r: 38, color: '#ff9a5c' },
    light: 0.58,
    waterTop: '#2b4a63',
    waterBottom: '#0c2431',
    tint: '#2c4763',
    biteMul: 1.3,
  },
];

/** The rods: a longer, springier rod shoulders a heavier cast and reaches further out. */
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', reach: 0.72, power: 1.0, price: 0, blurb: 'A cane pole off the dock. It knows the shallows.' },
  { id: 'glass', name: 'Fibre Rod', reach: 0.88, power: 1.08, price: 60, blurb: 'Springy glass that throws a cast out past the reeds.' },
  { id: 'carbon', name: 'Carbon Rod', reach: 1.0, power: 1.18, price: 170, blurb: 'Stiff and light; it reaches the far edge of the shelf.' },
];

/** The reels: a faster reel wins ground quicker but a forgiving drag spares the line. */
export const REELS = [
  { id: 'knuckle', name: 'Knuckle Reel', reelMul: 1.0, forgive: 0.0, price: 0, blurb: 'Bare fingers on the spool. Slow, and it bites back.' },
  { id: 'spinner', name: 'Spinner Reel', reelMul: 1.22, forgive: 0.05, price: 70, blurb: 'A steady retrieve and a drag that gives a little.' },
  { id: 'lever', name: 'Lever Drag', reelMul: 1.45, forgive: 0.1, price: 190, blurb: 'A smooth lever drag; it wins ground and holds a run.' },
];

/** The lines: a heavier line survives more tension before it parts. */
export const LINES = [
  { id: 'mono4', name: '4 lb Mono', strength: 1.0, price: 0, blurb: 'Light and clear; a heavy fish will find its limit.' },
  { id: 'braid10', name: '10 lb Braid', strength: 1.28, price: 80, blurb: 'No stretch; it takes the shock of a run.' },
  { id: 'fluoro20', name: '20 lb Fluoro', strength: 1.62, price: 210, blurb: 'Sinking and tough; it lands the ones that break a rod.' },
];

/** The baits: what is on the hook decides what comes to look at it. */
export const BAITS = [
  { id: 'worm', name: 'Garden Worm', targets: ['bottom', 'broad'], price: 0, blurb: 'Sits on the bottom; the bottom-feeders find it.' },
  { id: 'lure', name: 'Feather Lure', targets: ['predator', 'broad'], price: 45, blurb: 'Flashing and moving; the hunters chase it.' },
  { id: 'fly', name: 'Sedge Fly', targets: ['surface'], price: 90, blurb: 'Floats the film; only the surface feeders rise.' },
];

/** The starting kit and purse: an entry begins on the pier at dawn with the plainest gear. */
export const START = { money: 0, rod: 'bamboo', reel: 'knuckle', line: 'mono4', bait: 'worm', spot: 'pier' };

/** Looking a shop or a rod up by id, so the modules do not repeat the tables. */
export function byId(list, id) {
  return list.find((item) => item.id === id) ?? list[0];
}

export const ROD_BY_ID = Object.fromEntries(RODS.map((r) => [r.id, r]));
export const REEL_BY_ID = Object.fromEntries(REELS.map((r) => [r.id, r]));
export const LINE_BY_ID = Object.fromEntries(LINES.map((l) => [l.id, l]));
export const BAIT_BY_ID = Object.fromEntries(BAITS.map((b) => [b.id, b]));
export const SPOT_BY_ID = Object.fromEntries(SPOTS.map((s) => [s.id, s]));
