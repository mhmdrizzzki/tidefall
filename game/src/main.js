// main.js — boot and the one loop. It starts a day, routes the screens (the title, the fishing scene,
// the journal, the Dock Shack and the day's end), runs the fishing itself through its phases (cast,
// wait, bite, fight, land), and paints the current moment through the playfield's letterbox transform.
// Opened with ?shot=NAME it stages that screenshot scene and paints one still frame instead of looping.

import { FIELD, RULES } from './config.js';
import { createInput, inRect } from './input.js';
import {
  buyGear, castsLeft, dayWorth, gear, hour, newSession, recordCatch, sellCatch, setSpot, spendCast, spot,
} from './state.js';
import { beginCast, landingFor, releaseCast, updateCast } from './cast.js';
import { makeFish, rollSpecies, rollWeight } from './fish.js';
import { startFight, stepFight } from './fight.js';
import { addRipple, makeRipples, stepRipples } from './lake.js';
import { drawTitle, drawFishingScene } from './scene.js';
import { fishingLayout } from './hud.js';
import { drawDayEnd, drawJournal, drawLandingCard, journalLayout } from './journal.js';
import { drawShop, shopLayout } from './shop.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : ((Date.now() >>> 0) % 2147483647);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const input = createInput(canvas);

/** The letterbox transform that fits the fixed field into the canvas. */
const view = { scale: 1, ox: 0, oy: 0 };

/** Sizes the canvas to the element and computes the fit, so a screenshot is always the same frame. */
function resize() {
  canvas.width = Math.max(1, Math.floor(canvas.clientWidth || FIELD.width));
  canvas.height = Math.max(1, Math.floor(canvas.clientHeight || FIELD.height));
  const s = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  view.scale = s;
  view.ox = (canvas.width - FIELD.width * s) / 2;
  view.oy = (canvas.height - FIELD.height * s) / 2;
}
window.addEventListener('resize', resize);

const game = { session: null, scene: null, hover: null, t: 0, pointer: { x: 0, y: 0 } };
window.__tidefall = game; // a dev hook: the live state, handy from the console

/** Maps a canvas-relative point to field coordinates. */
function toField(p) {
  return { x: (p.x - view.ox) / view.scale, y: (p.y - view.oy) / view.scale };
}

/** Starts a fresh day at the title. */
function newDay(daySeed) {
  const session = newSession(daySeed);
  session.screen = 'title';
  game.session = session;
  game.scene = {
    phase: 'ready',
    float: landingFor(0.5, spot(session), gear(session).rod),
    cast: null,
    fight: null,
    ripples: makeRipples(session.random, 7),
    t: 0,
    message: '',
    messageT: 0,
    hookWindow: 0,
    biteIn: 0,
    landedT: 0,
    lostT: 0,
    lastCatch: null,
    lastSpecies: null,
    hookSpecies: null,
  };
}

/** Resets the scene to a ready cast between fish. */
function castAgain() {
  const scene = game.scene;
  scene.phase = 'ready';
  scene.cast = null;
  scene.fight = null;
  scene.lastCatch = null;
  scene.lastSpecies = null;
  scene.hookSpecies = null;
  scene.float = landingFor(0.5, spot(game.session), gear(game.session).rod);
}

/** Ends a cast with a lost fish and a message. */
function loseFish(scene, message) {
  scene.message = message;
  scene.messageT = 2.4;
  scene.fight = null;
  scene.phase = 'lost';
  scene.lostT = 1.6;
}

/** The fishing scene's click routing: the spot chips, the Journal and the Dock Shack. Returns clicks
 * not used by a control, which become an action in the phase logic. */
function routeFishingClicks(clicks, p) {
  const session = game.session;
  const scene = game.scene;
  const layout = fishingLayout(session, scene);
  game.hover = null;
  for (const chip of layout.spots) if (inRect(p, chip.rect)) game.hover = chip.id;
  if (inRect(p, layout.journal)) game.hover = 'journal';
  if (inRect(p, layout.shop)) game.hover = 'shop';

  const leftover = [];
  for (const c of clicks) {
    let used = false;
    if (scene.phase === 'ready') {
      for (const chip of layout.spots) {
        if (!used && inRect(c, chip.rect)) {
          setSpot(session, chip.id.slice(5));
          scene.float = landingFor(0.5, spot(session), gear(session).rod);
          used = true;
        }
      }
      if (!used && inRect(c, layout.journal)) { session.screen = 'journal'; used = true; }
      if (!used && inRect(c, layout.shop)) { session.screen = 'shop'; used = true; }
    }
    if (!used) leftover.push(c);
  }
  return leftover;
}

/** Advances the fishing scene one step. `action` is a click or Space/Enter after the controls took theirs. */
function updateFishing(dt, action) {
  const session = game.session;
  const scene = game.scene;
  scene.t += dt;
  stepRipples(scene.ripples, dt);
  if (scene.messageT > 0) scene.messageT -= dt;

  switch (scene.phase) {
    case 'ready': {
      if (castsLeft(session) <= 0) { session.screen = 'dayend'; return; }
      if (input.hold()) { scene.phase = 'casting'; scene.cast = beginCast(); }
      break;
    }
    case 'casting': {
      updateCast(scene.cast, dt);
      if (!input.hold()) {
        const land = releaseCast(scene.cast, spot(session), gear(session).rod);
        scene.float = land;
        spendCast(session);
        scene.biteIn = rngRange(session, RULES.biteMinSeconds, RULES.biteMaxSeconds) / hour(session).biteMul;
        scene.phase = 'waiting';
      }
      break;
    }
    case 'waiting': {
      scene.biteIn -= dt;
      if (Math.random() < 0.015) addRipple(scene.ripples, scene.float.x + (Math.random() - 0.5) * 46, scene.float.y + (Math.random() - 0.5) * 16, 0.35);
      if (scene.biteIn <= 0) {
        const species = rollSpecies(session.random, session.gear.bait, hour(session).id, session.spotId);
        if (!species) {
          scene.message = 'Nothing is feeding on that here.';
          scene.messageT = 2.2;
          scene.phase = 'ready';
          break;
        }
        scene.hookSpecies = species;
        scene.hookWindow = RULES.hookWindowSeconds;
        addRipple(scene.ripples, scene.float.x, scene.float.y, 1);
        scene.phase = 'bite';
      }
      break;
    }
    case 'bite': {
      scene.hookWindow -= dt;
      if (action) {
        const species = scene.hookSpecies;
        const fish = makeFish(session.random, species, rollWeight(session.random, species));
        scene.fight = startFight(session, fish);
        scene.phase = 'fight';
      } else if (scene.hookWindow <= 0) {
        scene.message = 'Missed the take — it spat the hook.';
        scene.messageT = 2.2;
        scene.phase = 'ready';
      }
      break;
    }
    case 'fight': {
      const event = stepFight(scene.fight, dt, input.hold());
      if (event === 'landed') {
        const entry = recordCatch(session, scene.fight.fish, {
          hourName: hour(session).name,
          spotName: spot(session).name,
          baitName: gear(session).bait.name,
        });
        scene.lastCatch = entry;
        scene.lastSpecies = scene.fight.fish.species;
        scene.landedT = 1.8;
        scene.phase = 'landed';
        addRipple(scene.ripples, scene.float.x, scene.float.y, 1.5);
      } else if (event === 'snapped') {
        loseFish(scene, 'The line parted — the fish is gone.');
      } else if (event === 'thrown') {
        loseFish(scene, 'The hook shook free — keep the line taut.');
      }
      break;
    }
    case 'landed': {
      scene.landedT -= dt;
      if (scene.landedT <= 0 || action) {
        if (castsLeft(session) <= 0) session.screen = 'dayend';
        else castAgain();
      }
      break;
    }
    case 'lost': {
      scene.lostT -= dt;
      if (scene.lostT <= 0 || action) {
        if (castsLeft(session) <= 0) session.screen = 'dayend';
        else castAgain();
      }
      break;
    }
  }
}

/** A range from the session's own random, so a day replays the same. */
function rngRange(session, min, max) {
  return min + session.random() * (max - min);
}

/** The journal's click routing. */
function routeJournal(clicks, p) {
  const layout = journalLayout();
  game.hover = inRect(p, layout.back) ? 'back' : inRect(p, layout.shop) ? 'shop' : null;
  for (const c of clicks) {
    if (inRect(c, layout.back)) game.session.screen = 'fishing';
    else if (inRect(c, layout.shop)) game.session.screen = 'shop';
  }
  if (input.justPressed('escape') || input.justPressed('j')) game.session.screen = 'fishing';
}

/** The Dock Shack's click routing: sell, buy, and back. */
function routeShop(clicks, p) {
  const session = game.session;
  const layout = shopLayout(session);
  game.hover = null;
  if (inRect(p, layout.sell)) game.hover = 'sell';
  if (inRect(p, layout.back)) game.hover = 'back';
  for (const buy of layout.buys) if (inRect(p, buy.rect) && !buy.owned) game.hover = buy.id;

  for (const c of clicks) {
    if (inRect(c, layout.sell)) { sellCatch(session); continue; }
    if (inRect(c, layout.back)) { session.screen = 'fishing'; continue; }
    for (const buy of layout.buys) {
      if (!buy.owned && inRect(c, buy.rect)) {
        if (buyGear(session, buy.kind, buy.item.id)) {
          session.message = `Bought the ${buy.item.name}.`;
        } else {
          session.message = 'Not enough in the purse for that.';
        }
        break;
      }
    }
  }
  if (input.justPressed('escape') || input.justPressed('k')) session.screen = 'fishing';
}

/** One frame: read input, route by screen, advance, paint. */
function frame(dt) {
  game.t += dt;
  const clicks = input.readClicks().map(toField);
  const spacePressed = input.justPressed('space') || input.justPressed('enter');
  const p = toField(input.pointer());
  game.pointer = p;

  const session = game.session;
  switch (session.screen) {
    case 'title': {
      game.hover = null;
      if (clicks.length > 0 || spacePressed) session.screen = 'fishing';
      break;
    }
    case 'journal': {
      routeJournal(clicks, p);
      break;
    }
    case 'shop': {
      routeShop(clicks, p);
      break;
    }
    case 'dayend': {
      game.hover = null;
      if (clicks.length > 0 || spacePressed) { newDay(seed + 1); game.session.screen = 'fishing'; }
      break;
    }
    default: {
      const leftover = routeFishingClicks(clicks, p);
      if (session.screen === 'fishing') {
        if (input.justPressed('j')) session.screen = 'journal';
        else if (input.justPressed('k')) session.screen = 'shop';
        else updateFishing(dt, leftover.length > 0 || spacePressed);
      }
      break;
    }
  }
  render();
}

/** Paints the current screen. */
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#041014';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, FIELD.width, FIELD.height);
  ctx.clip();

  const session = game.session;
  const scene = game.scene;
  if (session.screen === 'title') {
    drawTitle(ctx, session, scene);
  } else {
    const overlay = session.screen !== 'fishing';
    drawFishingScene(ctx, session, scene, game.hover, { hideControls: overlay });
    if (scene.phase === 'landed' && scene.lastCatch && scene.lastSpecies) {
      drawLandingCard(ctx, session, scene.lastCatch, scene.lastSpecies);
    }
    if (session.screen === 'journal') drawJournal(ctx, session, game.hover);
    else if (session.screen === 'shop') drawShop(ctx, session, game.hover);
    else if (session.screen === 'dayend') drawDayEnd(ctx, session);
  }
  ctx.restore();

  statusLine.textContent = describe();
}

/** A short spoken line for assistive tech. */
function describe() {
  const session = game.session;
  const scene = game.scene;
  if (session.screen === 'title') return 'Tidefall. A fishing day on Tidefall Bay. Press to begin.';
  if (session.screen === 'journal') return `Journal. ${session.caught.length} fish landed, day worth ${dayWorth(session)} dollars.`;
  if (session.screen === 'shop') return `The Dock Shack. Purse ${session.money} dollars.`;
  if (session.screen === 'dayend') return `Dusk. The day was worth ${dayWorth(session)} dollars.`;
  if (scene.phase === 'fight' && scene.fight) {
    return `Fight. ${scene.fight.fish.species.name}. Tension ${Math.round(scene.fight.tension * 100)} percent, ground ${Math.round(scene.fight.progress * 100)} percent.`;
  }
  return `Fishing. ${spot(session).name}, ${hour(session).name}. Caught ${session.caught.length}. ${scene.phase}.`;
}

// ---- boot --------------------------------------------------------------------------------------

// A dev hook: advance one frame of the game from the console, so the logic can be exercised without
// waiting on requestAnimationFrame (and in a browser tab the compositor has throttled).
game.step = (dt = 1 / 60) => frame(dt);

resize();

if (shotName) {
  const staged = stageShot(shotName, seed);
  game.session = staged.session;
  game.scene = staged.scene;
  game.hover = null;
  stepRipples(game.scene.ripples, 0.5);
  let painted = 0;
  const paintShot = () => {
    render();
    painted += 1;
    if (painted < 6) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  };
  resize();
  paintShot();
  statusLine.textContent = 'Screenshot scene staged.';
} else {
  newDay(seed);
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frame(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
