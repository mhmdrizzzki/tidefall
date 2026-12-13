// render.js — the drawing kit: small primitives (rounded panels, text, bars, gradients) and the pieces
// of Tidefall's look that more than one screen draws (a fish silhouette, a button, a framed panel). It
// reads no game state and decides no rules; it paints what a caller hands it.

import { FONT, PALETTE } from './config.js';

/** A canvas font string. `size` is in field pixels. */
export function font(size, weight = '', family = FONT.ui) {
  return `${weight ? weight + ' ' : ''}${size}px ${family}`.trim();
}

let measureCanvas = null;

/** Measures a string in the given font, using an offscreen canvas so list layout can be computed. */
export function measure(value, size, weight = '', family = FONT.ui) {
  if (measureCanvas === null) measureCanvas = document.createElement('canvas');
  const ctx = measureCanvas.getContext('2d');
  ctx.font = font(size, weight, family);
  return ctx.measureText(value).width;
}

/** The longest prefix of `value` that fits `maxWidth` at the given font, with an ellipsis when cut. */
export function fitText(value, maxWidth, size, weight = '', family = FONT.ui) {
  if (measure(value, size, weight, family) <= maxWidth) return value;
  let out = value;
  while (out.length > 1 && measure(`${out}…`, size, weight, family) > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}

/** A rounded-rectangle path. */
export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Filled text with sane defaults; the caller sets the colour it wants. */
export function text(ctx, value, x, y, opts = {}) {
  ctx.save();
  ctx.font = font(opts.size ?? 16, opts.weight ?? '', opts.family ?? FONT.ui);
  ctx.fillStyle = opts.color ?? PALETTE.text;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.shadow) {
    ctx.shadowColor = opts.shadow;
    ctx.shadowBlur = opts.blur ?? 6;
    ctx.shadowOffsetY = opts.offsetY ?? 2;
  }
  ctx.fillText(value, x, y);
  ctx.restore();
}

/** A framed panel with the palette's edge and a faint top light. */
export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.save();
  roundRect(ctx, x, y, w, h, opts.r ?? 14);
  ctx.fillStyle = opts.fill ?? PALETTE.panel;
  ctx.fill();
  ctx.lineWidth = opts.lineWidth ?? 2;
  ctx.strokeStyle = opts.edge ?? PALETTE.panelEdge;
  ctx.stroke();
  if (opts.highlight !== false) {
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 2);
    ctx.lineTo(x + w - 14, y + 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A horizontal meter from x..x+w, `value` in [0,1], with an optional band drawn behind the fill. */
export function bar(ctx, x, y, w, h, value, opts = {}) {
  ctx.save();
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = opts.track ?? 'rgba(255,255,255,0.12)';
  ctx.fill();
  if (opts.band) {
    const [lo, hi] = opts.band;
    const bx = x + w * Math.max(0, lo);
    const bw = w * (Math.min(1, hi) - Math.max(0, lo));
    roundRect(ctx, bx, y, bw, h, h / 2);
    ctx.fillStyle = opts.bandColor ?? 'rgba(132,214,154,0.22)';
    ctx.fill();
  }
  const frac = Math.max(0, Math.min(1, value));
  if (frac > 0) {
    roundRect(ctx, x, y, w * frac, h, h / 2);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, opts.from ?? PALETTE.blue);
    g.addColorStop(1, opts.to ?? opts.from ?? PALETTE.blue);
    ctx.fillStyle = opts.flat ?? g;
    ctx.fill();
  }
  ctx.restore();
}

/** A vertical linear gradient filling a rectangle. */
export function vgrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** A clickable button drawn as a panel; returns its rectangle for hit-testing. */
export function button(ctx, x, y, w, h, label, opts = {}) {
  const hover = opts.hover === true;
  const enabled = opts.enabled !== false;
  const fill = enabled ? (hover ? 'rgba(37,86,98,0.96)' : PALETTE.panel) : 'rgba(20,38,44,0.7)';
  const edge = enabled ? (opts.accent ? PALETTE.gold : PALETTE.panelEdge) : 'rgba(60,90,98,0.6)';
  panel(ctx, x, y, w, h, { fill, edge, r: opts.r ?? 12 });
  text(ctx, label, x + w / 2, y + h / 2 + (opts.size ?? 17) * 0.34, {
    size: opts.size ?? 17,
    weight: 'bold',
    align: 'center',
    color: enabled ? (opts.labelColor ?? PALETTE.text) : PALETTE.dim,
  });
  return { x, y, w, h };
}

/**
 * A fish silhouette drawn from a species' shape and colours, centred at (cx, cy), angled by `flip`
 * (1 faces right, -1 faces left) and scaled so a bigger fish reads bigger. Used on the line, in the
 * landing card and in the journal, so one fish looks the same everywhere.
 */
export function drawFish(ctx, species, cx, cy, size, flip = 1, opts = {}) {
  const L = size;
  const H = size * 0.44;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flip, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.lineJoin = 'round';

  const bodyPath = () => {
    ctx.beginPath();
    switch (species.shape) {
      case 'eel':
        ctx.moveTo(-L * 0.5, 0);
        ctx.quadraticCurveTo(-L * 0.1, -H * 0.9, L * 0.34, -H * 0.5);
        ctx.quadraticCurveTo(L * 0.52, 0, L * 0.34, H * 0.5);
        ctx.quadraticCurveTo(-L * 0.1, H * 0.9, -L * 0.5, 0);
        break;
      case 'catfish':
        ctx.moveTo(-L * 0.5, H * 0.1);
        ctx.quadraticCurveTo(-L * 0.1, -H * 1.1, L * 0.36, -H * 0.6);
        ctx.quadraticCurveTo(L * 0.54, -H * 0.1, L * 0.34, H * 0.5);
        ctx.quadraticCurveTo(-L * 0.15, H * 1.0, -L * 0.5, H * 0.1);
        break;
      case 'sturgeon':
        ctx.moveTo(-L * 0.5, 0);
        ctx.quadraticCurveTo(-L * 0.28, -H * 0.85, L * 0.1, -H * 0.7);
        ctx.quadraticCurveTo(L * 0.46, -H * 0.5, L * 0.42, 0);
        ctx.quadraticCurveTo(L * 0.46, H * 0.5, L * 0.1, H * 0.7);
        ctx.quadraticCurveTo(-L * 0.28, H * 0.85, -L * 0.5, 0);
        break;
      case 'pike':
        ctx.moveTo(-L * 0.5, 0);
        ctx.quadraticCurveTo(-L * 0.2, -H * 0.7, L * 0.24, -H * 0.45);
        ctx.quadraticCurveTo(L * 0.5, -H * 0.2, L * 0.42, 0);
        ctx.quadraticCurveTo(L * 0.5, H * 0.2, L * 0.24, H * 0.45);
        ctx.quadraticCurveTo(-L * 0.2, H * 0.7, -L * 0.5, 0);
        break;
      case 'minnow':
      case 'trout':
        ctx.moveTo(-L * 0.5, 0);
        ctx.quadraticCurveTo(-L * 0.1, -H * 1.1, L * 0.3, -H * 0.5);
        ctx.quadraticCurveTo(L * 0.46, 0, L * 0.3, H * 0.5);
        ctx.quadraticCurveTo(-L * 0.1, H * 1.1, -L * 0.5, 0);
        break;
      case 'bass':
        ctx.moveTo(-L * 0.5, H * 0.1);
        ctx.quadraticCurveTo(-L * 0.14, -H * 1.15, L * 0.3, -H * 0.62);
        ctx.quadraticCurveTo(L * 0.54, -H * 0.1, L * 0.32, H * 0.46);
        ctx.quadraticCurveTo(-L * 0.1, H * 1.05, -L * 0.5, H * 0.1);
        break;
      default: // perch, carp, and anything else: a rounded fusiform body
        ctx.moveTo(-L * 0.5, 0);
        ctx.quadraticCurveTo(-L * 0.2, -H, L * 0.2, -H * 0.6);
        ctx.quadraticCurveTo(L * 0.46, -H * 0.15, L * 0.36, 0);
        ctx.quadraticCurveTo(L * 0.46, H * 0.15, L * 0.2, H * 0.6);
        ctx.quadraticCurveTo(-L * 0.2, H, -L * 0.5, 0);
        break;
    }
    ctx.closePath();
  };

  // Tail.
  ctx.beginPath();
  ctx.moveTo(-L * 0.44, 0);
  ctx.lineTo(-L * 0.66, -H * (species.shape === 'sturgeon' ? 1.0 : 0.85));
  ctx.lineTo(-L * 0.5, 0);
  ctx.lineTo(-L * 0.66, H * (species.shape === 'sturgeon' ? 1.0 : 0.85));
  ctx.closePath();
  ctx.fillStyle = species.colors.fin;
  ctx.fill();

  // Body with a top-to-belly gradient.
  const g = ctx.createLinearGradient(0, -H, 0, H);
  g.addColorStop(0, species.colors.top);
  g.addColorStop(0.55, species.colors.mid);
  g.addColorStop(1, species.colors.belly);
  bodyPath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(1, size * 0.012);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.stroke();

  // Dorsal and lower fins.
  ctx.fillStyle = species.colors.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.05, -H * 0.62);
  ctx.lineTo(L * 0.08, -H * (species.shape === 'pike' ? 1.0 : 0.9));
  ctx.lineTo(L * 0.18, -H * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.02, H * 0.5);
  ctx.lineTo(L * 0.14, H * 0.95);
  ctx.lineTo(L * 0.2, H * 0.45);
  ctx.closePath();
  ctx.fill();

  // A pectoral fin.
  ctx.beginPath();
  ctx.moveTo(L * 0.16, H * 0.1);
  ctx.lineTo(L * 0.3, H * 0.5);
  ctx.lineTo(L * 0.32, H * 0.05);
  ctx.closePath();
  ctx.fillStyle = species.colors.fin;
  ctx.fill();

  // The eye.
  ctx.beginPath();
  ctx.arc(L * 0.3, -H * 0.12, Math.max(1.2, size * 0.028), 0, Math.PI * 2);
  ctx.fillStyle = '#f6efe2';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(L * 0.31, -H * 0.12, Math.max(0.7, size * 0.014), 0, Math.PI * 2);
  ctx.fillStyle = '#0a1418';
  ctx.fill();

  if (species.shape === 'catfish') {
    // Whiskers: two barbels off the nose.
    ctx.strokeStyle = species.colors.fin;
    ctx.lineWidth = Math.max(1, size * 0.015);
    ctx.beginPath();
    ctx.moveTo(L * 0.42, -H * 0.1);
    ctx.quadraticCurveTo(L * 0.58, -H * 0.5, L * 0.5, -H * 0.9);
    ctx.moveTo(L * 0.42, H * 0.05);
    ctx.quadraticCurveTo(L * 0.6, H * 0.3, L * 0.52, H * 0.7);
    ctx.stroke();
  }
  if (species.shape === 'bass' || species.shape === 'pike') {
    // A jaw and gill line, so the predators read as such.
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = Math.max(1, size * 0.012);
    ctx.beginPath();
    ctx.moveTo(L * 0.42, 0);
    ctx.quadraticCurveTo(L * 0.24, H * 0.22, L * 0.06, H * 0.1);
    ctx.moveTo(L * 0.1, -H * 0.55);
    ctx.quadraticCurveTo(L * 0.02, 0, L * 0.1, H * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}
