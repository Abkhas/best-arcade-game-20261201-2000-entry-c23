// VOIDSLING v24 "VOID FREEZE" — freeze.js
// The interlock: freeze a rock, shatter it for the bonus. One sharp verb with
// a visible two-step payoff. Everything here is about that verb.

import { COSTS, FREEZE_RULE, PICKS, SET_BONUS } from './config.js';
import { freezeRock, shatterRock } from './state.js';

// The freeze headline the cover prints: the verb and its payoff in one line.
export function freezeHeadline(multiplier) {
  return 'FREEZE 3 ROCKS → SHATTER +' + FREEZE_RULE.shatterBonus + ' ×' + multiplier;
}

// The shatter line the moment shot prints: one frozen rock breaking.
export function shatterLine(multiplier) {
  return 'SHATTER +' + FREEZE_RULE.shatterBonus + ' ×' + multiplier;
}

// How many rocks are frozen right now, as the HUD prints it.
export function frozenLabel(state) {
  return 'FROZEN ' + state.frozen.length + '/' + FREEZE_RULE.slots;
}

export function shattersLabel(state) {
  return 'SHATTERS ' + state.shatters + '/' + 3;
}

// A freeze that lands within the perfect window of a rock's closest approach
// counts PERFECT: it is worth a ledger row (PERFECT FREEZES 13,400).
export function isPerfectFreeze(secondsSinceClosest) {
  return secondsSinceClosest <= FREEZE_RULE.perfectWindowSeconds;
}

// The pick cards. Three priced choices, one set bonus. The cards are the
// game's only shop: cheaper freeze, one more freeze slot, cheaper shatter.
export function pickCards() {
  return PICKS;
}

export function setBonus() {
  return SET_BONUS;
}

// Buying a pick card: the card's cost in shards, refused when broke.
// Returns the new shard count, or null on refusal.
export function buyPick(state, key) {
  const card = PICKS.find((c) => c.key === key);
  if (!card) return null;
  if (state.shards < card.cost) return null;
  state.shards -= card.cost;
  return state.shards;
}

// Do the held cards earn the set bonus? Any two FREEZE cards (CHEAPER FREEZE
// or +1 FREEZE SLOT) held at once: FREEZE LASTS +2s.
export function hasSetBonus(heldKeys) {
  const freezeCards = heldKeys.filter((k) => k === '1' || k === '2');
  return freezeCards.length >= 2;
}

// The effective freeze length for this run: 4s, 6s with the set bonus,
// halved to 2s (3s with the bonus) while the boss is in DEVOUR.
export function freezeSeconds(state, heldKeys) {
  const base = FREEZE_RULE.seconds + (hasSetBonus(heldKeys) ? 2 : 0);
  if (state.bossPhase === 'DEVOUR') return Math.max(1, Math.floor(base / 2));
  return base;
}

// The two-step payoff, as arithmetic the game-over screen prints:
// the score with the shatter bonus, and without it.
export function shatterMath(score, shatterBonusTotal) {
  return { withShatter: score, withoutShatter: score - shatterBonusTotal };
}

export { freezeRock, shatterRock, COSTS };
