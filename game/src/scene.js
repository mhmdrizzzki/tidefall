// scene.js — the fishing scene itself: the sky and the bay, the pier and the angler, the rod, and the
// line that runs from its tip to whatever is on the other end — a float, or a fish being fought in. It
// composes the water modules and the HUD around one moment of the game, and it is where "a fish on the
// end of the line" is put on the screen. It reads the session and a little scene state.

import { FIELD, HORIZON, PALETTE } from './config.js';
import { drawShore, drawSky, drawWater } from './lake.js';
import { ROD_TIP } from './cast.js';
import { drawFloat, drawLine, pointOnLine } from './line.js';
import { bar, drawFish, panel, roundRect, text } from './render.js';
import { drawHud } from './hud.js';
import { hour, spot } from './state.js';

/** Where the angler stands, and where the rod is gripped. */
const ANGLER = { x: 150, y: 520 };
const ROD_BASE = { x: 196, y: 512 };

/** The near-water point a hooked fish is pulled toward as the fight is won. */
const NET_POINT = { x: 430, y: 606 };

/** Where the fish sits in the frame for a fight at `progress`, with its lurch applied. */
export function hookedFishPoint(scene) {
  const fight = scene.fight;
  const p = Math.max(0, Math.min(1, fight.progress));
  const land = scene.float;
  const x = land.x + (NET_POINT.x - land.x) * p + (fight.dart || 0) * 46;
  const y = land.y + (NET_POINT.y - land.y) * p + Math.sin(fight.time * 3) * 6 - (1 - fight.tension) * 10;
  return { x, y };
}

/** Draws one frame of the fishing scene, HUD included. `opts.hideControls` is passed to the HUD when a
 * full-screen overlay (the journal, the Shack, the day's end) is drawn on top. */
export function drawFishingScene(ctx, session, scene, hover, opts = {}) {
  const hourD = hour(session);
  const spotD = spot(session);

  drawSky(ctx, hourD, scene.t);
  drawWater(ctx, hourD, scene.t, scene.ripples, spotD);
  drawShore(ctx, spotD, scene.t);
  drawPier(ctx, spotD);

  drawAngler(ctx);
  const tension = scene.fight ? scene.fight.tension : scene.phase === 'casting' ? 0 : scene.phase === 'bite' ? 0.4 : 0.05;
  drawRod(ctx, tension);

  // The line, and its far end.
  const floatAt = scene.float;
  if (scene.phase === 'fight' && scene.fight) {
    const fishPos = hookedFishPoint(scene);
    drawLine(ctx, ROD_TIP, fishPos, { tension: scene.fight.tension });
    drawHookedFish(ctx, scene, fishPos);
  } else if (scene.phase === 'landed' && scene.fight) {
    const fishPos = NET_POINT;
    drawLine(ctx, ROD_TIP, fishPos, { tension: 0.2 });
    drawHookedFish(ctx, scene, fishPos);
  } else if (floatAt) {
    drawLine(ctx, ROD_TIP, floatAt, { tension: scene.phase === 'bite' ? 0.5 : 0.08 });
    const dip = scene.phase === 'bite' ? Math.abs(Math.sin(scene.t * 9)) : 0;
    drawFloat(ctx, floatAt.x, floatAt.y, dip, scene.t);
    if (scene.phase === 'bite') drawBiteCue(ctx, floatAt);
  }

  if (scene.phase === 'casting' && scene.cast) drawCastMeter(ctx, scene.cast);

  drawHud(ctx, session, scene, hover, opts);
}

/** The power meter shown while a cast is charging: a rising bar with the reach it would buy. */
export function drawCastMeter(ctx, cast) {
  const w = 300;
  const x = FIELD.width / 2 - w / 2;
  const y = FIELD.height - 128;
  panel(ctx, x - 20, y - 34, w + 40, 84, { r: 14, fill: 'rgba(6,18,23,0.9)' });
  text(ctx, 'CAST POWER', x, y - 12, { size: 12, weight: 'bold', color: PALETTE.dim });
  const p = Math.max(0, Math.min(1, cast.power));
  bar(ctx, x, y, w, 18, p, { from: PALETTE.blue, to: '#e6f7fb' });
  text(ctx, `${Math.round(p * 100)}%`, x + w, y - 12, { size: 12, weight: 'bold', align: 'right', color: PALETTE.dim });
  text(ctx, 'Release to cast', x + w / 2, y + 40, { size: 13, align: 'center', color: PALETTE.dim });
}

/** The pier: planks and posts at the bottom-left where the angler stands. */
export function drawPier(ctx, spotD) {
  ctx.save();
  // Posts.
  ctx.fillStyle = '#25322f';
  for (let i = 0; i < 5; i += 1) {
    const x = 60 + i * 76;
    ctx.fillRect(x, 566, 12, 118);
  }
  // Deck planks, receding slightly.
  for (let i = 0; i < 7; i += 1) {
    const y = 556 + i * 9;
    ctx.fillStyle = i % 2 === 0 ? '#4a3b2a' : '#3f3223';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(360 - i * 6, y - 6);
    ctx.lineTo(360 - i * 6, y + 2);
    ctx.lineTo(0, y + 9);
    ctx.closePath();
    ctx.fill();
  }
  // A rail post near the angler and a coiled rope, for a lived-in look.
  ctx.fillStyle = '#2f3c39';
  ctx.fillRect(300, 470, 10, 100);
  ctx.strokeStyle = '#a8895a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(310, 480, 12, 0, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();
}

/** The angler: a small seated silhouette reading against the water. */
function drawAngler(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,22,28,0.92)';
  // Head.
  ctx.beginPath();
  ctx.arc(ANGLER.x + 18, ANGLER.y - 40, 13, 0, Math.PI * 2);
  ctx.fill();
  // Torso, leaning into the rod.
  ctx.beginPath();
  ctx.moveTo(ANGLER.x - 6, ANGLER.y + 16);
  ctx.quadraticCurveTo(ANGLER.x + 26, ANGLER.y - 24, ANGLER.x + 40, ANGLER.y - 30);
  ctx.quadraticCurveTo(ANGLER.x + 30, ANGLER.y + 6, ANGLER.x + 22, ANGLER.y + 18);
  ctx.closePath();
  ctx.fill();
  // Hat brim, a small flair.
  ctx.fillRect(ANGLER.x - 4, ANGLER.y - 52, 42, 4);
  ctx.restore();
}

/** The rod: a tapered curve from the grip to the tip, bending more as the line loads up. */
export function drawRod(ctx, tension) {
  const bend = 20 + tension * 46;
  const ctrl = { x: (ROD_BASE.x + ROD_TIP.x) / 2 - bend, y: (ROD_BASE.y + ROD_TIP.y) / 2 - 6 };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = PALETTE.rodWood;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x, ROD_BASE.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, ROD_TIP.x, ROD_TIP.y);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.rodWrap;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x, ROD_BASE.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, ROD_TIP.x, ROD_TIP.y);
  ctx.stroke();
  // Guides along the rod.
  for (let i = 1; i <= 4; i += 1) {
    const t = i / 5;
    const p = pointOnQuad(ROD_BASE, ctrl, ROD_TIP, t);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.strokeStyle = '#d8c9a6';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

/** A point on a quadratic Bézier at `t`. */
function pointOnQuad(a, b, c, t) {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * b.x + t * t * c.x,
    y: u * u * a.y + 2 * u * t * b.y + t * t * c.y,
  };
}

/** The hooked fish on the line: drawn in the water with a ripple, flashing as it fights. */
function drawHookedFish(ctx, scene, pos) {
  const fight = scene.fight;
  const species = fight.fish.species;
  const flip = pos.x > ROD_TIP.x ? -1 : 1;
  const size = fight.fish.sizePx;
  // A ripple ring where the fish turns.
  ctx.save();
  ctx.strokeStyle = 'rgba(223,242,245,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y - 4, size * 0.6, size * 0.22, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.94;
  drawFish(ctx, species, pos.x, pos.y, size, flip);
  ctx.restore();

  // A splash of foam when the fish is running hard.
  if (fight.tension > 0.72) {
    ctx.save();
    ctx.fillStyle = 'rgba(240,250,250,0.5)';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + scene.t * 2;
      const r = size * 0.5 + (i % 3) * 6;
      ctx.beginPath();
      ctx.arc(pos.x + Math.cos(a) * r, pos.y - 4 + Math.sin(a) * r * 0.4, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The "!" cue above a dipping float when a fish is on. */
function drawBiteCue(ctx, at) {
  ctx.save();
  const y = at.y - 46 - Math.abs(Math.sin(performanceNow() / 120)) * 6;
  panel(ctx, at.x - 22, y - 26, 44, 44, { r: 10, fill: 'rgba(226,105,90,0.95)', edge: '#ffe6a8' });
  text(ctx, '!', at.x, y + 8, { size: 30, weight: 'bold', align: 'center', color: '#fff' });
  ctx.restore();
}

/** A monotonic clock that is safe in every browser the game runs in. */
function performanceNow() {
  return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
}

/** The title card: the bay at dawn, the name, and a line about what the game is. */
export function drawTitle(ctx, session, scene) {
  const hourD = hour(session);
  drawSky(ctx, hourD, scene.t);
  drawWater(ctx, hourD, scene.t, scene.ripples, spot(session));
  drawShore(ctx, spot(session), scene.t);
  drawPier(ctx, spot(session));
  drawAngler(ctx);
  drawRod(ctx, 0.1);

  ctx.save();
  ctx.fillStyle = 'rgba(4,12,16,0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();

  text(ctx, 'TIDEFALL', FIELD.width / 2, HORIZON + 96, { size: 96, weight: 'bold', align: 'center', family: "'Palatino Linotype', Georgia, serif", color: PALETTE.text, shadow: 'rgba(0,0,0,0.6)', blur: 18, offsetY: 4 });
  text(ctx, 'The fishing day on Tidefall Bay', FIELD.width / 2, HORIZON + 140, { size: 22, align: 'center', color: PALETTE.dim });

  const lines = [
    'Cast into the bay, watch the float, and set the hook.',
    'Read the fight — keep the line taut, never past its limit.',
    'Log every catch, sell at the Dock Shack, and gear up.',
  ];
  let ly = HORIZON + 210;
  for (const line of lines) {
    text(ctx, line, FIELD.width / 2, ly, { size: 17, align: 'center', color: PALETTE.text });
    ly += 30;
  }
  text(ctx, 'Click or press Space to begin the day', FIELD.width / 2, FIELD.height - 70, { size: 20, weight: 'bold', align: 'center', color: PALETTE.gold });
}
