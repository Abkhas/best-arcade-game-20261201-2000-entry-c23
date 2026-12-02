// VOIDSLING v24 "VOID FREEZE" — world.js
// The deterministic field. Seed 241202 drives every scattered element, so
// the field is the same on every run, in the browser and in the renders.

import { FIELD } from './config.js';
import { scatter, rng } from './physics.js';

// Ice crystals: 42 diamonds scattered across the field. Each has a size
// factor and a rotation; the renderer draws a four-point star at each.
export function crystals() {
  const next = rng(FIELD.seed + 11);
  return scatter(FIELD.seed + 11, FIELD.crystals, 40).map((p) => ({
    ...p,
    rot: next() * Math.PI,
    arms: 4,
  }));
}

// Snow: 130 dots, slow drift, two depths (near dots are bigger and brighter).
export function snow() {
  return scatter(FIELD.seed + 23, FIELD.snow, 8).map((p) => ({
    ...p,
    near: p.s > 0.75,
  }));
}

// Frozen shards: 26 glittering slivers clustered near the two frozen rocks,
// so the freeze reads as a place, not a label.
export function frozenShards() {
  const next = rng(FIELD.seed + 37);
  const pts = [];
  const anchors = FIELD.rocks.filter((r) => r.frozen);
  for (let i = 0; i < FIELD.shards; i++) {
    const a = anchors[i % anchors.length];
    const ang = next() * Math.PI * 2;
    const dist = a.r + 14 + next() * 46;
    pts.push({
      x: a.x + Math.cos(ang) * dist,
      y: a.y + Math.sin(ang) * dist,
      s: 0.5 + next() * 0.8,
      rot: next() * Math.PI,
    });
  }
  return pts;
}

// Frost on the frame: a soft vignette the renderer draws along the edges.
// Returns the corner frost patches (x, y, width, height, alpha).
export function frostFrame() {
  const w = FIELD.width;
  const h = FIELD.height;
  return [
    { x: 0, y: 0, w: 150, h: 60, a: 0.5 },
    { x: w - 150, y: 0, w: 150, h: 60, a: 0.5 },
    { x: 0, y: h - 60, w: 150, h: 60, a: 0.45 },
    { x: w - 150, y: h - 60, w: 150, h: 60, a: 0.45 },
  ];
}

// The whole field, built once. Deterministic: same seed, same field.
export function buildWorld() {
  return {
    seed: FIELD.seed,
    planets: FIELD.planets,
    rocks: FIELD.rocks,
    boss: FIELD.boss,
    comet: FIELD.comet,
    trail: FIELD.trail,
    crystals: crystals(),
    snow: snow(),
    shards: frozenShards(),
    frost: frostFrame(),
  };
}
