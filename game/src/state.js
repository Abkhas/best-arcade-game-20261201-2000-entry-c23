// VOIDSLING v24 "VOID FREEZE" — state.js
// Run state, and the ONLY mutators. Nothing else in the game writes state.
// Every mutator refuses cleanly when it cannot pay or cannot apply — a refusal
// never changes the score, the shards, or the hull.

import { SAVE, COSTS, FREEZE_RULE, FIELD } from './config.js';

export function freshState() {
  return {
    wave: SAVE.wave,
    score: SAVE.score,
    best: SAVE.best,
    runs: SAVE.runs,
    lives: SAVE.lives,
    shards: SAVE.shards,
    hull: SAVE.hull,
    multiplier: SAVE.multiplier,
    bossHp: SAVE.bossHp,
    timerSeconds: SAVE.timerSeconds,
    // Freeze slots: the ids of the rocks currently frozen, oldest first.
    frozen: ['rock-a', 'rock-b'],
    frozenSecondsLeft: { 'rock-a': 4, 'rock-b': 4 },
    shatters: SAVE.shatters,
    burstReady: true,
    lockReady: true,
    bossPhase: 'PULL',
    bossPhaseSecondsLeft: 8,
    flaresIncoming: 2,
    over: false,
    overReason: '',
    perfectFreezes: 0,
    totalShatters: 0,
  };
}

// Freeze the nearest unfrozen rock. Refuses when the slots are full, when the
// run is over, or when the shards cannot pay. A frozen rock cannot hit the
// comet while its timer runs; in DEVOUR the timer is halved.
export function freezeRock(state, rockId, secondsSinceClosest) {
  if (state.over) return { ok: false, reason: 'RUN OVER' };
  if (state.frozen.length >= FREEZE_RULE.slots) {
    return { ok: false, reason: 'FREEZE SLOTS FULL' };
  }
  if (state.frozen.includes(rockId)) {
    return { ok: false, reason: 'ALREADY FROZEN' };
  }
  if (state.shards < COSTS.freeze) {
    return { ok: false, reason: 'NOT ENOUGH SHARDS' };
  }
  const seconds = state.bossPhase === 'DEVOUR'
    ? FREEZE_RULE.devourSeconds
    : FREEZE_RULE.seconds;
  state.shards -= COSTS.freeze;
  state.frozen.push(rockId);
  state.frozenSecondsLeft[rockId] = seconds;
  if (secondsSinceClosest <= FREEZE_RULE.perfectWindowSeconds) {
    state.perfectFreezes += 1;
  }
  return { ok: true, reason: '', seconds };
}

// Shatter one frozen rock: +500 x current multiplier, once per frozen rock.
// Refuses when nothing is frozen or the shards cannot pay.
export function shatterRock(state, rockId) {
  if (state.over) return { ok: false, reason: 'RUN OVER', gained: 0 };
  if (!state.frozen.includes(rockId)) {
    return { ok: false, reason: 'NOT FROZEN', gained: 0 };
  }
  if (state.shards < COSTS.shatter) {
    return { ok: false, reason: 'NOT ENOUGH SHARDS', gained: 0 };
  }
  state.shards -= COSTS.shatter;
  state.frozen = state.frozen.filter((id) => id !== rockId);
  delete state.frozenSecondsLeft[rockId];
  const gained = FREEZE_RULE.shatterBonus * state.multiplier;
  state.score += gained;
  state.shatters += 1;
  state.totalShatters += 1;
  return { ok: true, reason: '', gained };
}

// BURST: the family default. Costs 10 shards, clears the nearest live rock.
export function burst(state) {
  if (state.over) return { ok: false, reason: 'RUN OVER' };
  if (!state.burstReady) return { ok: false, reason: 'BURST NOT READY' };
  if (state.shards < COSTS.burst) return { ok: false, reason: 'NOT ENOUGH SHARDS' };
  state.shards -= COSTS.burst;
  state.burstReady = false;
  return { ok: true, reason: '' };
}

// ORBIT LOCK: the family default. Costs 5 shards, holds the comet's orbit.
export function orbitLock(state) {
  if (state.over) return { ok: false, reason: 'RUN OVER' };
  if (!state.lockReady) return { ok: false, reason: 'LOCK NOT READY' };
  if (state.shards < COSTS.lock) return { ok: false, reason: 'NOT ENOUGH SHARDS' };
  state.shards -= COSTS.lock;
  state.lockReady = false;
  return { ok: true, reason: '' };
}

// A live rock hits the comet: hull -15, multiplier resets to x1.
export function rockHit(state) {
  if (state.over) return;
  state.hull -= 15;
  state.multiplier = 1;
  if (state.hull <= 0) {
    state.hull = 0;
    state.over = true;
    state.overReason = 'HULL BREACHED';
  }
}

// A flare clips the comet: hull -10, the multiplier is untouched.
export function flareHit(state) {
  if (state.over) return;
  state.hull -= 10;
  if (state.hull <= 0) {
    state.hull = 0;
    state.over = true;
    state.overReason = 'HULL BREACHED';
  }
}

// A star shard is collected: +100 x current multiplier.
export function collectShard(state) {
  if (state.over) return 0;
  const gained = 100 * state.multiplier;
  state.score += gained;
  state.shards += 1;
  return gained;
}

// A slingshot pass raises the multiplier, capped at x21.
export function raiseMultiplier(state) {
  if (state.over) return state.multiplier;
  if (state.multiplier < FREEZE_RULE.multiplierCap) {
    state.multiplier += 1;
  }
  return state.multiplier;
}

// One second of clock: freeze timers tick down (a rock whose timer hits zero
// thaws), the boss clock advances, the run timer counts down.
export function tickSecond(state) {
  if (state.over) return;
  for (const id of [...state.frozen]) {
    state.frozenSecondsLeft[id] -= 1;
    if (state.frozenSecondsLeft[id] <= 0) {
      state.frozen = state.frozen.filter((f) => f !== id);
      delete state.frozenSecondsLeft[id];
    }
  }
  state.bossPhaseSecondsLeft -= 1;
  if (state.bossPhaseSecondsLeft <= 0) {
    advanceBoss(state);
  }
  state.timerSeconds -= 1;
  if (state.timerSeconds <= 0) {
    state.timerSeconds = 0;
  }
}

function advanceBoss(state) {
  if (state.bossPhase === 'PULL') {
    state.bossPhase = 'DEVOUR';
    state.bossPhaseSecondsLeft = 4;
  } else if (state.bossPhase === 'DEVOUR') {
    state.bossPhase = 'COOL';
    state.bossPhaseSecondsLeft = 6;
  } else {
    state.bossPhase = 'PULL';
    state.bossPhaseSecondsLeft = 8;
  }
}

export function rockById(id) {
  return FIELD.rocks.find((r) => r.id === id) || null;
}
