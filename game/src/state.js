// state.js — the session: money, the gear on the rod, where you stand and the hour of the day, and the
// day's ledger of what was caught and sold. The screens and systems read and change this; it holds no
// canvas and knows nothing about how any of it looks.

import {
  BAIT_BY_ID,
  BAITS,
  HOURS,
  LINE_BY_ID,
  LINES,
  REEL_BY_ID,
  REELS,
  RODS,
  ROD_BY_ID,
  RULES,
  SPOT_BY_ID,
  SPOTS,
  START,
} from './config.js';
import { createRandom, toTenth } from './rng.js';

/** A fresh day: the starting purse and gear, on the pier at dawn, with an empty ledger. */
export function newSession(seed) {
  return {
    seed,
    random: createRandom(seed),
    money: START.money,
    earnedToday: 0,
    gear: { rod: START.rod, reel: START.reel, line: START.line, bait: START.bait },
    spotId: START.spot,
    hourIndex: 0,
    castsUsed: 0,
    caught: [],       // every fish landed today: {speciesId, name, weight, value, hourName, spotName, baitName}
    soldCount: 0,     // how many of the day's fish have been sold at the Shack
    screen: 'title',
    message: '',
  };
}

/** The spot the angler stands at. */
export function spot(session) {
  return SPOT_BY_ID[session.spotId] ?? SPOTS[0];
}

/** The current hour. */
export function hour(session) {
  return HOURS[session.hourIndex] ?? HOURS[0];
}

/** The gear objects currently equipped. */
export function gear(session) {
  return {
    rod: ROD_BY_ID[session.gear.rod] ?? RODS[0],
    reel: REEL_BY_ID[session.gear.reel] ?? REELS[0],
    line: LINE_BY_ID[session.gear.line] ?? LINES[0],
    bait: BAIT_BY_ID[session.gear.bait] ?? BAITS[0],
  };
}

/** The casts left before dusk closes the day. */
export function castsLeft(session) {
  return Math.max(0, RULES.castsPerDay - session.castsUsed);
}

/** The hour a given cast count falls in, spreading the day's casts across its four hours. */
function hourForCast(castsUsed) {
  const per = Math.ceil(RULES.castsPerDay / HOURS.length);
  return Math.min(HOURS.length - 1, Math.floor((castsUsed - 1) / per));
}

/** Spends a cast and, as the day's casts run out, advances the hour toward dusk. */
export function spendCast(session) {
  session.castsUsed += 1;
  session.hourIndex = hourForCast(session.castsUsed);
}

/** Moves to a spot the angler can walk to; changing spots does not cost a cast. */
export function setSpot(session, id) {
  if (SPOT_BY_ID[id]) session.spotId = id;
}

/** Writes a landed fish into the day's ledger and returns the entry. */
export function recordCatch(session, fish, extras = {}) {
  const entry = {
    speciesId: fish.speciesId,
    name: fish.species.name,
    weight: fish.weight,
    value: fish.value,
    hourName: extras.hourName ?? hour(session).name,
    spotName: extras.spotName ?? spot(session).name,
    baitName: extras.baitName ?? gear(session).bait.name,
    order: session.caught.length + 1,
  };
  session.caught.push(entry);
  return entry;
}

/** The day's catch still to be sold (everything since the last sell). */
export function unsold(session) {
  return session.caught.slice(session.soldCount);
}

/** What the whole day's catch is worth, sold or not: the number the journal and the Shack both show. */
export function dayWorth(session) {
  return session.caught.reduce((sum, e) => sum + e.value, 0);
}

/** The day's total weight in kg. */
export function dayWeight(session) {
  return toTenth(session.caught.reduce((sum, e) => sum + e.weight, 0));
}

/** The biggest fish of the day, or null. */
export function biggestOfDay(session) {
  return session.caught.reduce((best, e) => (best === null || e.weight > best.weight ? e : best), null);
}

/** Sells every unsold fish at the Shack; returns what it made. */
export function sellCatch(session) {
  const toSell = unsold(session);
  const made = toSell.reduce((sum, e) => sum + e.value, 0);
  session.money += made;
  session.earnedToday += made;
  session.soldCount = session.caught.length;
  return made;
}

/** Whether the angler can afford an item. */
export function canAfford(session, price) {
  return session.money >= price;
}

/**
 * Buys a gear item of a kind ('rod', 'reel', 'line' or 'bait') if it is affordable and not already
 * owned or worse than what is equipped along the same upgrade line. Returns true on success.
 */
export function buyGear(session, kind, id) {
  const tables = { rod: RODS, reel: REELS, line: LINES, bait: BAITS };
  const list = tables[kind];
  if (!list) return false;
  const item = list.find((entry) => entry.id === id);
  if (!item || session.gear[kind] === id || !canAfford(session, item.price)) return false;
  session.money -= item.price;
  session.gear[kind] = id;
  return true;
}

/** Advances the day to dusk when the casts run out, so the end screen reads correctly. */
export function toDusk(session) {
  session.hourIndex = HOURS.length - 1;
}
