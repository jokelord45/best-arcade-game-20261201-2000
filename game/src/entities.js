// Factories for everything that moves: the player ship, bullets, enemies,
// score cores, particles and floating score text. Plain objects, no classes,
// so the update loop stays a flat scan.
import { COLORS, ENEMY } from './config.js';

export function makePlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    radius: 14, fireCooldown: 0, invuln: 0, alive: true, thrust: 0,
  };
}

export function makeBullet(x, y, angle, speed) {
  return {
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: 4, life: 1.1, dead: false,
  };
}

export function makeEnemyBullet(x, y, angle) {
  return {
    x, y, vx: Math.cos(angle) * 150, vy: Math.sin(angle) * 150,
    radius: 6, life: 5, dead: false,
  };
}

export function makeEnemy(kind, x, y, wave) {
  const spec = ENEMY[kind];
  const hpBonus = kind === 'warden' ? Math.floor(wave / 5) : 0;
  return {
    kind, x, y, vx: 0, vy: 0,
    radius: spec.radius, hp: spec.hp + hpBonus, maxHp: spec.hp + hpBonus,
    speed: spec.speed * (1 + Math.min(wave - 1, 8) * 0.04),
    score: spec.score,
    t: 0, phase: Math.random() * Math.PI * 2,
    state: 'enter', stateT: 0, tx: x, ty: y,
    grazed: 0, flash: 0, dead: false,
    color: COLORS[kind] || '#ffffff',
  };
}

export function makeCore(x, y, rng) {
  const angle = rng() * Math.PI * 2;
  const speed = 40 + rng() * 60;
  return {
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: 7, life: 8, dead: false, pulse: rng() * Math.PI * 2,
  };
}

export function makeParticle(x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    parts.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
      radius: 1 + Math.random() * 3, life: 0.4 + Math.random() * 0.5,
      maxLife: 0.9, color, dead: false,
    });
  }
  return parts;
}

export function makeFloater(x, y, text, color) {
  return { x, y, text, color, life: 1.1, dead: false };
}

export function burst(state, x, y, color, count, speed) {
  state.particles.push(...makeParticle(x, y, color, count, speed));
}

export function spawnCores(state, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    state.cores.push(makeCore(x, y, state.rng));
  }
}
