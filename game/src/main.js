// VOIDSLING v24 "VOID FREEZE" — main.js
// Game loop. Three screens: play, pick, over. The loop never writes state
// directly — it calls the mutators in state.js and the draw calls in
// render.js. One frame: read input, tick the clock, draw the screen.

import { freshState, tickSecond, rockHit, flareHit, collectShard, raiseMultiplier } from './state.js';
import { drawScreen } from './render.js';
import { handlePlayKey, handlePickKey, isRestart, isPause } from './input.js';
import { buyPick } from './freeze.js';

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const state = freshState();
  let screen = 'play';
  let paused = false;
  let frame = 0;
  let feedback = '';

  function draw() {
    if (screen === 'play') drawScreen(ctx, 'cover');
    else if (screen === 'pick') drawScreen(ctx, 'pick');
    else drawScreen(ctx, 'over');
    if (feedback) {
      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = '#0E1E33';
      ctx.textAlign = 'center';
      ctx.fillText(feedback, 640, 668);
    }
  }

  function step() {
    frame += 1;
    if (paused || screen !== 'play') return;
    // One second of clock every 60 frames; a slingshot pass every 600.
    if (frame % 60 === 0) tickSecond(state);
    if (frame % 600 === 0) raiseMultiplier(state);
    if (state.over) screen = 'over';
  }

  function key(k) {
    if (screen === 'play') {
      if (isPause(k)) {
        paused = !paused;
        return;
      }
      feedback = handlePlayKey(state, k);
      if (state.over) screen = 'over';
    } else if (screen === 'pick') {
      const card = handlePickKey(k);
      if (card) {
        const left = buyPick(state, card);
        feedback = left === null ? 'NOT ENOUGH SHARDS' : 'CARD TAKEN — ' + left + ' SHARDS LEFT';
        screen = 'play';
      }
    } else if (screen === 'over') {
      if (isRestart(k)) {
        screen = 'play';
      }
    }
    draw();
  }

  // The demo hooks the sim uses: a rock hit, a flare hit, a shard pickup.
  // They are the same mutators the keys call — no second path into state.
  function demoRockHit() {
    rockHit(state);
    if (state.over) screen = 'over';
  }

  function demoFlareHit() {
    flareHit(state);
    if (state.over) screen = 'over';
  }

  function demoShard() {
    return collectShard(state);
  }

  return { state, draw, step, key, demoRockHit, demoFlareHit, demoShard };
}

// Browser entry: wire the canvas, the keys, and the frame loop.
if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  const game = createGame(canvas);
  game.draw();
  document.addEventListener('keydown', (e) => game.key(e.key));
  let last = 0;
  function loop(t) {
    if (t - last >= 1000 / 60) {
      game.step();
      game.draw();
      last = t;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
