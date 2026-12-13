// shots.js — the screenshot scenes behind ?shot=cover|fight|journal|shop|end|title. Each is the real game
// staged to a moment worth photographing: a fixed seed replays the same state, and nothing here fakes a
// screen — it builds a genuine session and a genuine fight and lets the normal renderer paint it. Used
// by main.js when the page is opened with ?shot=NAME.

import { createRandom } from './rng.js';
import { newSession, spot, hour, gear } from './state.js';
import { SPECIES_BY_ID, makeFish } from './fish.js';
import { startFight } from './fight.js';
import { landingFor } from './cast.js';
import { makeRipples } from './lake.js';

/** Writes real ledger entries for the given [speciesId, weightKg] pairs, priced as the game prices them. */
function pushCatches(session, list) {
  for (const [id, weight] of list) {
    const sp = SPECIES_BY_ID[id];
    session.caught.push({
      speciesId: id,
      name: sp.name,
      weight,
      value: Math.max(1, Math.round(weight * sp.perKg)),
      hourName: hour(session).name,
      spotName: spot(session).name,
      baitName: gear(session).bait.name,
      order: session.caught.length + 1,
    });
  }
}

/** A blank fishing scene with a mid cast already in the water. */
function baseScene(session, seed) {
  return {
    phase: 'ready',
    float: landingFor(0.55, spot(session), gear(session).rod),
    cast: null,
    fight: null,
    ripples: makeRipples(createRandom(seed + 3), 7),
    t: 1.1,
    message: '',
    messageT: 0,
    hookWindow: 0,
    biteIn: 0,
    landedT: 0,
    lastCatch: null,
    lastSpecies: null,
  };
}

/** Builds the session and scene a shot name asks for. */
export function stageShot(name, seed) {
  const session = newSession(seed);

  if (name === 'title') {
    session.screen = 'title';
    const scene = baseScene(session, seed);
    scene.t = 2.2;
    return { session, scene };
  }

  session.screen = 'fishing';

  if (name === 'fight') {
    session.hourIndex = 3; // dusk
    session.castsUsed = 8;
    session.money = 46;
    session.spotId = 'shelf';
    pushCatches(session, [['moonfin_trout', 2.1], ['copper_perch', 0.7]]);
    const scene = baseScene(session, seed);
    const fish = makeFish(createRandom(seed * 5 + 3), SPECIES_BY_ID['amber_pike'], 6.2);
    const fight = startFight(session, fish);
    fight.progress = 0.36;
    fight.tension = 0.86; // over the band, the line is about to part
    fight.held = true;
    fight.time = 1.6;
    fight.phase = 'run';
    scene.phase = 'fight';
    scene.fight = fight;
    scene.float = landingFor(0.9, spot(session), gear(session).rod);
    return { session, scene };
  }

  if (name === 'journal') {
    session.hourIndex = 2;
    session.castsUsed = 9;
    session.money = 58;
    session.spotId = 'reeds';
    pushCatches(session, [
      ['silver_minnow', 0.3],
      ['copper_perch', 0.9],
      ['sunfin_bream', 1.7],
      ['reed_carp', 3.4],
      ['duskmouth_bass', 2.4],
      ['moonfin_trout', 1.6],
    ]);
    session.screen = 'journal';
    const scene = baseScene(session, seed);
    scene.float = landingFor(0.6, spot(session), gear(session).rod);
    return { session, scene };
  }

  if (name === 'shop') {
    session.hourIndex = 2;
    session.castsUsed = 10;
    session.money = 84;
    session.spotId = 'shelf';
    pushCatches(session, [
      ['reed_carp', 3.1],
      ['duskmouth_bass', 2.9],
      ['amber_pike', 5.4],
      ['glassscale_eel', 3.8],
      ['ironbarb_catfish', 7.6],
    ]);
    session.screen = 'shop';
    const scene = baseScene(session, seed);
    scene.float = landingFor(0.68, spot(session), gear(session).rod);
    return { session, scene };
  }

  if (name === 'end') {
    session.hourIndex = 3;
    session.castsUsed = 12;
    session.money = 212;
    session.earnedToday = 176;
    session.spotId = 'shelf';
    pushCatches(session, [
      ['copper_perch', 1.1],
      ['reed_carp', 4.2],
      ['duskmouth_bass', 3.3],
      ['moonfin_trout', 2.6],
      ['ironbarb_catfish', 9.4],
      ['sunhorn_sturgeon', 21.7],
    ]);
    session.soldCount = session.caught.length;
    session.screen = 'dayend';
    return { session, scene: baseScene(session, seed) };
  }

  // Default: the cover — a fish fought to the net, a counted catch, and the day's worth on the HUD.
  session.hourIndex = 1; // morning
  session.castsUsed = 5;
  session.money = 12;
  pushCatches(session, [
    ['silver_minnow', 0.3],
    ['copper_perch', 0.9],
    ['duskmouth_bass', 2.4],
  ]);
  const scene = baseScene(session, seed);
  const fish = makeFish(createRandom(seed * 7 + 11), SPECIES_BY_ID['amber_pike'], 4.6);
  const fight = startFight(session, fish);
  fight.progress = 0.52;
  fight.tension = 0.6;
  fight.held = true;
  fight.time = 1.3;
  fight.phase = 'run';
  scene.phase = 'fight';
  scene.fight = fight;
  scene.float = landingFor(0.72, spot(session), gear(session).rod);
  return { session, scene };
}
