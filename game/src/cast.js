// cast.js — the cast: the power meter filled by holding, and where the cast lands in the bay. A longer,
// springier rod and a roomier spot reach further out, so the gear and the place change the cast rather
// than only its numbers. It reads the spot and rod; it draws nothing.

import { FIELD, RULES } from './config.js';

/** The tip of the rod in field coordinates: where every cast starts and every line hangs from. */
export const ROD_TIP = { x: 322, y: 300 };

/** Begins a cast: the meter empty and charging. */
export function beginCast() {
  return { charging: true, power: 0, released: null, t: 0, target: null };
}

/**
 * Advances the power meter while the cast is held. The meter rises to full in RULES.chargeSeconds and
 * waits there (a short hold gives a short cast); it never overshoots, so a held cast is a full one.
 */
export function updateCast(cast, dt) {
  cast.t += dt;
  if (cast.charging) {
    cast.power = Math.min(1, cast.power + dt / RULES.chargeSeconds);
  }
  return cast;
}

/** The fraction of the bay's reach a rod and spot allow: 0 at a stubby rod on the pier to 1 at the shelf. */
export function reachCapacity(spotData, rod) {
  return spotData.reachMul * rod.reach;
}

/**
 * Releases the cast: freezes the power and returns where the float lands. Further out is higher up the
 * frame (nearer the horizon) and further right, so a strong cast visibly reaches the deep water.
 */
export function releaseCast(cast, spotData, rod) {
  cast.charging = false;
  cast.released = cast.power;
  const capacity = reachCapacity(spotData, rod);
  const d = Math.max(0, Math.min(1, cast.power * capacity));
  const x = 380 + d * 760;
  const y = 648 - d * 268;
  cast.target = { x, y, d };
  return cast.target;
}

/** Converts a normalized reach `d` (0 near, 1 far) to a point in the bay, for spawning a fish or a ripple. */
export function reachPoint(d) {
  const clamped = Math.max(0, Math.min(1, d));
  return { x: 380 + clamped * 760, y: 648 - clamped * 268 };
}

/** How far a point is from the rod tip, used to size a fish's fight by how deep it sits. */
export function distanceFromTip(point) {
  const dx = point.x - ROD_TIP.x;
  const dy = point.y - ROD_TIP.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Where in the bay the float should sit for a given power, without mutating a cast (used by shots). */
export function landingFor(power, spotData, rod) {
  const capacity = reachCapacity(spotData, rod);
  const d = Math.max(0, Math.min(1, power * capacity));
  return { x: 380 + d * 760, y: 648 - d * 268, d };
}

/** Clamps a value into [lo, hi]. */
export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/** The field's center-right water, a sensible default float spot before any cast. */
export const DEFAULT_FLOAT = { x: FIELD.width * 0.62, y: FIELD.height * 0.72, d: 0.6 };
