// VOIDBREAK boot: canvas setup, the frame loop, screen keys, and the debug
// hook the playtest reads (window.__voidbreak). A ?shot= query stages a
// screenshot scene instead of starting the title screen.
import { FIELD } from './config.js';
import { createGame, startGame, updateGame, STEP } from './game.js';
import { createInput, consumePress } from './input.js';
import { createSoundBank } from './audio.js';
import { render } from './render.js';
import { stageScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const sound = createSoundBank();
const input = createInput(canvas);

let state;
if (shot) {
  state = stageScene(shot, seed, sound);
  window.__shotReady = true;
} else {
  state = createGame(seed, sound);
}

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.floor(FIELD.width * scale);
  canvas.height = Math.floor(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}
window.addEventListener('resize', resize);
resize();

function setStatus(text) {
  if (status.textContent !== text) status.textContent = text;
}

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) {
    // Screen keys.
    if (consumePress(input, 'Enter')) {
      sound.unlock();
      if (state.screen === 'title') startGame(state);
    }
    if (consumePress(input, 'KeyR')) {
      sound.unlock();
      if (state.screen === 'play' || state.screen === 'over') startGame(state);
    }
    if (consumePress(input, 'KeyP')) {
      if (state.screen === 'play') state.paused = !state.paused;
    }
    if (consumePress(input, 'KeyM')) {
      sound.setMuted(!sound.isMuted());
    }
    if (consumePress(input, 'Space') && state.screen === 'title') {
      sound.unlock();
      startGame(state);
    }
    acc += dt;
    while (acc >= STEP) {
      updateGame(state, input, STEP);
      acc -= STEP;
    }
    if (state.screen === 'title') setStatus('VOIDBREAK. Press Enter to launch.');
    else if (state.screen === 'over') setStatus(`Game over. Final score ${state.score}. Press R to fly again.`);
    else if (state.paused) setStatus('Paused. Press P to resume.');
    else setStatus(`Score ${state.score}. Wave ${state.wave}. Ships ${state.lives}.`);
  }
  const scaleX = canvas.width / FIELD.width;
  const scaleY = canvas.height / FIELD.height;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The playtest's window into the live game: plain numbers, no functions.
window.__voidbreak = {
  get screen() { return state.screen; },
  get score() { return state.score; },
  get best() { return state.best; },
  get lives() { return state.lives; },
  get wave() { return state.wave; },
  get combo() { return state.combo; },
  get kills() { return state.kills; },
  get grazes() { return state.grazes; },
  get cores() { return state.cores.length; },
  get enemies() { return state.enemies.filter((e) => !e.dead).length; },
  get paused() { return state.paused; },
  get player() {
    const p = state.player;
    return p ? { x: p.x, y: p.y, alive: p.alive } : null;
  },
  get over() { return state.screen === 'over'; },
  get lastDeath() { return state.lastDeath; },
};
