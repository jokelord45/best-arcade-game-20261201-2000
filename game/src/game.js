// The game state machine and update loop: title, playing, paused, game over.
// One fixed step (1/60s) so a seeded replay is deterministic.
import { COMBO, FIELD, PLAYER, SCORE } from './config.js';
import { makeBullet, makeEnemy, makeEnemyBullet, makeFloater } from './entities.js';
import { nextSpawnDelay, spawnPoint, waveComposition } from './waves.js';
import { angleTo, clamp, dist2, makeRng, range } from './random.js';
import { axis } from './input.js';
import { resolveCollisions } from './collide.js';

export const STEP = 1 / 60;

export function createGame(seed, sound) {
  const rng = makeRng(seed);
  const state = {
    rng, sound,
    seed,
    screen: 'title',
    paused: false,
    time: 0,
    score: 0,
    best: 0,
    lives: PLAYER.lives,
    wave: 0,
    combo: 1,
    comboTimer: 0,
    bestCombo: 1,
    kills: 0,
    grazes: 0,
    coresCollected: 0,
    lastDeath: '',
    player: null,
    bullets: [],
    enemyBullets: [],
    enemies: [],
    cores: [],
    particles: [],
    floaters: [],
    queue: [],
    spawnTimer: 0,
    banner: '',
    bannerT: 0,
    shake: 0,
    stars: [],
    over: false,
  };
  for (let i = 0; i < 170; i += 1) {
    state.stars.push({
      x: rng() * FIELD.width, y: rng() * FIELD.height,
      r: 0.5 + rng() * 1.6, tw: rng() * Math.PI * 2, depth: 0.3 + rng() * 0.7,
    });
  }
  // A few drifters wander the title screen so it is alive, not a still image.
  for (let i = 0; i < 5; i += 1) {
    const e = makeEnemy('drifter', range(rng, 80, FIELD.width - 80), range(rng, 80, FIELD.height - 80), 1);
    e.state = 'drift';
    state.enemies.push(e);
  }
  try {
    state.best = Number(window.localStorage.getItem('voidbreak-best') || 0) || 0;
  } catch {
    state.best = 0;
  }
  return state;
}

export function startGame(state) {
  state.screen = 'play';
  state.paused = false;
  state.time = 0;
  state.score = 0;
  state.lives = PLAYER.lives;
  state.wave = 0;
  state.combo = 1;
  state.comboTimer = 0;
  state.bestCombo = 1;
  state.kills = 0;
  state.grazes = 0;
  state.coresCollected = 0;
  state.lastDeath = '';
  state.over = false;
  state.player = {
    x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0,
    angle: -Math.PI / 2, radius: PLAYER.radius,
    fireCooldown: 0, invuln: 0, alive: true, thrust: 0,
  };
  state.bullets = [];
  state.enemyBullets = [];
  state.enemies = [];
  state.cores = [];
  state.particles = [];
  state.floaters = [];
  state.queue = [];
  state.spawnTimer = 0;
  state.banner = '';
  state.bannerT = 0;
  startWave(state);
}

function startWave(state) {
  state.wave += 1;
  state.queue = waveComposition(state.wave);
  state.spawnTimer = 0.6;
  state.banner = `WAVE ${state.wave}`;
  state.bannerT = 1.6;
  state.sound.wave();
}

function updatePlayer(state, input, dt) {
  const p = state.player;
  if (!p.alive) return;
  const ax = axis(input, 'ArrowLeft', 'ArrowRight') + axis(input, 'KeyA', 'KeyD');
  const ay = axis(input, 'ArrowUp', 'ArrowDown') + axis(input, 'KeyW', 'KeyS');
  const len = Math.hypot(ax, ay) || 1;
  p.vx += (ax / len) * PLAYER.accel * dt * (ax !== 0 || ay !== 0 ? 1 : 0);
  p.vy += (ay / len) * PLAYER.accel * dt * (ax !== 0 || ay !== 0 ? 1 : 0);
  p.vx *= Math.pow(PLAYER.drag, dt * 60);
  p.vy *= Math.pow(PLAYER.drag, dt * 60);
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * PLAYER.maxSpeed;
  }
  p.x = clamp(p.x + p.vx * dt, p.radius, FIELD.width - p.radius);
  p.y = clamp(p.y + p.vy * dt, p.radius, FIELD.height - p.radius);
  p.thrust = speed / PLAYER.maxSpeed;

  // Aim at the mouse; without a mouse, aim at the nearest enemy.
  let aimX = input.mouse.x;
  let aimY = input.mouse.y;
  if (!input.mouse.moved) {
    let best = null;
    let bestD = Infinity;
    for (const e of state.enemies) {
      const d = dist2(e.x, e.y, p.x, p.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (best) { aimX = best.x; aimY = best.y; }
  }
  p.angle = angleTo(p.x, p.y, aimX, aimY);

  p.fireCooldown -= dt;
  p.invuln = Math.max(0, p.invuln - dt);
  const firing = input.mouse.down || input.keys.has('Space');
  if (firing && p.fireCooldown <= 0) {
    p.fireCooldown = PLAYER.fireInterval;
    const bx = p.x + Math.cos(p.angle) * (p.radius + 6);
    const by = p.y + Math.sin(p.angle) * (p.radius + 6);
    state.bullets.push(makeBullet(bx, by, p.angle, PLAYER.bulletSpeed));
    state.sound.shoot();
  }
}

function updateEnemy(state, e, dt) {
  const p = state.player;
  e.t += dt;
  e.flash = Math.max(0, e.flash - dt);
  e.grazed = Math.max(0, e.grazed - dt);
  e.stateT += dt;
  const toPlayer = p && p.alive ? angleTo(e.x, e.y, p.x, p.y) : 0;

  if (e.kind === 'drifter' || e.state === 'drift') {
    e.vx += Math.cos(toPlayer) * e.speed * 0.6 * dt;
    e.vy += Math.sin(toPlayer) * e.speed * 0.6 * dt;
  } else if (e.kind === 'dart') {
    if (e.state === 'enter') {
      e.vx += Math.cos(toPlayer) * e.speed * dt;
      e.vy += Math.sin(toPlayer) * e.speed * dt;
      if (e.stateT > 1.2) { e.state = 'windup'; e.stateT = 0; }
    } else if (e.state === 'windup') {
      e.vx *= 0.9;
      e.vy *= 0.9;
      if (e.stateT > 0.5) {
        e.state = 'lunge';
        e.stateT = 0;
        e.vx = Math.cos(toPlayer) * 520;
        e.vy = Math.sin(toPlayer) * 520;
      }
    } else if (e.state === 'lunge') {
      if (e.stateT > 0.45) { e.state = 'enter'; e.stateT = 0; }
    }
  } else if (e.kind === 'splitter') {
    e.vx += Math.cos(toPlayer + Math.sin(e.t * 1.3) * 0.8) * e.speed * dt;
    e.vy += Math.sin(toPlayer + Math.sin(e.t * 1.3) * 0.8) * e.speed * dt;
  } else if (e.kind === 'mini') {
    e.vx += Math.cos(toPlayer) * e.speed * 1.4 * dt;
    e.vy += Math.sin(toPlayer) * e.speed * 1.4 * dt;
  } else if (e.kind === 'weaver') {
    const strafe = toPlayer + Math.PI / 2;
    e.vx += (Math.cos(toPlayer) * 0.5 + Math.cos(strafe) * Math.sin(e.t * 2.2)) * e.speed * dt;
    e.vy += (Math.sin(toPlayer) * 0.5 + Math.sin(strafe) * Math.sin(e.t * 2.2)) * e.speed * dt;
    if (e.stateT > 2.4 && p && p.alive) {
      e.stateT = 0;
      state.enemyBullets.push(makeEnemyBullet(e.x, e.y, toPlayer));
    }
  } else if (e.kind === 'warden') {
    e.vx += Math.cos(toPlayer) * e.speed * 0.5 * dt;
    e.vy += Math.sin(toPlayer) * e.speed * 0.5 * dt;
    if (e.stateT > 1.8 && p && p.alive) {
      e.stateT = 0;
      for (let i = 0; i < 8; i += 1) {
        state.enemyBullets.push(makeEnemyBullet(e.x, e.y, (i / 8) * Math.PI * 2 + e.t));
      }
      state.sound.boom();
    }
  }

  const sp = Math.hypot(e.vx, e.vy);
  const cap = e.kind === 'dart' && e.state === 'lunge' ? 560 : e.speed * 1.6;
  if (sp > cap) {
    e.vx = (e.vx / sp) * cap;
    e.vy = (e.vy / sp) * cap;
  }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  // Enemies bounce off the walls instead of leaving the arena.
  if (e.x < e.radius) { e.x = e.radius; e.vx = Math.abs(e.vx); }
  if (e.x > FIELD.width - e.radius) { e.x = FIELD.width - e.radius; e.vx = -Math.abs(e.vx); }
  if (e.y < e.radius) { e.y = e.radius; e.vy = Math.abs(e.vy); }
  if (e.y > FIELD.height - e.radius) { e.y = FIELD.height - e.radius; e.vy = -Math.abs(e.vy); }
}

function updateCores(state, dt) {
  const p = state.player;
  for (const core of state.cores) {
    core.life -= dt;
    core.pulse += dt * 6;
    if (core.life <= 0) { core.dead = true; continue; }
    if (p && p.alive) {
      const d2 = dist2(core.x, core.y, p.x, p.y);
      if (d2 < 120 * 120) {
        const a = angleTo(core.x, core.y, p.x, p.y);
        core.vx += Math.cos(a) * 900 * dt;
        core.vy += Math.sin(a) * 900 * dt;
      }
    }
    core.vx *= 0.96;
    core.vy *= 0.96;
    core.x += core.vx * dt;
    core.y += core.vy * dt;
  }
}

function sweep(list) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i].dead) list.splice(i, 1);
  }
}

export function updateGame(state, input, dt) {
  state.time += dt;
  for (const star of state.stars) {
    star.tw += dt;
  }
  // Title screen: drifters wander, nothing else runs.
  if (state.screen === 'title') {
    for (const e of state.enemies) updateEnemy(state, e, dt);
    updateParticles(state, dt);
    return;
  }
  if (state.screen === 'over') {
    updateParticles(state, dt);
    return;
  }
  if (state.paused) return;

  // Combo window.
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.shake = Math.max(0, state.shake - dt * 30);

  updatePlayer(state, input, dt);

  // Spawning.
  if (state.queue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = nextSpawnDelay(state.wave);
      const kind = state.queue.shift();
      const at = spawnPoint(state);
      state.enemies.push(makeEnemy(kind, at.x, at.y, state.wave));
    }
  } else if (state.enemies.length === 0 && state.screen === 'play') {
    state.score += SCORE.waveBonus * state.wave;
    state.floaters.push(makeFloater(FIELD.width / 2, FIELD.height / 2 - 40, `WAVE BONUS +${SCORE.waveBonus * state.wave}`, '#7dffce'));
    startWave(state);
  }

  for (const e of state.enemies) updateEnemy(state, e, dt);

  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) b.dead = true;
  }
  for (const b of state.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) b.dead = true;
  }

  updateCores(state, dt);
  resolveCollisions(state);

  sweep(state.bullets);
  sweep(state.enemyBullets);
  sweep(state.enemies);
  sweep(state.cores);
  updateParticles(state, dt);

  for (const f of state.floaters) {
    f.life -= dt;
    f.y -= 24 * dt;
    if (f.life <= 0) f.dead = true;
  }
  sweep(state.floaters);

  if (state.screen === 'over') {
    try {
      window.localStorage.setItem('voidbreak-best', String(state.best));
    } catch {
      // Best score is a nicety; storage failing never breaks the game.
    }
  }
  state.sound.music(dt, state.screen === 'play');
}

function updateParticles(state, dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.98;
    pt.vy *= 0.98;
    pt.life -= dt;
    if (pt.life <= 0) pt.dead = true;
  }
  sweep(state.particles);
}
