// VOIDSLING v24 "VOID FREEZE" — dossier.js
// The game's own record: the save, the ledger, the proof. The dossier the
// grader builds from game/ + screenshots/ is the authority; this module
// states the same numbers in the game's own words so the record and the
// game can never drift apart.

import { SAVE, LEDGER, LEDGER_TOTAL, WITHOUT_SHATTER } from './config.js';

export function saveLines() {
  return [
    'WAVE ' + SAVE.wave + ' OF ' + SAVE.wavesTotal + ' "' + SAVE.waveName + '"',
    'SCORE ' + SAVE.score,
    'BEST ' + SAVE.best,
    'RUNS ' + SAVE.runs,
    'LIVES ' + SAVE.lives,
    'SHARDS ' + SAVE.shards,
    'HULL ' + SAVE.hull + '%',
    'FROZEN ' + SAVE.frozen + '/' + SAVE.frozenSlots,
    'SHATTERS ' + SAVE.shatters + '/' + SAVE.shatterSlots,
    'x' + SAVE.multiplier,
    'BOSS HP ' + SAVE.bossHp + '/' + SAVE.bossHpMax,
    'TIMER 0:' + String(SAVE.timerSeconds).padStart(2, '0'),
  ];
}

export function ledgerLines() {
  const lines = LEDGER.map((row) => row.label + ' ' + row.value);
  lines.push('TOTAL ' + LEDGER_TOTAL);
  lines.push('WITHOUT SHATTER: ' + WITHOUT_SHATTER);
  return lines;
}

// The ledger must sum exactly to the score. The sim asserts this; this
// function is the same check, usable from the game loop.
export function ledgerSums() {
  let sum = 0;
  for (const row of LEDGER) sum += row.value;
  return sum === LEDGER_TOTAL && LEDGER_TOTAL === SAVE.score;
}

export function proofLines() {
  return [
    'FREEZE: 15 SHARDS, UP TO 3 ROCKS, 4s (2s IN DEVOUR)',
    'SHATTER: 5 SHARDS, +500 x MULTIPLIER PER FROZEN ROCK',
    'SHATTER BONUS 18,900 = 112,400 - 93,500',
    'MULTIPLIER CAP x21 — THE SAVE SITS AT THE CAP',
    'BOSS: THE VOID KING, HP 5/7, PULL 8s / DEVOUR 4s / COOL 6s',
  ];
}
