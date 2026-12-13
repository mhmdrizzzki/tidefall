// fish.js — the bay's fish: their names, shapes, colours, weights, the hours and spots they feed in and
// the bait that brings them. It also rolls a bite (which species takes the hook, at what weight) and
// turns a species into the one fight the player reads. Nothing here draws to the canvas.

import { BAIT_BY_ID } from './config.js';
import { intBetween, range, toTenth, weighted } from './rng.js';

/**
 * Every species, each with the mouths it feeds with (`baits`), where (`spots`) and when (`hours`) it is
 * near, its weight range in kg, its price per kg, and `strength` — how hard it fights, which the fight
 * reads as pull. `shape` and `colors` are how render.js draws it, so a species looks itself everywhere.
 */
export const SPECIES = [
  {
    id: 'silver_minnow',
    name: 'Silver Minnow',
    shape: 'minnow',
    colors: { top: '#8fb3be', mid: '#cfe0e4', belly: '#f2f6f4', fin: '#a9c4cd' },
    wMin: 0.08, wMax: 0.4, perKg: 9, strength: 0.5, speed: 1.6,
    spots: ['pier', 'reeds'], hours: ['dawn', 'morning', 'noon', 'dusk'], baits: ['worm', 'lure', 'fly'],
    rarity: 1.5, note: 'Quick and everywhere; the first fish most anglers meet.',
  },
  {
    id: 'copper_perch',
    name: 'Copper Perch',
    shape: 'perch',
    colors: { top: '#6b4a2a', mid: '#c08a4c', belly: '#e8d3a6', fin: '#8a5f33' },
    wMin: 0.25, wMax: 1.1, perKg: 13, strength: 0.9, speed: 1.05,
    spots: ['pier', 'reeds'], hours: ['dawn', 'morning', 'noon', 'dusk'], baits: ['worm', 'lure'],
    rarity: 1.25, note: 'Striped and willing; it bites through the middle of the day.',
  },
  {
    id: 'sunfin_bream',
    name: 'Sunfin Bream',
    shape: 'perch',
    colors: { top: '#5c6f7a', mid: '#9fb0a6', belly: '#efe6cf', fin: '#c9a24e' },
    wMin: 0.6, wMax: 2.2, perKg: 10, strength: 0.95, speed: 0.8,
    spots: ['pier'], hours: ['morning', 'noon'], baits: ['worm', 'fly'],
    rarity: 0.95, note: 'A deep-bodied grazer with a golden belly; it turns broadside when hooked.',
  },
  {
    id: 'reed_carp',
    name: 'Reed Carp',
    shape: 'carp',
    colors: { top: '#4a5c33', mid: '#8a9a55', belly: '#e3dcb0', fin: '#6f7a3c' },
    wMin: 1.5, wMax: 6, perKg: 7, strength: 1.45, speed: 0.6,
    spots: ['reeds', 'pier'], hours: ['dawn', 'morning'], baits: ['worm'],
    rarity: 1.0, note: 'A heavy bottom-feeder; it runs slow and pulls like a sack of wet rope.',
  },
  {
    id: 'duskmouth_bass',
    name: 'Duskmouth Bass',
    shape: 'bass',
    colors: { top: '#2f4a44', mid: '#5b7a63', belly: '#d5dfbd', fin: '#374f45' },
    wMin: 1.2, wMax: 5.5, perKg: 15, strength: 1.65, speed: 1.35,
    spots: ['reeds', 'shelf'], hours: ['dawn', 'dusk'], baits: ['lure'],
    rarity: 0.9, note: 'A hunter of the low light; it strikes a moving lure and fights with the current.',
  },
  {
    id: 'moonfin_trout',
    name: 'Moonfin Trout',
    shape: 'trout',
    colors: { top: '#3e5a63', mid: '#8fb0b6', belly: '#eef4f0', fin: '#6d94a0' },
    wMin: 0.8, wMax: 4, perKg: 17, strength: 1.45, speed: 1.25,
    spots: ['reeds', 'shelf'], hours: ['dawn', 'morning'], baits: ['fly', 'lure'],
    rarity: 0.72, note: 'Spotted and bright; it rises to a fly and leaps when it feels the hook.',
  },
  {
    id: 'amber_pike',
    name: 'Amber Pike',
    shape: 'pike',
    colors: { top: '#4c5a2e', mid: '#9aa24f', belly: '#e6e0a8', fin: '#7a7e39' },
    wMin: 2.5, wMax: 9, perKg: 14, strength: 1.95, speed: 1.4,
    spots: ['reeds', 'shelf'], hours: ['dawn', 'dusk'], baits: ['lure'],
    rarity: 0.5, note: 'Long, toothy and fast; it darts for the weeds and shakes the rod.',
  },
  {
    id: 'ironbarb_catfish',
    name: 'Ironbarb Catfish',
    shape: 'catfish',
    colors: { top: '#39424a', mid: '#5f6a70', belly: '#cfd6cf', fin: '#4a545c' },
    wMin: 3, wMax: 14, perKg: 9, strength: 2.05, speed: 0.5,
    spots: ['shelf', 'reeds'], hours: ['dawn', 'dusk'], baits: ['worm'],
    rarity: 0.48, note: 'Whiskered and patient; it leans on the line and does not tire quickly.',
  },
  {
    id: 'glassscale_eel',
    name: 'Glassscale Eel',
    shape: 'eel',
    colors: { top: '#243a3f', mid: '#4f6f6a', belly: '#cfe0d8', fin: '#375152' },
    wMin: 1.5, wMax: 6, perKg: 16, strength: 1.75, speed: 0.95,
    spots: ['reeds', 'shelf'], hours: ['noon', 'dusk'], baits: ['worm', 'lure'],
    rarity: 0.42, note: 'Sinuous and slick; it twists the line into knots if you slack it.',
  },
  {
    id: 'sunhorn_sturgeon',
    name: 'Sunhorn Sturgeon',
    shape: 'sturgeon',
    colors: { top: '#5b5340', mid: '#8c8163', belly: '#e5ddc4', fin: '#6f664d' },
    wMin: 8, wMax: 40, perKg: 10, strength: 2.7, speed: 0.7,
    spots: ['shelf'], hours: ['dawn', 'dusk'], baits: ['worm', 'lure'],
    rarity: 0.16, note: 'Armoured and ancient; the trophy of the shelf, and it will test any line.',
  },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

/** The most a species may weigh depends on the line you dare to fish: heavier line survives a bigger fish. */
export function speciesById(id) {
  return SPECIES_BY_ID[id] ?? SPECIES[0];
}

/**
 * How near a species is on this cast: its base rarity, lifted when the bait is one it feeds on, and
 * lightly lifted for the biggest of a spot. `gearBonus` is 0..1 from the rod's reach.
 */
export function biteWeight(species, baitId, hourId, spotId) {
  let w = species.rarity;
  if (species.baits.includes(baitId)) w *= 1.6;
  if (species.hours.includes(hourId)) w *= 1.0;
  return w;
}

/**
 * Rolls which species takes the hook, or null if nothing is near with this bait, spot and hour. The
 * pool is every species that feeds here now; the pick is weighted by rarity and bait fit.
 */
export function rollSpecies(random, baitId, hourId, spotId) {
  const pool = SPECIES.filter(
    (s) => s.spots.includes(spotId) && s.hours.includes(hourId) && s.baits.includes(baitId),
  );
  if (pool.length === 0) return null;
  return weighted(random, pool, (s) => biteWeight(s, baitId, hourId, spotId));
}

/** A weight for a rolled species: mostly mid-sized, sometimes a lunker, from a skew toward the small end. */
export function rollWeight(random, species) {
  const roll = random();
  const at = Math.pow(roll, 1.7); // biases toward the lighter end of the range
  const kg = species.wMin + (species.wMax - species.wMin) * at;
  return toTenth(Math.max(species.wMin, kg));
}

/**
 * Builds one fish to fight: its species, its weight in kg, what it is worth, a pull strength scaled by
 * weight, and a compact pattern of runs and rests the fight reads. All from the session's random.
 */
export function makeFish(random, species, weight) {
  const span = (species.wMax - species.wMin) || 1;
  const fatness = Math.min(1, Math.max(0, (weight - species.wMin) / span));
  const strength = species.strength * (0.78 + fatness * 0.5);
  const speed = species.speed * (0.9 + fatness * 0.3);
  // A run/rest cycle: how long the fish pulls, how hard, and how long it rests before the next run.
  const pulse = {
    pull: range(random, 1.1, 2.4) / speed,
    rest: range(random, 0.7, 1.9),
    force: strength * range(random, 0.85, 1.25),
    darts: intBetween(random, 1, 3),
  };
  const value = Math.max(1, Math.round(weight * species.perKg));
  return {
    speciesId: species.id,
    species,
    weight,
    value,
    strength,
    speed,
    pulse,
    sizePx: 40 + Math.min(150, weight * 7.5), // how big it draws
    flip: random() < 0.5 ? 1 : -1,
    seed: intBetween(random, 1, 1e6),
  };
}

/** The lure/bait id a species favours most, for a hint in the journal. */
export function preferredBait(species) {
  return species.baits.map((id) => BAIT_BY_ID[id]?.name ?? id).join(' or ');
}

/** A human line for the journal: the day's catch as "Silver Minnow 0.3 kg · $3". */
export function describeCatch(entry) {
  return `${entry.name} ${entry.weight.toFixed(1)} kg`;
}
