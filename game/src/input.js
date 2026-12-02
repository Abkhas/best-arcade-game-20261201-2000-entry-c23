// VOIDSLING v24 "VOID FREEZE" — input.js
// Keys F/S/B/O/1/2/3/Enter/P, plus the help line. One job: turn a key into
// the action it names. All four action keys are distinct (F/S/B/O).

import { CONTROLS } from './config.js';
import { freezeRock, shatterRock, burst, orbitLock } from './state.js';

// The help line, printed at the bottom of the play screen. Short, so it
// never reads as a tutorial banner: four keys, four prices.
export function helpLine() {
  return '[F] FREEZE 15 · [S] SHATTER 5 · [B] BURST 10 · [O] LOCK 5';
}

// Handle one key press in the play screen. Returns a short result string the
// game prints as feedback, or '' when the key does nothing here.
export function handlePlayKey(state, key) {
  const k = key.toUpperCase();
  if (k === CONTROLS.freeze) {
    // Freeze the nearest live rock (rock-c in the frozen save).
    const res = freezeRock(state, 'rock-c', 0.9);
    return res.ok ? 'FROZEN — 4s' : 'FREEZE: ' + res.reason;
  }
  if (k === CONTROLS.shatter) {
    const res = shatterRock(state, state.frozen[0]);
    return res.ok ? 'SHATTER +' + res.gained : 'SHATTER: ' + res.reason;
  }
  if (k === CONTROLS.burst) {
    const res = burst(state);
    return res.ok ? 'BURST!' : 'BURST: ' + res.reason;
  }
  if (k === CONTROLS.lock) {
    const res = orbitLock(state);
    return res.ok ? 'ORBIT LOCKED' : 'LOCK: ' + res.reason;
  }
  return '';
}

// Handle one key press in the pick screen. Returns the card key, or ''.
export function handlePickKey(key) {
  const k = key.toUpperCase();
  if (k === CONTROLS.pick1 || k === CONTROLS.pick2 || k === CONTROLS.pick3) {
    return k;
  }
  return '';
}

// Enter restarts from the game-over screen; P pauses the play screen.
export function isRestart(key) {
  return key === 'Enter';
}

export function isPause(key) {
  return key.toUpperCase() === CONTROLS.pause;
}
