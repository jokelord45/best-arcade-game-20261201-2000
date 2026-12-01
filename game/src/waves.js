// Wave composition: what spawns, in what order, and how fast. Waves escalate
// in a readable way — more drifters first, then darts, then weavers, a
// splitter pack, and a warden elite every fifth wave.
import { FIELD } from './config.js';
import { pick, range } from './random.js';

export function waveComposition(wave) {
  const list = [];
  const drifters = 4 + wave * 2;
  const darts = wave >= 2 ? 1 + Math.floor(wave / 2) : 0;
  const weavers = wave >= 3 ? Math.floor((wave - 1) / 2) : 0;
  const splitters = wave >= 4 ? Math.floor(wave / 3) : 0;
  for (let i = 0; i < drifters; i += 1) list.push('drifter');
  for (let i = 0; i < darts; i += 1) list.push('dart');
  for (let i = 0; i < weavers; i += 1) list.push('weaver');
  for (let i = 0; i < splitters; i += 1) list.push('splitter');
  if (wave % 5 === 0) list.push('warden');
  // Shuffle, but keep the first three gentle so a wave never opens in the face.
  const head = list.slice(0, 3);
  const tail = list.slice(3);
  for (let i = tail.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [tail[i], tail[j]] = [tail[j], tail[i]];
  }
  return [...head, ...tail];
}

export function spawnPoint(state) {
  const rng = state.rng;
  const edge = Math.floor(rng() * 4);
  const margin = 30;
  if (edge === 0) return { x: range(rng, 0, FIELD.width), y: -margin };
  if (edge === 1) return { x: range(rng, 0, FIELD.width), y: FIELD.height + margin };
  if (edge === 2) return { x: -margin, y: range(rng, 0, FIELD.height) };
  return { x: FIELD.width + margin, y: range(rng, 0, FIELD.height) };
}

export function nextSpawnDelay(wave) {
  return Math.max(0.35, 1.15 - wave * 0.07);
}

export function pickSpawnKind(queue, rng) {
  // Wardens always spawn alone at the end of the queue's first slot.
  if (queue.includes('warden')) return 'warden';
  return pick(rng, queue);
}
