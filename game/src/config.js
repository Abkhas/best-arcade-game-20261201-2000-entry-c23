// VOIDSLING v24 "VOID FREEZE" — config.js
// The frozen save, the ledger, the costs, the field, the boss, the palette.
// One job: hold every number the game and the renders agree on. Nothing here moves.

export const SAVE = Object.freeze({
  wave: 5,
  wavesTotal: 12,
  waveName: 'FREEZE',
  score: 112400,
  best: 115200,
  runs: 51,
  lives: 8,
  shards: 71,
  hull: 74,
  frozen: 2,
  frozenSlots: 3,
  shatters: 1,
  shatterSlots: 3,
  multiplier: 21,
  bossHp: 5,
  bossHpMax: 7,
  timerSeconds: 51,
});

// The ledger. Every row is a number the run earned; the total is the score.
// Verified with Python before rendering: the seven rows sum to exactly 112,400.
export const LEDGER = Object.freeze([
  { label: 'SLINGSHOT CHAIN', value: 28600 },
  { label: 'STAR SHARDS', value: 21300 },
  { label: 'SHATTER BONUS', value: 18900 },
  { label: 'PERFECT FREEZES', value: 13400 },
  { label: 'WAVE CLEARS', value: 11200 },
  { label: 'BOSS DAMAGE', value: 10100 },
  { label: 'FLARE DODGES', value: 8900 },
]);
export const LEDGER_TOTAL = 112400;
// The score without the one shatter already used: 112,400 - 18,900 = 93,500.
// The game-over screen prints both, so the two-step payoff is arithmetic.
export const WITHOUT_SHATTER = 93500;

export const COSTS = Object.freeze({
  freeze: 15, // shards, freezes up to FREEZE_SLOTS rocks
  shatter: 5, // shards, shatters one frozen rock for +500 x multiplier
  burst: 10, // shards, family default
  lock: 5, // shards, family default
});

export const FREEZE_RULE = Object.freeze({
  slots: 3, // at most 3 rocks frozen at once
  seconds: 4, // a freeze lasts 4s
  devourSeconds: 2, // ...only 2s while the boss is in DEVOUR
  shatterBonus: 500, // +500 x current multiplier per shatter
  multiplierCap: 21, // the multiplier never passes x21; the save sits at the cap
  perfectWindowSeconds: 1.5, // freezing a rock inside 1.5s of its closest approach counts PERFECT
});

// The field. Positions are fractions of the 1280x720 frame so the canvas
// renderer and the Pillow renderer agree exactly. Seed 241202 drives every
// scattered element (crystals, snow, shards) in both renderers.
export const FIELD = Object.freeze({
  width: 1280,
  height: 720,
  seed: 241202,
  planets: Object.freeze([
    { name: 'GLACIER', x: 0.72, y: 0.42, r: 92, fill: '#BFD9EE', rim: '#7FA8CF', label: 'GLACIER' },
    { name: 'RIME', x: 0.22, y: 0.62, r: 74, fill: '#D6E6F5', rim: '#9DBEDD', label: 'RIME' },
    { name: 'FROST', x: 0.55, y: 0.74, r: 58, fill: '#A9C6E4', rim: '#6E97C2', label: 'FROST' },
  ]),
  // Rocks: two frozen (blue-ice, faceted), one live (dark slate, still a threat).
  rocks: Object.freeze([
    { id: 'rock-a', x: 560, y: 300, r: 26, frozen: true },
    { id: 'rock-b', x: 600, y: 430, r: 24, frozen: true },
    { id: 'rock-c', x: 420, y: 560, r: 22, frozen: false },
  ]),
  boss: Object.freeze({ name: 'THE VOID KING', x: 1120, y: 185, r: 60 }),
  comet: Object.freeze({ x: 820, y: 380, r: 13 }),
  // The comet's trail: a slingshot arc from the upper-left, bending past GLACIER.
  trail: Object.freeze([
    [170, 110], [280, 190], [420, 230], [560, 260], [680, 305],
    [760, 340], [800, 365], [820, 380],
  ]),
  crystals: 42, // scattered ice crystals across the field
  snow: 130, // drifting snow dots
  shards: 26, // glittering frozen shards near the frozen rocks
});

// The boss clock. Same VOID KING as the family: PULL 8s, DEVOUR 4s, COOL 6s.
// During DEVOUR the freeze window halves (FREEZE_RULE.devourSeconds) and rocks
// melt faster — the safe window shrinks exactly when the boss is most dangerous.
export const BOSS = Object.freeze({
  name: 'THE VOID KING',
  hp: 5,
  hpMax: 7,
  phases: Object.freeze([
    { name: 'PULL', seconds: 8 },
    { name: 'DEVOUR', seconds: 4 },
    { name: 'COOL', seconds: 6 },
  ]),
  flaresIncoming: 2,
  flareSeconds: 5,
});

// Ice-blue + silver. A COLD palette — the family's first. The field is LIGHT
// (pale ice sky), the text is deep frost-navy, the boss is a dark disc: high
// contrast on both routes, and dense by construction.
export const PALETTE = Object.freeze({
  skyTop: '#C9DCEF',
  skyBottom: '#E9F1F8',
  ink: '#0E1E33', // deep frost-navy: all text, the comet
  ice: '#7FB8E8', // frozen rock fill, freeze flash
  iceDeep: '#4E8CC4', // frozen rock facets
  silver: '#C7D3DE', // rims, frost
  frostWhite: '#F4F8FB', // snow, frost on the frame
  bossFill: '#16283F', // the VOID KING disc
  bossRim: '#C7D3DE',
  accent: '#2E6DA8', // the multiplier, the freeze headline
  danger: '#B03A2E', // hull warnings, the game-over title
  panel: '#FFFFFF', // cards and panels sit on white, ink text
  panelEdge: '#9DBEDD',
});

export const PICKS = Object.freeze([
  { key: '1', name: 'CHEAPER FREEZE', cost: 10, text: 'FREEZE costs 10 shards, not 15.', effect: 'Every freeze still lasts 4s.' },
  { key: '2', name: '+1 FREEZE SLOT', cost: 20, text: 'Freeze up to 4 rocks at once.', effect: 'Four frozen rocks at once.' },
  { key: '3', name: 'CHEAPER SHATTER', cost: 3, text: 'SHATTER costs 3 shards, not 5.', effect: 'Every shatter still pays +500 ×21.' },
]);
// Set bonus, earned by holding any two FREEZE cards: the freeze lasts longer.
export const SET_BONUS = 'TWO FREEZE CARDS — FREEZE LASTS +2s';

export const CONTROLS = Object.freeze({
  freeze: 'F', // F is FREEZE, S is SHATTER, B is BURST, O is ORBIT LOCK — all distinct
  shatter: 'S',
  burst: 'B',
  lock: 'O',
  pick1: '1',
  pick2: '2',
  pick3: '3',
  restart: 'Enter',
  pause: 'P',
});
