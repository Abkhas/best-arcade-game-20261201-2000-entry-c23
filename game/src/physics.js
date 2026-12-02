// VOIDSLING v24 "VOID FREEZE" — physics.js
// Orbit, pull, trail, seeded RNG. Pure functions: same input, same output.

import { FIELD } from './config.js';

// A small deterministic RNG (mulberry32). The field's scattered elements —
// ice crystals, snow, glittering shards — are placed by this RNG from the
// frozen seed, so the canvas renderer and the Pillow renderer agree exactly.
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The comet's orbit around a planet: angle advances with the pull, radius
// holds. Returns the new angle in radians.
export function orbitAngle(angle, pull, dt) {
  return angle + pull * dt;
}

export function orbitPoint(cx, cy, radius, angle) {
  return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
}

// The slingshot pull toward a planet: stronger when the comet is close,
// capped so the comet never snaps through the planet.
export function pullStrength(distance, planetR) {
  if (distance <= planetR) return 0;
  const pull = 2400 / (distance - planetR + 40);
  return Math.min(pull, 60);
}

// The trail: the comet's last N positions, oldest first, each with an age
// in frames. The renderer fades the trail by age.
export function pushTrail(trail, point, maxLen) {
  const next = [...trail, { x: point.x, y: point.y, age: 0 }];
  for (const p of next) p.age += 1;
  return next.slice(-maxLen);
}

// Distance between two points.
export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// A rock drifts along its lane; a frozen rock does not move at all.
export function rockStep(rock, frozen, dt) {
  if (frozen) return { x: rock.x, y: rock.y };
  return { x: rock.x - 26 * dt, y: rock.y + 8 * dt };
}

// Scatter helper: n points inside the frame, margin from the edges, from a
// seeded RNG. Used for crystals and snow so both renderers place them alike.
export function scatter(seed, n, margin) {
  const next = rng(seed);
  const pts = [];
  for (let i = 0; i < n; i++) {
    pts.push({
      x: margin + next() * (FIELD.width - margin * 2),
      y: margin + next() * (FIELD.height - margin * 2),
      s: 0.4 + next() * 0.6,
    });
  }
  return pts;
}
