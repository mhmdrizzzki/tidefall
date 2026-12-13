// hud.js — the heads-up display: the strip that names where you stand and the hour, the counter of the
// day's catch, the purse, the gear on the rod, and the meters the fight is read by. The interface keeps
// to the frame's edges so the water stays clear. It reads the session and a little scene state; it lays
// out its own buttons and hands their rectangles back for the game to hit-test.

import { FIELD, PALETTE, RULES } from './config.js';
import { bar, panel, roundRect, text } from './render.js';
import { castsLeft, dayWorth, gear, hour, spot } from './state.js';
import { fishState, tensionFraction } from './fight.js';

/** The interactive rectangles the fishing screen uses. `hover` is an id the pointer is over. */
export function fishingLayout(session, scene) {
  const chips = [];
  const chipW = 168;
  const chipH = 34;
  const startX = 20;
  const y = 80;
  session.__spots = session.__spots || null;
  const spots = ['pier', 'reeds', 'shelf'];
  for (let i = 0; i < spots.length; i += 1) {
    chips.push({ id: `spot:${spots[i]}`, rect: { x: startX + i * (chipW + 10), y, w: chipW, h: chipH } });
  }
  return {
    spots: chips,
    journal: { x: FIELD.width - 300, y: FIELD.height - 56, w: 132, h: 40 },
    shop: { x: FIELD.width - 156, y: FIELD.height - 56, w: 136, h: 40 },
    cast: { x: FIELD.width / 2 - 130, y: FIELD.height - 56, w: 260, h: 40 },
  };
}

/** A short label under the spot chips for the scene's phase. */
function phaseHint(scene) {
  switch (scene.phase) {
    case 'ready': return 'Hold the mouse (or Space) to charge a cast, then let go.';
    case 'casting': return 'Let go at the power you want — further out is deeper water.';
    case 'waiting': return 'Watch the float. When it dips, set the hook fast.';
    case 'bite': return 'NOW — set the hook!';
    case 'fight': return 'Hold to reel. Ease off before the line parts.';
    case 'landed': return 'Landed. Press to cast again.';
    case 'lost': return 'It got away. Press to reset and cast again.';
    default: return '';
  }
}

/** Draws the whole HUD for the fishing screen. `opts.hideControls` keeps the bottom hint and the
 * Journal/Shack buttons off when a full-screen overlay (the journal, the Shack, the day's end) is up. */
export function drawHud(ctx, session, scene, hover = null, opts = {}) {
  drawTopStrip(ctx, session, scene);
  drawSpotChips(ctx, session, scene, hover);
  drawBottomStrip(ctx, session, scene, hover, opts.hideControls === true);
  if (scene.fight && !scene.fight.ended) drawFightMeters(ctx, scene.fight);
  if (scene.message && scene.messageT > 0) drawToast(ctx, scene.message, scene.messageT);
}

/** The three panels along the top: place, catch count, and purse with the day's worth. */
function drawTopStrip(ctx, session, scene) {
  const s = spot(session);
  const h = hour(session);

  panel(ctx, 16, 12, 360, 56, { r: 12 });
  text(ctx, s.name, 34, 40, { size: 21, weight: 'bold' });
  text(ctx, `${h.name} · cast ${Math.min(session.castsUsed + (scene.phase === 'ready' ? 1 : 0), RULES.castsPerDay)} of ${RULES.castsPerDay}`, 34, 58, { size: 13, color: PALETTE.dim });

  panel(ctx, 460, 12, 360, 56, { r: 12, edge: PALETTE.gold });
  text(ctx, 'CAUGHT TODAY', 480, 34, { size: 12, weight: 'bold', color: PALETTE.dim });
  text(ctx, `${session.caught.length}`, 640, 52, { size: 34, weight: 'bold', align: 'center', color: PALETTE.text });
  text(ctx, `fish`, 700, 52, { size: 14, color: PALETTE.dim });
  if (session.caught.length > 0) {
    const biggest = session.caught.reduce((b, e) => (e.weight > b.weight ? e : b), session.caught[0]);
    text(ctx, `best ${biggest.weight.toFixed(1)} kg`, 810, 34, { size: 12, color: PALETTE.dim, align: 'right' });
  }

  panel(ctx, FIELD.width - 376, 12, 360, 56, { r: 12, edge: PALETTE.gold });
  text(ctx, `$${session.money}`, FIELD.width - 356, 44, { size: 30, weight: 'bold', color: PALETTE.gold });
  text(ctx, 'banked', FIELD.width - 356, 60, { size: 12, color: PALETTE.dim });
  text(ctx, `day worth $${dayWorth(session)}`, FIELD.width - 36, 34, { size: 14, weight: 'bold', align: 'right', color: PALETTE.green });
  text(ctx, `casts left ${castsLeft(session)}`, FIELD.width - 36, 60, { size: 12, align: 'right', color: PALETTE.dim });
}

/** The spot chips, clickable to walk to another spot; the active one is lit. */
function drawSpotChips(ctx, session, scene, hover) {
  const layout = fishingLayout(session, scene);
  for (const chip of layout.spots) {
    const id = chip.id.slice(5);
    const active = session.spotId === id;
    const isHover = hover === chip.id;
    const r = chip.rect;
    panel(ctx, r.x, r.y, r.w, r.h, {
      r: 10,
      fill: active ? 'rgba(37,86,98,0.95)' : isHover ? 'rgba(24,54,62,0.9)' : PALETTE.panel,
      edge: active ? PALETTE.gold : PALETTE.panelEdge,
    });
    const name = id === 'pier' ? 'Old Pier' : id === 'reeds' ? 'Reed Bank' : 'Sundown Shelf';
    text(ctx, name, r.x + r.w / 2, r.y + r.h / 2 + 5, { size: 15, weight: 'bold', align: 'center', color: active ? PALETTE.gold : PALETTE.text });
  }
}

/** The bottom strip: the gear on the rod, the controls hint, and the Journal and Shack buttons. */
function drawBottomStrip(ctx, session, scene, hover, hideControls) {
  const g = gear(session);
  const y = FIELD.height - 60;
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,23,0.82)';
  ctx.fillRect(0, FIELD.height - 68, FIELD.width, 68);
  ctx.restore();

  const chips = [g.rod.name, g.reel.name, g.line.name, g.bait.name];
  let x = 20;
  for (const label of chips) {
    const w = 8 + label.length * 7.4;
    roundRect(ctx, x, y + 6, w, 28, 8);
    ctx.fillStyle = 'rgba(30,60,68,0.7)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, label, x + w / 2, y + 25, { size: 13, align: 'center', color: PALETTE.text });
    x += w + 8;
  }

  if (hideControls) return; // a full-screen overlay is up; leave the water's centre clean
  const layout = fishingLayout(session, scene);
  text(ctx, phaseHint(scene), FIELD.width / 2 - 30, FIELD.height - 38, { size: 14, align: 'center', color: PALETTE.dim });
  drawButton(ctx, layout.journal, 'Journal', hover === 'journal', false);
  drawButton(ctx, layout.shop, 'Dock Shack', hover === 'shop', false);
}

/** A bottom-strip button with its own hover state. */
function drawButton(ctx, rect, label, hover, accent) {
  panel(ctx, rect.x, rect.y, rect.w, rect.h, {
    r: 10,
    fill: hover ? 'rgba(37,86,98,0.96)' : 'rgba(14,36,42,0.94)',
    edge: accent ? PALETTE.gold : PALETTE.panelEdge,
  });
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 6, { size: 15, weight: 'bold', align: 'center', color: PALETTE.text });
}

/** The fight meters: the tension bar with its safe band, the ground won, and the fish's state. */
function drawFightMeters(ctx, fight) {
  const w = 460;
  const x = FIELD.width / 2 - w / 2;
  const y = FIELD.height - 150;
  panel(ctx, x - 16, y - 30, w + 32, 108, { r: 14, fill: 'rgba(6,18,23,0.9)' });

  text(ctx, 'TENSION', x, y - 8, { size: 12, weight: 'bold', color: PALETTE.dim });
  const tension = tensionFraction(fight);
  const over = tension >= 0.82;
  bar(ctx, x, y, w, 16, tension, {
    band: fight.band,
    bandColor: 'rgba(132,214,154,0.22)',
    from: over ? PALETTE.red : PALETTE.gold,
    to: over ? PALETTE.hankDanger : PALETTE.green,
  });
  text(ctx, `${Math.round(tension * 100)}%`, x + w, y - 8, { size: 12, weight: 'bold', align: 'right', color: over ? PALETTE.red : PALETTE.dim });

  text(ctx, 'GROUND WON', x, y + 44, { size: 12, weight: 'bold', color: PALETTE.dim });
  bar(ctx, x, y + 52, w, 16, fight.progress, { from: PALETTE.blue, to: '#bfe9f2' });
  text(ctx, `${Math.round(fight.progress * 100)}%`, x + w, y + 44, { size: 12, weight: 'bold', align: 'right', color: PALETTE.dim });

  text(ctx, fight.fish.species.name, x + w / 2, y - 8, { size: 13, weight: 'bold', align: 'center', color: PALETTE.text });
  text(ctx, `${fishState(fight)} · ${fight.held ? 'reeling' : 'holding'}`, x + w / 2, y + 84, { size: 13, align: 'center', color: PALETTE.dim });
}

/** A small toast in the middle of the water, for a lost fish or a landed one. */
function drawToast(ctx, message, life) {
  const alpha = Math.min(1, life);
  const w = Math.max(240, message.length * 10 + 60);
  const x = FIELD.width / 2 - w / 2;
  const y = 200;
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, x, y, w, 54, { r: 12, fill: 'rgba(8,22,28,0.94)', edge: PALETTE.gold });
  text(ctx, message, FIELD.width / 2, y + 34, { size: 18, weight: 'bold', align: 'center', color: PALETTE.text });
  ctx.restore();
}
