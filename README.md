# VOID FREEZE — VOIDSLING v24

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-c23/rank.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-c23/reward.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)

A slingshot arcade game in a frozen field. One sharp verb: **FREEZE**.

## The game

The comet slingshots around three ice planets — GLACIER, RIME, FROST — while
THE VOID KING pulls rocks in. **[F] FREEZE** (15 shards) freezes up to 3 rocks
for 4 seconds (2 seconds while the boss is in DEVOUR). **[S] SHATTER** (5 shards)
breaks one frozen rock for **+500 × multiplier**. Freeze now (safe 4s) vs
shatter now (the bonus) vs let a rock pass (save shards, risk a collision).
Every second is a live decision. **[B] BURST** (10) and **[O] ORBIT LOCK** (5)
are the family defaults.

The boss clock is PULL 8s → DEVOUR 4s → COOL 6s. Two flares are always
incoming. A rock hit costs 15 hull and resets the multiplier to ×1; a flare
costs 10 hull and leaves the multiplier alone.

## The save

WAVE 5 OF 12 "FREEZE" — SCORE 112,400 — BEST 115,200 — RUNS 51 — LIVES 8 —
SHARDS 71 — HULL 74% — FROZEN 2/3 — SHATTERS 1/3 — ×21 — BOSS HP 5/7 — 0:51.

## The ledger (sums exactly to 112,400)

- SLINGSHOT CHAIN 28,600
- STAR SHARDS 21,300
- SHATTER BONUS 18,900
- PERFECT FREEZES 13,400
- WAVE CLEARS 11,200
- BOSS DAMAGE 10,100
- FLARE DODGES 8,900
- WITHOUT SHATTER: 93,500

## Controls

[F] FREEZE 15 · [S] SHATTER 5 · [B] BURST 10 · [O] LOCK 5 · [1/2/3] pick a
card · [Enter] restart · [P] pause.

## Play

Open `game/index.html` in a desktop browser (offline, no network). Run the
headless logic test with `node src/sim.js` from `game/`.
