// VOIDSLING v24 "VOID FREEZE" — render.js
// Painted canvas: ice-blue + silver, DENSE field, TIGHT hud.
// Four screens: cover, pick, game over, moment. The Pillow renderer in
// /tmp/v24-render/ mirrors this file's layout exactly — same coordinates,
// same text, same counts — so the shots and the live game agree.

import { SAVE, LEDGER, WITHOUT_SHATTER, PALETTE, FIELD, PICKS, SET_BONUS, BOSS } from './config.js';
import { buildWorld } from './world.js';
import { freezeHeadline, shatterLine, frozenLabel, shattersLabel } from './freeze.js';
import { bossTelegraph, flareWarning, bossHpPips } from './boss.js';
import { helpLine } from './input.js';

const W = FIELD.width;
const H = FIELD.height;

// --- helpers ---------------------------------------------------------------

function shade(hex, f) {
  // Darken a hex colour toward black by factor f (0..1). The planets use
  // their own colour darkened 40% toward the rim — never a black disc.
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * (1 - f));
  const g = Math.round(((n >> 8) & 255) * (1 - f));
  const b = Math.round((n & 255) * (1 - f));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function text(ctx, s, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function fmt(n) {
  return n.toLocaleString('en-US');
}

// --- the field -------------------------------------------------------------

function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawCrystals(ctx, world) {
  // Four-point ice stars, scattered by the seeded RNG. Small, bright, many.
  for (const c of world.crystals) {
    const s = 7 + c.s * 9;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.28, -s * 0.28);
    ctx.lineTo(s, 0);
    ctx.lineTo(s * 0.28, s * 0.28);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.28, s * 0.28);
    ctx.lineTo(-s, 0);
    ctx.lineTo(-s * 0.28, -s * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawSnow(ctx, world) {
  for (const s of world.snow) {
    ctx.fillStyle = s.near ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.near ? 2.6 : 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanet(ctx, p) {
  const x = p.x * W;
  const y = p.y * H;
  // Radial gradient: own colour at the lit centre, darkened 40% at the rim.
  const g = ctx.createRadialGradient(x - p.r * 0.3, y - p.r * 0.3, p.r * 0.15, x, y, p.r);
  g.addColorStop(0, p.fill);
  g.addColorStop(1, shade(p.fill, 0.4));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.rim;
  ctx.lineWidth = 3;
  ctx.stroke();
  // A frost cap: a pale arc across the top, so the planet reads as ice.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, p.r - 6, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  text(ctx, p.label, x, y + 7, 'bold 20px sans-serif', PALETTE.ink, 'center');
}

function drawOrbitRing(ctx, p) {
  // A thin silver orbit ring around the biggest planet — the slingshot path.
  const x = p.x * W;
  const y = p.y * H;
  ctx.strokeStyle = 'rgba(46,109,168,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, p.r + 46, p.r + 22, -0.35, 0, Math.PI * 2);
  ctx.stroke();
}

function drawRock(ctx, rock, frozen) {
  if (frozen) {
    // Blue-ice, faceted and SATURATED: a pale core to a deep ice-blue rim,
    // so the rock reads as a solid frozen mass, never a wireframe circle.
    const g = ctx.createRadialGradient(
      rock.x - rock.r * 0.3, rock.y - rock.r * 0.3, rock.r * 0.1,
      rock.x, rock.y, rock.r
    );
    g.addColorStop(0, '#B7D9F5');
    g.addColorStop(1, PALETTE.iceDeep);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.iceDeep;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(78,140,196,0.8)';
    ctx.lineWidth = 1.5;
    for (const a of [0.3, 1.9, 3.6, 5.1]) {
      ctx.beginPath();
      ctx.moveTo(rock.x, rock.y);
      ctx.lineTo(rock.x + Math.cos(a) * rock.r, rock.y + Math.sin(a) * rock.r);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(rock.x - rock.r * 0.35, rock.y - rock.r * 0.35, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'FROZEN', rock.x, rock.y + rock.r + 18, 'bold 13px sans-serif', PALETTE.accent, 'center');
  } else {
    // Live rock: dark slate, cratered — still a threat.
    ctx.fillStyle = '#3A4A5A';
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22303F';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#2A3947';
    ctx.beginPath();
    ctx.arc(rock.x - 6, rock.y - 4, 5, 0, Math.PI * 2);
    ctx.arc(rock.x + 7, rock.y + 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoss(ctx, world) {
  const b = world.boss;
  // Deep frost-navy disc, silver rim, ice crystals on the rim. The gradient
  // is strong (lit steel-blue to near-black navy) so the disc never reads
  // as a flat dark blob at sheet scale.
  const g = ctx.createRadialGradient(b.x - 18, b.y - 18, 8, b.x, b.y, b.r);
  g.addColorStop(0, '#3A5A78');
  g.addColorStop(1, PALETTE.bossFill);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.bossRim;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const a of [0.5, 1.8, 3.1, 4.4, 5.6]) {
    const px = b.x + Math.cos(a) * (b.r - 4);
    const py = b.y + Math.sin(a) * (b.r - 4);
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, BOSS.name, b.x, b.y - b.r - 12, 'bold 17px sans-serif', PALETTE.ink, 'center');
  // HP pips under the boss: 5 filled of 7.
  const pips = bossHpPips({ bossHp: SAVE.bossHp });
  const pw = 14;
  const gap = 6;
  const total = pips.length * pw + (pips.length - 1) * gap;
  let px = b.x - total / 2;
  const py = b.y + b.r + 22;
  for (const filled of pips) {
    ctx.fillStyle = filled ? PALETTE.accent : 'rgba(46,109,168,0.25)';
    ctx.fillRect(px, py, pw, 8);
    px += pw + gap;
  }
}

function drawComet(ctx, world) {
  // The slingshot trail, fading with age, then the white-hot comet.
  const trail = world.trail;
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    const t = i / trail.length;
    ctx.strokeStyle = 'rgba(46,109,168,' + (0.25 + 0.55 * t).toFixed(2) + ')';
    ctx.lineWidth = 2 + 5 * t;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1][0], trail[i - 1][1]);
    ctx.lineTo(trail[i][0], trail[i][1]);
    ctx.stroke();
  }
  const c = world.comet;
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, 44);
  glow.addColorStop(0, 'rgba(255,255,255,0.95)');
  glow.addColorStop(0.45, 'rgba(127,184,232,0.75)');
  glow.addColorStop(1, 'rgba(127,184,232,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawShards(ctx, world) {
  // Glittering frozen slivers near the frozen rocks.
  for (const s of world.shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.fillStyle = 'rgba(127,184,232,0.9)';
    ctx.fillRect(-5 * s.s, -1.5 * s.s, 10 * s.s, 3 * s.s);
    ctx.restore();
  }
}

function drawFrost(ctx, world) {
  // Soft frost along the frame edges — the field's border, not empty space.
  for (const f of world.frost) {
    const g = ctx.createLinearGradient(f.x, f.y, f.x, f.y + f.h);
    g.addColorStop(0, 'rgba(244,248,251,' + f.a + ')');
    g.addColorStop(1, 'rgba(244,248,251,0)');
    ctx.fillStyle = g;
    ctx.fillRect(f.x, f.y, f.w, f.h);
  }
}

function drawField(ctx, world) {
  drawSky(ctx);
  drawCrystals(ctx, world);
  drawSnow(ctx, world);
  drawFrost(ctx, world);
  drawOrbitRing(ctx, world.planets[0]);
  for (const p of world.planets) drawPlanet(ctx, p);
  drawShards(ctx, world);
  for (const r of world.rocks) drawRock(ctx, r, r.frozen);
  drawBoss(ctx, world);
  drawComet(ctx, world);
}

// --- the HUD (TIGHT: big score, grouped chips, no wall of stats) ----------

function drawHud(ctx) {
  // Top band: wave + timer left, score huge centre, lives + hull right.
  text(ctx, 'WAVE ' + SAVE.wave + ' OF ' + SAVE.wavesTotal, 24, 30, 'bold 20px sans-serif', PALETTE.ink);
  text(ctx, fmtTime(SAVE.timerSeconds), 24, 54, 'bold 20px sans-serif', PALETTE.ink);
  text(ctx, fmt(SAVE.score), W / 2, 46, 'bold 46px sans-serif', PALETTE.ink, 'center');
  text(ctx, 'LIVES ' + SAVE.lives, W - 24, 30, 'bold 20px sans-serif', PALETTE.ink, 'right');
  text(ctx, 'HULL ' + SAVE.hull + '%', W - 24, 54, 'bold 20px sans-serif', PALETTE.ink, 'right');
  // Bottom bar: freeze state left, shards + multiplier right, flare warning centre.
  text(ctx, frozenLabel({ frozen: ['rock-a', 'rock-b'] }) + '  ·  ' + shattersLabel({ shatters: SAVE.shatters }), 24, 694, 'bold 20px sans-serif', PALETTE.accent);
  text(ctx, 'SHARDS ' + SAVE.shards + '  ·  ×' + SAVE.multiplier, W - 24, 694, 'bold 20px sans-serif', PALETTE.accent, 'right');
  text(ctx, 'FLARES ' + flareWarning({ flaresIncoming: BOSS.flaresIncoming }), W / 2, 694, 'bold 18px sans-serif', PALETTE.danger, 'center');
}

function fmtTime(seconds) {
  return '0:' + String(seconds).padStart(2, '0');
}

// --- the four screens --------------------------------------------------------

export function drawCover(ctx) {
  const world = buildWorld();
  drawField(ctx, world);
  drawHud(ctx);
  text(ctx, 'VOID FREEZE', W / 2, 118, 'bold 56px sans-serif', PALETTE.ink, 'center');
  text(ctx, freezeHeadline(SAVE.multiplier), W / 2, 164, 'bold 28px sans-serif', PALETTE.accent, 'center');
  text(ctx, helpLine(), W / 2, 640, '16px sans-serif', PALETTE.ink, 'center');
}

export function drawPick(ctx) {
  const world = buildWorld();
  drawField(ctx, world);
  // Dim the field behind the cards so the cards read first.
  ctx.fillStyle = 'rgba(233,241,248,0.55)';
  ctx.fillRect(0, 0, W, H);
  drawHud(ctx);
  text(ctx, 'VOID FREEZE', W / 2, 118, 'bold 56px sans-serif', PALETTE.ink, 'center');
  text(ctx, 'PICK 1 OF 3 — THE FREEZE GETS SHARPER', W / 2, 164, 'bold 24px sans-serif', PALETTE.accent, 'center');
  const cw = 320;
  const ch = 300;
  const gap = 40;
  const total = 3 * cw + 2 * gap;
  let x = (W - total) / 2;
  const y = 220;
  for (const card of PICKS) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, cw, ch);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, cw, ch);
    text(ctx, card.name, x + cw / 2, y + 52, 'bold 24px sans-serif', PALETTE.ink, 'center');
    text(ctx, card.cost + ' SHARDS', x + cw / 2, y + 96, 'bold 22px sans-serif', PALETTE.accent, 'center');
    text(ctx, card.text, x + cw / 2, y + 150, '16px sans-serif', PALETTE.ink, 'center');
    text(ctx, card.effect, x + cw / 2, y + 205, '15px sans-serif', PALETTE.ink, 'center');
    text(ctx, 'PRESS ' + card.key, x + cw / 2, y + ch - 28, 'bold 18px sans-serif', PALETTE.ink, 'center');
    x += cw + gap;
  }
  text(ctx, SET_BONUS, W / 2, 620, 'bold 22px sans-serif', PALETTE.accent, 'center');
}

export function drawGameOver(ctx) {
  const world = buildWorld();
  drawField(ctx, world);
  ctx.fillStyle = 'rgba(233,241,248,0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'GAME OVER — HULL BREACHED', W / 2, 96, 'bold 44px sans-serif', PALETTE.danger, 'center');
  text(ctx, fmt(SAVE.score), W / 2, 168, 'bold 56px sans-serif', PALETTE.ink, 'center');
  text(ctx, 'FINAL SCORE', W / 2, 196, 'bold 18px sans-serif', PALETTE.ink, 'center');
  // The ledger panel: 7 rows, each label left and value right, total ruled.
  const px = 440;
  const pw = 400;
  const py = 224;
  const rowH = 34;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(px, py, pw, rowH * 8 + 16);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, rowH * 8 + 16);
  let ry = py + 34;
  for (const row of LEDGER) {
    text(ctx, row.label, px + 20, ry, '18px sans-serif', PALETTE.ink);
    text(ctx, fmt(row.value), px + pw - 20, ry, 'bold 18px sans-serif', PALETTE.ink, 'right');
    ry += rowH;
  }
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 20, ry - 12);
  ctx.lineTo(px + pw - 20, ry - 12);
  ctx.stroke();
  text(ctx, 'TOTAL', px + 20, ry + 12, 'bold 20px sans-serif', PALETTE.ink);
  text(ctx, fmt(SAVE.score), px + pw - 20, ry + 12, 'bold 20px sans-serif', PALETTE.ink, 'right');
  text(ctx, 'WITHOUT SHATTER: ' + fmt(WITHOUT_SHATTER), W / 2, 566, 'bold 22px sans-serif', PALETTE.accent, 'center');
  text(ctx, 'SHATTERS 1/3 USED  ·  RUNS 51  ·  BEST 115,200', W / 2, 604, '18px sans-serif', PALETTE.ink, 'center');
  text(ctx, 'PRESS ENTER TO RESTART', W / 2, 648, 'bold 18px sans-serif', PALETTE.ink, 'center');
}

export function drawMoment(ctx) {
  const world = buildWorld();
  drawField(ctx, world);
  drawHud(ctx);
  // Rock-a is breaking, not frozen: its FROZEN label is covered with a
  // sky-matched patch before the burst, so no ray crosses the label.
  ctx.fillStyle = 'rgb(216,230,243)';
  ctx.fillRect(518, 334, 84, 22);
  // The headline on a white banner — white text on a light sky would vanish,
  // and a dark panel would hide the frozen rocks (v23's moment lesson).
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(380, 80, 520, 92);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(380, 80, 520, 92);
  text(ctx, shatterLine(SAVE.multiplier), W / 2, 128, 'bold 44px sans-serif', PALETTE.accent, 'center');
  text(ctx, 'ONE FROZEN ROCK — BROKEN FOR THE BONUS', W / 2, 158, 'bold 18px sans-serif', PALETTE.ink, 'center');
  // The shatter: rock-a itself breaks — rays radiate from its centre, ice
  // shards fly. The burst is kept tight (max 110px) so it never touches the
  // banner, the boss, or the other frozen rock.
  const cx = 560;
  const cy = 300;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const len = 70 + (i % 3) * 20;
    const x1 = cx + Math.cos(a) * 30;
    const y1 = cy + Math.sin(a) * 30;
    const x2 = cx + Math.cos(a) * len;
    const y2 = cy + Math.sin(a) * len;
    ctx.strokeStyle = 'rgba(78,140,196,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.fillStyle = '#D9ECFA';
    ctx.save();
    ctx.translate(x2, y2);
    ctx.rotate(a);
    ctx.fillRect(-7, -2, 14, 4);
    ctx.restore();
  }
  // The broken rock: a cracked blue-ice core where rock-a stood.
  const g = ctx.createRadialGradient(cx - 9, cy - 9, 4, cx, cy, 26);
  g.addColorStop(0, '#D9ECFA');
  g.addColorStop(1, PALETTE.ice);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.iceDeep;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(14,30,51,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 19, cy - 7);
  ctx.lineTo(cx - 3, cy + 2);
  ctx.lineTo(cx + 5, cy - 12);
  ctx.moveTo(cx + 2, cy + 3);
  ctx.lineTo(cx + 15, cy + 14);
  ctx.stroke();
}

export function drawScreen(ctx, name) {
  if (name === 'pick') return drawPick(ctx);
  if (name === 'over') return drawGameOver(ctx);
  if (name === 'moment') return drawMoment(ctx);
  return drawCover(ctx);
}
