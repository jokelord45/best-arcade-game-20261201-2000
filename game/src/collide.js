// Collisions and the scoring rules: kills pay the enemy value times the
// combo, cores chain the combo, grazing an enemy pays for risk, and a hit
// breaks the combo and costs a life. Every death names its cause.
import { COMBO, CORE, PLAYER, SCORE } from './config.js';
import { burst, makeFloater, spawnCores } from './entities.js';
import { dist2 } from './random.js';

function addScore(state, base, x, y) {
  const gained = base * state.combo;
  state.score += gained;
  state.floaters.push(makeFloater(x, y, `+${gained}`, '#ffe45e'));
  return gained;
}

export function killEnemy(state, enemy, awardScore) {
  enemy.dead = true;
  state.kills += 1;
  burst(state, enemy.x, enemy.y, enemy.color, enemy.kind === 'warden' ? 42 : 16, 260);
  state.shake = Math.min(10, state.shake + (enemy.kind === 'warden' ? 8 : 3));
  if (awardScore) addScore(state, enemy.score, enemy.x, enemy.y);
  const cores = enemy.kind === 'warden' ? 8 : enemy.kind === 'splitter' ? 3 : enemy.kind === 'weaver' ? 2 : 1;
  spawnCores(state, enemy.x, enemy.y, cores);
  if (enemy.kind === 'splitter') {
    for (const dir of [-1, 1]) {
      const mini = {
        kind: 'mini', x: enemy.x + dir * 14, y: enemy.y,
        vx: dir * 120, vy: -60, radius: 9, hp: 1, maxHp: 1,
        speed: 130, score: SCORE.mini, t: 0, phase: Math.random() * 6,
        state: 'chase', stateT: 0, tx: 0, ty: 0, grazed: 0, flash: 0,
        dead: false, color: '#e08cff',
      };
      state.enemies.push(mini);
    }
  }
}

export function hurtPlayer(state, cause) {
  const player = state.player;
  if (!player.alive || player.invuln > 0) return;
  state.lives -= 1;
  state.combo = 1;
  state.comboTimer = 0;
  state.lastDeath = cause;
  player.invuln = PLAYER.invulnSeconds;
  burst(state, player.x, player.y, '#37f5e4', 26, 320);
  state.shake = 12;
  state.sound.hurt();
  if (state.lives <= 0) {
    player.alive = false;
    burst(state, player.x, player.y, '#ffffff', 40, 380);
    state.screen = 'over';
    state.best = Math.max(state.best, state.score);
    state.sound.over();
  }
}

export function collectCore(state, core) {
  core.dead = true;
  state.coresCollected += 1;
  state.combo = Math.min(COMBO.max, state.combo + 1);
  state.comboTimer = COMBO.windowSeconds;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  addScore(state, SCORE.core, core.x, core.y);
  burst(state, core.x, core.y, '#ffb02e', 6, 140);
  state.sound.pickup(state.combo);
}

function grazeEnemy(state, enemy) {
  if (enemy.grazed > 0) return;
  enemy.grazed = 0.6;
  state.grazes += 1;
  state.combo = Math.min(COMBO.max, state.combo + 1);
  state.comboTimer = COMBO.windowSeconds;
  addScore(state, SCORE.graze, enemy.x, enemy.y - enemy.radius - 6);
  state.sound.graze();
}

export function resolveCollisions(state) {
  const player = state.player;

  // Player bullets vs enemies.
  for (const bullet of state.bullets) {
    if (bullet.dead) continue;
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      const rr = bullet.radius + enemy.radius;
      if (dist2(bullet.x, bullet.y, enemy.x, enemy.y) < rr * rr) {
        bullet.dead = true;
        enemy.hp -= 1;
        enemy.flash = 0.08;
        burst(state, bullet.x, bullet.y, '#ffe45e', 4, 120);
        if (enemy.hp <= 0) killEnemy(state, enemy, true);
        break;
      }
    }
  }

  // Enemy bullets vs player.
  if (player.alive && player.invuln <= 0) {
    for (const bolt of state.enemyBullets) {
      if (bolt.dead) continue;
      const rr = bolt.radius + player.radius - 4;
      if (dist2(bolt.x, bolt.y, player.x, player.y) < rr * rr) {
        bolt.dead = true;
        hurtPlayer(state, 'bolt');
        break;
      }
    }
  }

  // Enemies vs player: touch kills, near miss pays.
  if (player.alive) {
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      const d2 = dist2(enemy.x, enemy.y, player.x, player.y);
      const rr = enemy.radius + player.radius - 2;
      if (d2 < rr * rr) {
        if (player.invuln <= 0) hurtPlayer(state, enemy.kind);
        continue;
      }
      const grazeR = enemy.radius + player.radius + 26;
      if (d2 < grazeR * grazeR && player.invuln <= 0) grazeEnemy(state, enemy);
    }
  }

  // Cores vs player.
  if (player.alive) {
    for (const core of state.cores) {
      if (core.dead) continue;
      const rr = CORE.collectRadius;
      if (dist2(core.x, core.y, player.x, player.y) < rr * rr) collectCore(state, core);
    }
  }
}
