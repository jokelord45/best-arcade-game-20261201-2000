// The screenshot scenes behind ?shot=start|play|surge|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot (chase the nearest core, fire at the nearest enemy, keep
// clear of darts), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { FIELD } from './config.js';
import { STEP, createGame, startGame, updateGame } from './game.js';
import { dist2 } from './random.js';

const SAMPLE = STEP;

/** A fake input the autopilot drives instead of the keyboard and mouse. */
function autopilotInput(state, skill) {
  const input = {
    keys: new Set(),
    mouse: { x: 480, y: 200, down: skill.fire, moved: true },
    pressed: new Set(),
  };
  const p = state.player;
  if (!p || !p.alive) return input;
  // Nearest threat and nearest prize.
  let threat = null;
  let threatD = Infinity;
  for (const e of state.enemies) {
    const d = dist2(e.x, e.y, p.x, p.y);
    if (d < threatD) { threatD = d; threat = e; }
  }
  let core = null;
  let coreD = Infinity;
  for (const c of state.cores) {
    const d = dist2(c.x, c.y, p.x, p.y);
    if (d < coreD) { coreD = d; core = c; }
  }
  // Flee a close dart, otherwise chase the nearest core, otherwise the enemy.
  let tx = p.x;
  let ty = p.y;
  if (threat && threat.kind === 'dart' && threatD < 150 * 150 && skill.dodge) {
    tx = p.x + (p.x - threat.x);
    ty = p.y + (p.y - threat.y);
  } else if (core) {
    tx = core.x;
    ty = core.y;
  } else if (threat) {
    tx = threat.x;
    ty = threat.y;
  }
  if (tx > p.x + 8) input.keys.add('KeyD');
  if (tx < p.x - 8) input.keys.add('KeyA');
  if (ty > p.y + 8) input.keys.add('KeyS');
  if (ty < p.y - 8) input.keys.add('KeyW');
  if (threat) {
    input.mouse.x = threat.x;
    input.mouse.y = threat.y;
  }
  return input;
}

function runUntil(state, seconds, skill, done) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    updateGame(state, autopilotInput(state, skill), SAMPLE);
    if (state.screen === 'over') break;
    if (done && done(state)) break;
  }
}

function runSteps(state, seconds, skill) {
  runUntil(state, seconds, skill, null);
}

function fillArena(state, minEnemies, skill) {
  // The autopilot kills fast, so a wave can look empty at a fixed second.
  // Stop firing until enough of the wave has spawned in, then fire briefly so
  // bullets are in flight for the frame.
  const steps = Math.floor(12 / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    updateGame(state, autopilotInput(state, { fire: false, dodge: skill.dodge }), SAMPLE);
    if (state.screen === 'over') return;
    if (state.enemies.length >= minEnemies) break;
  }
  if (state.screen !== 'over') runSteps(state, 0.4, { fire: true, dodge: skill.dodge });
}

function idleSteps(state, seconds) {
  const steps = Math.floor(seconds / SAMPLE);
  const input = { keys: new Set(), mouse: { x: 480, y: 200, down: false, moved: false }, pressed: new Set() };
  for (let i = 0; i < steps; i += 1) updateGame(state, input, SAMPLE);
}

/** Build the staged scene named by ?shot= and return the state to render. */
export function stageScene(shot, seed, sound) {
  const state = createGame(seed, sound);
  if (shot === 'start') {
    idleSteps(state, 2.5);
    return state;
  }
  startGame(state);
  if (shot === 'play') {
    // Stop mid-wave, then top the arena up so the frame is full.
    runUntil(state, 20, { fire: true, dodge: true },
      (s) => s.wave >= 2 && s.enemies.length >= 4);
    fillArena(state, 5, { dodge: true });
    return state;
  }
  if (shot === 'surge') {
    // Stop deep in a later wave, then top the arena up so the frame is full.
    runUntil(state, 60, { fire: true, dodge: true },
      (s) => s.wave >= 4 && s.enemies.length >= 6);
    fillArena(state, 6, { dodge: true });
    return state;
  }
  if (shot === 'end') {
    // A good run first, then a hurried pilot: stops firing and dodging, so the
    // swarm catches up and the game over shows a real final score.
    runSteps(state, 20, { fire: true, dodge: true });
    runSteps(state, 600, { fire: false, dodge: false });
    // If the pilot somehow survived, force the over screen by draining lives.
    if (state.screen !== 'over') {
      state.lives = 0;
      state.player.alive = false;
      state.screen = 'over';
      state.lastDeath = 'dart';
    }
    idleSteps(state, 0.5);
    return state;
  }
  return state;
}
