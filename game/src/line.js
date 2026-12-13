// line.js — the fishing line itself: a hanging curve from the rod tip to the float or the hooked fish,
// its sag and colour set by how much tension is on it. It is drawn, not simulated; the numbers come from
// the fight. It reads a tension value and a pair of points; it decides nothing.

import { PALETTE } from './config.js';

/** The point on a hanging line at parameter `t` in [0,1], sagging by `sag` pixels at its middle. */
export function pointOnLine(from, to, t, sag) {
  const x = from.x + (to.x - from.x) * t;
  const base = from.y + (to.y - from.y) * t;
  const bell = 1 - (2 * t - 1) * (2 * t - 1);
  return { x, y: base + sag * bell };
}

/** The colour a line takes at a tension in [0,1]: pale when slack, gold in the band, red near breaking. */
export function lineColor(tension) {
  if (tension <= 0.02) return PALETTE.hank;
  if (tension < 0.55) return PALETTE.hank;
  if (tension < 0.82) return PALETTE.hankTaut;
  return PALETTE.hankDanger;
}

/**
 * Draws the line from the rod tip to `to`, sagging more when slack and pulling straight when taut.
 * `opts.tension` (0..1) sets the sag and colour; `opts.width` thickens it as the fight heats up.
 */
export function drawLine(ctx, from, to, opts = {}) {
  const tension = Math.max(0, Math.min(1, opts.tension ?? 0));
  const sag = (opts.sag ?? 60) * (1 - tension * 0.82);
  const width = opts.width ?? (1.6 + tension * 1.6);
  const color = opts.color ?? lineColor(tension);
  const steps = 26;

  ctx.save();
  ctx.lineCap = 'round';
  if (tension > 0.82) {
    ctx.shadowColor = PALETTE.hankDanger;
    ctx.shadowBlur = 8;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const p = pointOnLine(from, to, i / steps, sag);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  // A faint highlight along the top of the line, so it reads against dark water.
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = Math.max(0.8, width - 1);
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const p = pointOnLine(from, to, i / steps, sag);
    if (i === 0) ctx.moveTo(p.x, p.y - 0.8);
    else ctx.lineTo(p.x, p.y - 0.8);
  }
  ctx.stroke();
  ctx.restore();
}

/** Draws the float (bobber) at a point: a small red-and-ivory float, dipping when `dip` is 1. */
export function drawFloat(ctx, x, y, dip = 0, t = 0) {
  const bob = Math.sin(t * 6) * 1.6 * (1 - dip);
  const yy = y + bob + dip * 12;
  ctx.save();
  // The waterline ring.
  ctx.strokeStyle = 'rgba(223,242,245,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 9 + dip * 6, 3.4 + dip * 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  // The float: a bulb above, a stem below.
  ctx.beginPath();
  ctx.arc(x, yy - 6, 6.5, Math.PI, 0);
  ctx.fillStyle = '#e2695a';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, yy - 6, 6.5, 0, Math.PI);
  ctx.fillStyle = '#f2ece0';
  ctx.fill();
  ctx.fillRect(x - 1.6, yy - 8, 3.2, 16 - dip * 6);
  // A dark antenna so a still frame shows the float clearly.
  ctx.strokeStyle = '#12242a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, yy - 12);
  ctx.lineTo(x, yy - 22);
  ctx.stroke();
  ctx.restore();
}
