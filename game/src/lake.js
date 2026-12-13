// lake.js — the water and the sky, and the small life on them. It paints the hour's sky and light, the
// bay's surface with its moving bands of reflection, the reeds and the shelf's darkening water, and a
// set of expanding ripples a bobber or a fish raises. It reads the hour and the spot; it holds no rules.

import { FIELD, HORIZON } from './config.js';
import { intBetween, range } from './rng.js';

/** Seeds the ripple field for a scene: a few slow rings already on the water. */
export function makeRipples(random, count = 6) {
  const ripples = [];
  for (let i = 0; i < count; i += 1) {
    ripples.push({
      x: range(random, 80, FIELD.width - 80),
      y: range(random, HORIZON + 40, FIELD.height - 60),
      age: range(random, 0, 1),
      life: range(random, 2.2, 4.4),
      max: range(random, 26, 64),
    });
  }
  return ripples;
}

/** Adds a ripple at a point, used when a bobber dips or a fish turns. */
export function addRipple(ripples, x, y, strength = 1) {
  ripples.push({ x, y, age: 0, life: 2.6, max: 22 + strength * 30, strong: strength });
  return ripples[ripples.length - 1];
}

/** Advances every ripple; drops the finished ones. */
export function stepRipples(ripples, dt) {
  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    const r = ripples[i];
    r.age += dt;
    if (r.age >= r.life) ripples.splice(i, 1);
  }
}

/** The sky: a three-stop gradient for the hour, a low sun, and a far shore of hills. */
export function drawSky(ctx, hourData, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, hourData.skyTop);
  g.addColorStop(0.55, hourData.skyMid);
  g.addColorStop(1, hourData.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, HORIZON);

  // A low sun with a soft halo.
  const sx = hourData.sun.x * FIELD.width;
  const sy = hourData.sun.y * HORIZON;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, hourData.sun.r * 4.2);
  halo.addColorStop(0, hexAlpha(hourData.sun.color, 0.55));
  halo.addColorStop(1, hexAlpha(hourData.sun.color, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sx, sy, hourData.sun.r * 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy, hourData.sun.r, 0, Math.PI * 2);
  ctx.fillStyle = hourData.sun.color;
  ctx.fill();

  // Two ranges of far hills, darker where the light is low.
  const ridge = (baseY, amp, color, seed) => {
    ctx.beginPath();
    ctx.moveTo(0, HORIZON);
    for (let x = 0; x <= FIELD.width; x += 24) {
      const y = baseY - amp * (0.5 + 0.5 * Math.sin((x / 150) + seed) * Math.cos(x / 420 + seed));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, HORIZON);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  ridge(HORIZON + 2, 46, mix(hourData.skyBottom, '#0a1a20', 0.55), 0.4);
  ridge(HORIZON + 6, 30, mix(hourData.skyBottom, '#0a1a20', 0.72), 2.1);

  // A few slow clouds near the top, tinted by the hour.
  ctx.save();
  ctx.globalAlpha = 0.14 + hourData.light * 0.12;
  ctx.fillStyle = mix(hourData.skyBottom, '#ffffff', 0.35);
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 337 + t * 8) % (FIELD.width + 320)) - 160;
    const cy = 34 + i * 30;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120 - i * 12, 16 + i * 4, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 70, cy + 6, 70, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The bay: a depth gradient, slow highlight bands and the far reflection of the sun. */
export function drawWater(ctx, hourData, t, ripples, spotData) {
  const h = FIELD.height - HORIZON;
  const g = ctx.createLinearGradient(0, HORIZON, 0, FIELD.height);
  g.addColorStop(0, hourData.waterTop);
  g.addColorStop(1, mix(hourData.waterBottom, '#04131a', (spotData.depth ?? 1) * 0.2));
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, FIELD.width, h);

  // The sun's column of light, broken into moving bands.
  const sx = hourData.sun.x * FIELD.width;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i += 1) {
    const y = HORIZON + 8 + i * (h / 14);
    const wob = Math.sin(t * (0.6 + i * 0.05) + i) * (10 + i * 3);
    const w = 60 + i * 8;
    const a = 0.05 * hourData.light * (1 - i / 16);
    ctx.fillStyle = hexAlpha(hourData.sun.color, a);
    ctx.beginPath();
    ctx.ellipse(sx + wob, y, w, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Broad drifting highlight bands across the whole surface.
  for (let i = 0; i < 10; i += 1) {
    const y = HORIZON + 20 + i * ((h - 20) / 10);
    const off = ((t * (10 + i * 2)) % (FIELD.width + 400)) - 200;
    ctx.fillStyle = hexAlpha(hourData.tint, 0.05 + 0.02 * (i % 2));
    ctx.fillRect(off, y, 260 + i * 10, 2.4);
  }
  ctx.restore();

  // Ripples: rings with a lighter crest and a darker trough.
  for (const r of ripples) {
    const k = r.age / r.life;
    const radius = k * (r.max ?? 40);
    const alpha = (1 - k) * 0.5;
    ctx.strokeStyle = hexAlpha('#dff2f5', alpha);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, radius, radius * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexAlpha('#0a2128', alpha * 0.7);
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, radius * 0.72, radius * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** The near shore: the bank, the reeds of the Reed Bank, and the shelf's darker edge further out. */
export function drawShore(ctx, spotData, t) {
  // A strip of bank along the bottom-left, where the angler stands.
  ctx.save();
  ctx.fillStyle = '#12242a';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  ctx.lineTo(0, HORIZON + 150);
  ctx.quadraticCurveTo(220, HORIZON + 190, 380, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Reeds along the waterline, denser at the Reed Bank.
  const reeds = spotData.id === 'reeds' ? 46 : 20;
  ctx.save();
  ctx.strokeStyle = '#2b3f24';
  ctx.lineWidth = 2;
  for (let i = 0; i < reeds; i += 1) {
    const x = (i / reeds) * FIELD.width + Math.sin(i * 3.1) * 8;
    const baseY = HORIZON + 6 + Math.sin(i) * 4;
    const sway = Math.sin(t * 1.1 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - 22, x + sway, baseY - 42 - (i % 4) * 6);
    ctx.stroke();
  }
  ctx.restore();
}

/** Blends two hex colours, `amount` 0 (`a`) to 1 (`b`). */
export function mix(a, b, amount) {
  const ca = parseHex(a);
  const cb = parseHex(b);
  const k = Math.max(0, Math.min(1, amount));
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * k);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * k);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * k);
  return `rgb(${r}, ${g}, ${bl})`;
}

/** A hex colour as [r, g, b]. Falls back to a mid grey for an unparsable string. */
function parseHex(hex) {
  if (hex.startsWith('rgb')) {
    const parts = hex.replace(/[^0-9,]/g, '').split(',').map(Number);
    return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
  }
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [
    Number.parseInt(full.slice(0, 2), 16) || 0,
    Number.parseInt(full.slice(2, 4), 16) || 0,
    Number.parseInt(full.slice(4, 6), 16) || 0,
  ];
}

/** A hex colour at the given alpha, as an rgba string. */
export function hexAlpha(hex, alpha) {
  if (hex.startsWith('rgb')) {
    const parts = hex.replace(/[^0-9,]/g, '').split(',').map(Number);
    return `rgba(${parts[0] || 0}, ${parts[1] || 0}, ${parts[2] || 0}, ${Math.max(0, Math.min(1, alpha))})`;
  }
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

/** A random point in the water, for a scene to place a fish or a ripple. */
export function waterPoint(random, minX = 200) {
  return { x: intBetween(random, minX, FIELD.width - 60), y: intBetween(random, HORIZON + 40, FIELD.height - 80) };
}
