// VOIDSLING v24 "VOID FREEZE" — boss.js
// THE VOID KING. PULL 8s, DEVOUR 4s, COOL 6s — the family's boss clock.
// The telegraphs tell the player what is coming; the freeze window halves in
// DEVOUR, so the safe window shrinks exactly when the boss is most dangerous.

import { BOSS } from './config.js';

export function bossName() {
  return BOSS.name;
}

// The boss clock: which phase, how many seconds are left in it.
export function bossPhase(state) {
  return { phase: state.bossPhase, secondsLeft: state.bossPhaseSecondsLeft };
}

// The telegraph line the HUD prints under the boss, so the player can plan
// the freeze around it.
export function bossTelegraph(state) {
  if (state.bossPhase === 'PULL') {
    return 'PULL ' + state.bossPhaseSecondsLeft + 's — ROCKS DRIFT IN';
  }
  if (state.bossPhase === 'DEVOUR') {
    return 'DEVOUR ' + state.bossPhaseSecondsLeft + 's — FREEZE LASTS 2s';
  }
  return 'COOL ' + state.bossPhaseSecondsLeft + 's — SAFE TO SHATTER';
}

// Flares: the second threat. Two incoming, five seconds out, shown on the
// cover as a warning the player can answer by freezing or dodging.
export function flareWarning(state) {
  return state.flaresIncoming + ' INCOMING, ' + BOSS.flareSeconds + 's';
}

// Boss HP as pips: 5 filled of 7, drawn under the boss disc.
export function bossHpPips(state) {
  const pips = [];
  for (let i = 0; i < BOSS.hpMax; i++) {
    pips.push(i < state.bossHp);
  }
  return pips;
}

// Boss damage: one hit takes one HP. The ledger row BOSS DAMAGE 10,100 is the
// score the run earned from the two HP it already took (5/7 left).
export function damageBoss(state) {
  if (state.over) return state.bossHp;
  if (state.bossHp > 0) state.bossHp -= 1;
  return state.bossHp;
}

// The DEVOUR warning: during DEVOUR, rocks melt faster — a frozen rock thaws
// in 2s instead of 4s. The freeze module reads this through state.bossPhase.
export function freezeSecondsInPhase(phase) {
  return phase === 'DEVOUR' ? 2 : 4;
}
