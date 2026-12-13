// fight.js — the fight at the end of the line: the one minigame where the catch is read rather than
// mashed. The fish runs and rests on a cycle; holding reels line in (and adds tension), letting go
// eases tension but gives the fish ground back. Keep the tension inside the band to win ground, never
// let it reach the break point, and never let it fall slack long enough for the hook to shake free.
// It reads the gear and the fish and returns an event when the fight ends.

import { RULES } from './config.js';
import { clamp } from './cast.js';
import { gear } from './state.js';

/**
 * Starts a fight against a fish. The equipped line sets how fast tension builds, the reel sets how fast
 * line comes in and widens the safe band, and the spot's current adds pull. All values are readable in
 * the HUD.
 */
export function startFight(session, fish) {
  const g = gear(session);
  const lineStrength = g.line.strength;
  const reelMul = g.reel.reelMul;
  const band = [
    Math.max(0.12, RULES.tensionBandLow - g.reel.forgive),
    Math.min(0.94, RULES.tensionBandHigh + g.reel.forgive),
  ];
  return {
    fish,
    progress: 0.12,          // how much of the fish is won, 0..1
    tension: (band[0] + band[1]) / 2,
    band,
    lineStrength,
    reelMul,
    phase: 'run',            // 'run' or 'rest'
    phaseT: 0,
    phaseLeft: fish.pulse.pull,
    slack: 0,                // seconds spent slack
    held: false,
    dartsLeft: fish.pulse.darts,
    dart: 0,                 // a short sideways lurch, for the tell in the frame
    time: 0,
    ended: null,             // 'landed' | 'snapped' | 'thrown'
    events: [],
  };
}

/** A short human word for what the fish is doing, drawn in the HUD. */
export function fishState(fight) {
  if (fight.ended === 'landed') return 'In the net';
  if (fight.ended === 'snapped') return 'Line parted';
  if (fight.ended === 'thrown') return 'Shook the hook';
  if (fight.phase === 'run') return 'Running';
  return 'Resting';
}

/** The tension as a 0..1 fraction of the break point, for the meter. */
export function tensionFraction(fight) {
  return clamp(fight.tension, 0, 1);
}

/**
 * Advances the fight one step. `held` is whether the player is reeling this frame. Returns an event
 * ('landed', 'snapped' or 'thrown') on the frame the fight ends, else null.
 */
export function stepFight(fight, dt, held) {
  if (fight.ended) return null;
  fight.time += dt;
  fight.held = held;

  // The fish cycles between running (pulling hard) and resting (easing).
  fight.phaseT += dt;
  if (fight.phaseT >= fight.phaseLeft) {
    fight.phaseT = 0;
    if (fight.phase === 'run') {
      fight.phase = 'rest';
      fight.phaseLeft = fight.fish.pulse.rest;
    } else {
      fight.phase = 'run';
      fight.phaseLeft = fight.fish.pulse.pull;
      if (fight.dartsLeft > 0) {
        fight.dartsLeft -= 1;
        fight.dart = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5);
      }
    }
  }
  fight.dart *= Math.pow(0.02, dt); // the dart fades over a fraction of a second

  // Tension: the fish pulls, the line's strength scales how much of that pull the line feels.
  const runFactor = fight.phase === 'run' ? 1 : RULES.restPullFactor;
  const pull = fight.fish.pulse.force * runFactor * dt / fight.lineStrength * RULES.tensionPull;
  fight.tension += pull;
  if (held) fight.tension += RULES.tensionReel * dt;         // reeling adds tension
  else fight.tension -= RULES.tensionRelax * dt;             // a hand off the reel eases it

  // Progress: ground is won only while reeling with the tension inside the band.
  const inBand = fight.tension >= fight.band[0] && fight.tension <= fight.band[1];
  if (held && inBand) {
    fight.progress += RULES.reelProgressPerSec * fight.reelMul * dt;
    fight.slack = 0;
  } else {
    // Ground slips away slowly whenever the fish is not being held in the band.
    fight.progress -= RULES.fightEscapePerSec * (fight.phase === 'run' ? 1.6 : 0.7) * dt;
  }

  // Slack: too long under the low edge and the hook shakes free.
  if (fight.tension < fight.band[0]) fight.slack += dt;
  else fight.slack = 0;

  fight.tension = clamp(fight.tension, 0, 1.15);
  fight.progress = clamp(fight.progress, 0, 1.05);

  // Resolve the end.
  if (fight.tension >= RULES.tensionSnap) {
    fight.ended = 'snapped';
    fight.events.push('snapped');
    return 'snapped';
  }
  if (fight.slack >= RULES.slackGraceSeconds) {
    fight.ended = 'thrown';
    fight.events.push('thrown');
    return 'thrown';
  }
  if (fight.progress >= 1) {
    fight.ended = 'landed';
    fight.events.push('landed');
    return 'landed';
  }
  return null;
}

/** A quick difficulty word for a fish, shown before the cast as a heads-up. */
export function fightHint(fight) {
  const s = fight.fish.strength;
  if (s < 1.0) return 'Light';
  if (s < 1.7) return 'Solid';
  if (s < 2.3) return 'Heavy';
  return 'Brutal';
}
