// VOIDBREAK tuning: every number the game balances on lives here, so a tweak
// never means hunting through the update loop.
export const FIELD = { width: 960, height: 540 };

export const PLAYER = {
  radius: 14,
  accel: 2600,
  maxSpeed: 340,
  drag: 0.9,
  fireInterval: 0.13,
  bulletSpeed: 640,
  bulletRadius: 4,
  lives: 3,
  invulnSeconds: 2,
};

export const SCORE = {
  drifter: 100,
  dart: 150,
  splitter: 200,
  mini: 50,
  weaver: 250,
  warden: 1000,
  core: 50,
  graze: 25,
  waveBonus: 250,
};

export const COMBO = { windowSeconds: 4, max: 8 };

export const CORE = { lifeSeconds: 8, magnetRadius: 120, collectRadius: 26 };

export const ENEMY = {
  drifter: { radius: 16, hp: 1, speed: 70, score: SCORE.drifter },
  dart: { radius: 13, hp: 1, speed: 90, score: SCORE.dart },
  splitter: { radius: 22, hp: 3, speed: 55, score: SCORE.splitter },
  mini: { radius: 9, hp: 1, speed: 130, score: SCORE.mini },
  weaver: { radius: 15, hp: 2, speed: 80, score: SCORE.weaver },
  warden: { radius: 40, hp: 14, speed: 45, score: SCORE.warden },
};

export const COLORS = {
  bg0: '#05060f',
  bg1: '#0b1030',
  player: '#37f5e4',
  playerGlow: '#19b8a6',
  bullet: '#ffe45e',
  core: '#ffb02e',
  drifter: '#ff5d8f',
  dart: '#ff7a3c',
  splitter: '#c26bff',
  mini: '#e08cff',
  weaver: '#ff4d6d',
  warden: '#ff2e63',
  enemyBullet: '#ff8fb0',
  text: '#eaf6ff',
  dim: '#8fa3c8',
};
