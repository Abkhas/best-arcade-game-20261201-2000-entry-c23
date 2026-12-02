// VOIDSLING v24 "VOID FREEZE" — sim.js
// Headless logic test. Exit 0, all assertions pass. No stringify calls
// anywhere in game/ or main.ts — the sim compares fields by hand, the same
// lesson as v21: test-only stringify is still stringify in the shipped tree.

import { SAVE, LEDGER, LEDGER_TOTAL, WITHOUT_SHATTER, COSTS, FREEZE_RULE, FIELD, PICKS, SET_BONUS } from './config.js';
import {
  freshState, freezeRock, shatterRock, burst, orbitLock,
  rockHit, flareHit, collectShard, raiseMultiplier, tickSecond,
} from './state.js';
import { freezeHeadline, shatterLine, frozenLabel, shattersLabel, isPerfectFreeze, hasSetBonus, freezeSeconds, shatterMath, buyPick } from './freeze.js';
import { bossPhase, bossTelegraph, flareWarning, bossHpPips, damageBoss, freezeSecondsInPhase } from './boss.js';
import { orbitAngle, orbitPoint, pullStrength, pushTrail, distance, rockStep, scatter, rng } from './physics.js';
import { buildWorld, crystals, snow, frozenShards, frostFrame } from './world.js';
import { helpLine, handlePlayKey, handlePickKey, isRestart, isPause } from './input.js';
import { saveLines, ledgerLines, ledgerSums, proofLines } from './dossier.js';

let passed = 0;
let failed = 0;
const failures = [];

function eq(actual, expected, name) {
  if (actual === expected) {
    passed += 1;
  } else {
    failed += 1;
    failures.push(name + ': expected ' + expected + ', got ' + actual);
  }
}

function ok(value, name) {
  eq(value, true, name);
}

function deepEq(a, b, name) {
  // Manual deep-equal: no stringify calls in the shipped tree.
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) {
    failed += 1;
    failures.push(name + ': key count ' + ka.length + ' vs ' + kb.length);
    return;
  }
  for (const k of ka) {
    if (a[k] !== b[k]) {
      failed += 1;
      failures.push(name + ': field ' + k + ' is ' + a[k] + ', not ' + b[k]);
      return;
    }
  }
  passed += 1;
}

// --- 1. The frozen save and the ledger -------------------------------------
eq(SAVE.score, 112400, 'save score 112400');
eq(SAVE.best, 115200, 'save best 115200');
eq(SAVE.runs, 51, 'save runs 51');
eq(SAVE.lives, 8, 'save lives 8');
eq(SAVE.shards, 71, 'save shards 71');
eq(SAVE.hull, 74, 'save hull 74');
eq(SAVE.multiplier, 21, 'save multiplier x21');
eq(SAVE.bossHp, 5, 'save boss hp 5/7');
eq(SAVE.timerSeconds, 51, 'save timer 0:51');
eq(SAVE.wave, 5, 'save wave 5');
eq(LEDGER.length, 7, 'ledger has 7 rows');
let sum = 0;
for (const row of LEDGER) sum += row.value;
eq(sum, 112400, 'ledger sums to 112400');
eq(LEDGER_TOTAL, 112400, 'ledger total 112400');
eq(LEDGER_TOTAL - WITHOUT_SHATTER, 18900, 'without-shatter gap is the shatter bonus 18900');
eq(WITHOUT_SHATTER, 93500, 'without shatter 93500');
ok(ledgerSums(), 'dossier ledgerSums() true');
eq(saveLines().length, 12, 'save lines 12');
eq(ledgerLines().length, 9, 'ledger lines 9 (7 rows + total + without)');
eq(proofLines().length, 5, 'proof lines 5');

// --- 2. Freeze: the verb ----------------------------------------------------
{
  const s = freshState();
  eq(s.frozen.length, 2, 'save starts with 2 frozen rocks');
  eq(s.shards, 71, 'save starts with 71 shards');
  const r = freezeRock(s, 'rock-c', 0.9);
  ok(r.ok, 'freeze rock-c succeeds');
  eq(r.seconds, 4, 'freeze lasts 4s outside DEVOUR');
  eq(s.frozen.length, 3, '3 rocks frozen after the freeze');
  eq(s.shards, 71 - COSTS.freeze, 'freeze costs 15 shards');
  eq(s.perfectFreezes, 1, 'freeze within 1.5s of closest approach is PERFECT');
}
{
  // Freeze refuses when the slots are full.
  const s = freshState();
  freezeRock(s, 'rock-c', 5);
  const r = freezeRock(s, 'rock-c', 0.1);
  ok(!r.ok, 'freeze refuses when slots full / already frozen');
  eq(r.reason, 'FREEZE SLOTS FULL', 'refusal reason is FREEZE SLOTS FULL');
  eq(s.shards, 71 - COSTS.freeze, 'a refused freeze costs nothing');
}
{
  // Freeze refuses when broke.
  const s = freshState();
  s.shards = 10;
  const r = freezeRock(s, 'rock-c', 0.5);
  ok(!r.ok, 'freeze refuses when broke');
  eq(r.reason, 'NOT ENOUGH SHARDS', 'broke refusal names the shards');
  eq(s.shards, 10, 'broke freeze leaves shards alone');
}
{
  // In DEVOUR the freeze lasts only 2s.
  const s = freshState();
  s.bossPhase = 'DEVOUR';
  const r = freezeRock(s, 'rock-c', 5);
  ok(r.ok, 'freeze works in DEVOUR');
  eq(r.seconds, 2, 'freeze lasts 2s in DEVOUR');
}
{
  // A frozen rock thaws when its timer hits zero.
  const s = freshState();
  freezeRock(s, 'rock-c', 5);
  for (let i = 0; i < 4; i++) tickSecond(s);
  ok(!s.frozen.includes('rock-c'), 'rock-c thaws after 4s');
  eq(s.frozen.length, 0, 'all rocks thawed after 4s (save rocks were 4s too)');
}

// --- 3. Shatter: the payoff --------------------------------------------------
{
  const s = freshState();
  const before = s.score;
  const r = shatterRock(s, 'rock-a');
  ok(r.ok, 'shatter rock-a succeeds');
  eq(r.gained, 500 * 21, 'shatter gains +500 x21 = 10500');
  eq(s.score, before + 10500, 'score rises by the shatter gain');
  eq(s.shards, 71 - COSTS.shatter, 'shatter costs 5 shards');
  eq(s.shatters, 2, 'shatters count rises to 2');
  ok(!s.frozen.includes('rock-a'), 'shattered rock leaves the frozen list');
}
{
  // Shatter refuses when the rock is not frozen.
  const s = freshState();
  const r = shatterRock(s, 'rock-c');
  ok(!r.ok, 'shatter refuses an unfrozen rock');
  eq(r.reason, 'NOT FROZEN', 'refusal reason is NOT FROZEN');
  eq(r.gained, 0, 'a refused shatter gains nothing');
  eq(s.score, 112400, 'a refused shatter leaves the score alone');
}
{
  // Shatter refuses when broke.
  const s = freshState();
  s.shards = 3;
  const r = shatterRock(s, 'rock-a');
  ok(!r.ok, 'shatter refuses when broke');
  eq(s.shards, 3, 'broke shatter leaves shards alone');
}
eq(freezeHeadline(21), 'FREEZE 3 ROCKS → SHATTER +500 ×21', 'freeze headline');
eq(shatterLine(21), 'SHATTER +500 ×21', 'shatter line');
eq(frozenLabel({ frozen: ['a', 'b'] }), 'FROZEN 2/3', 'frozen label');
eq(shattersLabel({ shatters: 1 }), 'SHATTERS 1/3', 'shatters label');
ok(isPerfectFreeze(1.5), '1.5s is perfect');
ok(!isPerfectFreeze(1.6), '1.6s is not perfect');
{
  const m = shatterMath(112400, 18900);
  eq(m.withShatter, 112400, 'shatter math with');
  eq(m.withoutShatter, 93500, 'shatter math without');
}

// --- 4. Pick cards and the set bonus ----------------------------------------
eq(PICKS.length, 3, '3 pick cards');
eq(PICKS[0].name, 'CHEAPER FREEZE', 'card 1 is CHEAPER FREEZE');
eq(PICKS[0].cost, 10, 'cheaper freeze costs 10');
eq(PICKS[1].name, '+1 FREEZE SLOT', 'card 2 is +1 FREEZE SLOT');
eq(PICKS[1].cost, 20, '+1 slot costs 20');
eq(PICKS[2].name, 'CHEAPER SHATTER', 'card 3 is CHEAPER SHATTER');
eq(PICKS[2].cost, 3, 'cheaper shatter costs 3');
eq(SET_BONUS, 'TWO FREEZE CARDS — FREEZE LASTS +2s', 'set bonus text');
ok(hasSetBonus(['1', '2']), 'two freeze cards earn the set bonus');
ok(!hasSetBonus(['1']), 'one freeze card does not');
ok(!hasSetBonus(['3']), 'a shatter card alone does not');
{
  const s = freshState();
  eq(freezeSeconds(s, []), 4, 'freeze is 4s with no bonus');
  eq(freezeSeconds(s, ['1', '2']), 6, 'freeze is 6s with the set bonus');
  s.bossPhase = 'DEVOUR';
  eq(freezeSeconds(s, []), 2, 'freeze is 2s in DEVOUR');
  eq(freezeSeconds(s, ['1', '2']), 3, 'freeze is 3s in DEVOUR with the bonus');
}
{
  const s = freshState();
  const left = buyPick(s, '1');
  eq(left, 71 - 10, 'buying card 1 leaves 61 shards');
  const broke = buyPick({ shards: 5 }, '2');
  eq(broke, null, 'buying a card when broke returns null');
  eq(buyPick(s, '9'), null, 'an unknown card key returns null');
}

// --- 5. BURST and ORBIT LOCK (family defaults) -------------------------------
{
  const s = freshState();
  const r = burst(s);
  ok(r.ok, 'burst succeeds');
  eq(s.shards, 71 - COSTS.burst, 'burst costs 10 shards');
  const r2 = burst(s);
  ok(!r2.ok, 'burst refuses twice (not ready)');
  eq(r2.reason, 'BURST NOT READY', 'burst refusal names readiness');
}
{
  const s = freshState();
  s.shards = 5;
  const r = burst(s);
  ok(!r.ok, 'burst refuses when broke');
  eq(s.shards, 5, 'broke burst leaves shards alone');
}
{
  const s = freshState();
  const r = orbitLock(s);
  ok(r.ok, 'orbit lock succeeds');
  eq(s.shards, 71 - COSTS.lock, 'lock costs 5 shards');
  const r2 = orbitLock(s);
  ok(!r2.ok, 'lock refuses twice (not ready)');
}

// --- 6. Damage: rock, flare, shard, multiplier -------------------------------
{
  const s = freshState();
  rockHit(s);
  eq(s.hull, 74 - 15, 'rock hit costs 15 hull');
  eq(s.multiplier, 1, 'rock hit resets the multiplier to x1');
  ok(!s.over, 'one rock hit does not end the run');
}
{
  const s = freshState();
  s.hull = 15;
  rockHit(s);
  eq(s.hull, 0, 'hull floors at 0');
  ok(s.over, 'hull 0 ends the run');
  eq(s.overReason, 'HULL BREACHED', 'over reason is HULL BREACHED');
}
{
  const s = freshState();
  flareHit(s);
  eq(s.hull, 74 - 10, 'flare costs 10 hull');
  eq(s.multiplier, 21, 'flare leaves the multiplier untouched');
}
{
  const s = freshState();
  s.multiplier = 7;
  const gained = collectShard(s);
  eq(gained, 700, 'a shard pays +100 x multiplier');
  eq(s.score, 112400 + 700, 'score rises by the shard gain');
  eq(s.shards, 72, 'collecting a shard adds one shard');
}
{
  const s = freshState();
  s.multiplier = 20;
  eq(raiseMultiplier(s), 21, 'multiplier rises to the x21 cap');
  eq(raiseMultiplier(s), 21, 'multiplier never passes x21');
}
{
  // A refused action after the run ends changes nothing.
  const s = freshState();
  s.over = true;
  const r = freezeRock(s, 'rock-c', 0.5);
  ok(!r.ok, 'freeze refuses after the run ends');
  eq(r.reason, 'RUN OVER', 'post-run refusal names the run');
}

// --- 7. Boss: PULL 8s -> DEVOUR 4s -> COOL 6s --------------------------------
{
  const s = freshState();
  eq(s.bossPhase, 'PULL', 'boss starts in PULL');
  eq(s.bossPhaseSecondsLeft, 8, 'PULL lasts 8s');
  for (let i = 0; i < 8; i++) tickSecond(s);
  eq(s.bossPhase, 'DEVOUR', 'boss moves to DEVOUR after 8s');
  eq(s.bossPhaseSecondsLeft, 4, 'DEVOUR lasts 4s');
  for (let i = 0; i < 4; i++) tickSecond(s);
  eq(s.bossPhase, 'COOL', 'boss moves to COOL after DEVOUR');
  eq(s.bossPhaseSecondsLeft, 6, 'COOL lasts 6s');
  for (let i = 0; i < 6; i++) tickSecond(s);
  eq(s.bossPhase, 'PULL', 'boss cycles back to PULL');
}
eq(bossPhase({ bossPhase: 'DEVOUR', bossPhaseSecondsLeft: 3 }).phase, 'DEVOUR', 'bossPhase reads the phase');
eq(bossTelegraph({ bossPhase: 'PULL', bossPhaseSecondsLeft: 5 }), 'PULL 5s — ROCKS DRIFT IN', 'PULL telegraph');
eq(bossTelegraph({ bossPhase: 'DEVOUR', bossPhaseSecondsLeft: 2 }), 'DEVOUR 2s — FREEZE LASTS 2s', 'DEVOUR telegraph warns the freeze halves');
eq(bossTelegraph({ bossPhase: 'COOL', bossPhaseSecondsLeft: 6 }), 'COOL 6s — SAFE TO SHATTER', 'COOL telegraph');
eq(flareWarning({ flaresIncoming: 2 }), '2 INCOMING, 5s', 'flare warning');
eq(freezeSecondsInPhase('DEVOUR'), 2, 'freeze is 2s in DEVOUR');
eq(freezeSecondsInPhase('PULL'), 4, 'freeze is 4s in PULL');
{
  const pips = bossHpPips({ bossHp: 5 });
  eq(pips.length, 7, '7 boss HP pips');
  eq(pips.filter((p) => p).length, 5, '5 pips filled at HP 5/7');
}
{
  const s = freshState();
  eq(damageBoss(s), 4, 'boss damage drops HP to 4');
  eq(s.bossHp, 4, 'boss HP is 4 after one hit');
}

// --- 8. Keys -----------------------------------------------------------------
eq(helpLine(), '[F] FREEZE 15 · [S] SHATTER 5 · [B] BURST 10 · [O] LOCK 5', 'help line lists all four keys');
{
  const s = freshState();
  const fb = handlePlayKey(s, 'f');
  eq(fb, 'FROZEN — 4s', 'F freezes a rock');
  eq(s.frozen.length, 3, 'F leaves 3 rocks frozen');
}
{
  const s = freshState();
  const fb = handlePlayKey(s, 's');
  eq(fb, 'SHATTER +10500', 'S shatters for +10500');
}
{
  const s = freshState();
  eq(handlePlayKey(s, 'b'), 'BURST!', 'B bursts');
  eq(handlePlayKey(s, 'o'), 'ORBIT LOCKED', 'O locks the orbit');
  eq(handlePlayKey(s, 'x'), '', 'an unknown key does nothing');
}
eq(handlePickKey('1'), '1', 'pick key 1');
eq(handlePickKey('2'), '2', 'pick key 2');
eq(handlePickKey('3'), '3', 'pick key 3');
eq(handlePickKey('4'), '', 'pick key 4 is not a card');
ok(isRestart('Enter'), 'Enter restarts');
ok(!isRestart(' '), 'space does not restart');
ok(isPause('p'), 'P pauses');
ok(isPause('P'), 'capital P pauses');

// --- 9. Physics and the deterministic world -----------------------------------
{
  const a = rng(241202);
  const b = rng(241202);
  eq(a(), b(), 'same seed gives the same first number');
  eq(a(), b(), 'same seed gives the same second number');
}
eq(orbitAngle(0, 1, 0.5), 0.5, 'orbit angle advances with pull');
deepEq(orbitPoint(0, 0, 10, 0), { x: 10, y: 0 }, 'orbit point at angle 0');
ok(pullStrength(200, 50) > 0, 'pull is positive outside the planet');
eq(pullStrength(50, 50), 0, 'pull is zero inside the planet');
eq(distance(0, 0, 3, 4), 5, 'distance 3-4-5');
{
  const t = pushTrail([], { x: 1, y: 2 }, 3);
  eq(t.length, 1, 'trail grows by one');
  const t2 = pushTrail(pushTrail(pushTrail(t, { x: 2, y: 2 }, 3), { x: 3, y: 2 }, 3), { x: 4, y: 2 }, 3);
  eq(t2.length, 3, 'trail caps at max length');
}
{
  const rock = { x: 100, y: 100 };
  deepEq(rockStep(rock, true, 1), { x: 100, y: 100 }, 'a frozen rock does not move');
  const moved = rockStep(rock, false, 1);
  ok(moved.x < 100 && moved.y > 100, 'a live rock drifts down-left');
}
{
  const pts = scatter(241202, 10, 40);
  eq(pts.length, 10, 'scatter returns n points');
  ok(pts.every((p) => p.x >= 40 && p.x <= 1240), 'scatter stays inside the frame');
}
{
  const w1 = buildWorld();
  const w2 = buildWorld();
  eq(w1.crystals.length, 42, '42 ice crystals');
  eq(w1.snow.length, 130, '130 snow dots');
  eq(w1.shards.length, 26, '26 frozen shards');
  eq(w1.frost.length, 4, '4 frost frame patches');
  eq(w1.planets.length, 3, '3 planets');
  eq(w1.rocks.length, 3, '3 rocks');
  deepEq(w1.crystals[0], w2.crystals[0], 'world is deterministic: first crystal identical');
  deepEq(w1.snow[5], w2.snow[5], 'world is deterministic: snow identical');
}
eq(crystals().length, 42, 'crystals() returns 42');
eq(snow().length, 130, 'snow() returns 130');
eq(frozenShards().length, 26, 'frozenShards() returns 26');
eq(frostFrame().length, 4, 'frostFrame() returns 4');

// --- 10. 600 frames, finite ----------------------------------------------------
{
  const s = freshState();
  for (let f = 0; f < 600; f++) {
    if (f % 60 === 0) tickSecond(s);
    if (f % 600 === 0) raiseMultiplier(s);
  }
  ok(s.timerSeconds >= 0, '600 frames leave the timer non-negative');
  eq(s.timerSeconds, 51 - 10, '600 frames tick 10 seconds off the clock');
  ok(Number.isFinite(s.score), 'score stays finite over 600 frames');
}

// --- report -------------------------------------------------------------------
if (failed > 0) {
  for (const f of failures) console.error('FAIL: ' + f);
  console.error(passed + ' passed, ' + failed + ' failed');
  process.exit(1);
}
console.log(passed + '/' + (passed + failed) + ' assertions PASS');
