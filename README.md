# VOIDBREAK

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/jokelord45/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/jokelord45/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Break the swarm, chain the cores, risk the graze. VOIDBREAK is an original neon
arena arcade game: fly your ship, shoot the shard-swarm, collect the cores they
drop to chain a score combo — and fly dangerously close to enemies for graze
bonuses that pay for risk.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network
requests: `game/` is plain static files.

## How to play

- **WASD / arrows** — fly
- **Mouse** — aim
- **Hold click / Space** — fire
- **P** — pause · **M** — mute · **R** — instant restart · **Enter** — launch

Enemies come in waves: drifters chase you, darts telegraph and lunge, weavers
shoot slow bolts, splitters break into minis, and every fifth wave a warden
elite fires a radial burst. Kills drop cores — grab them fast to raise your
combo multiplier (up to x8). A graze (skimming an enemy without touching it)
also raises the combo. One hit breaks the combo and costs a ship; lose all
three and the run ends with your final score.

## Layout

- `game/` — the game itself (`index.html` + `src/` modules, no libraries)
- `screenshots/` — four screenshots taken from the game's own code
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=jokelord50&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
