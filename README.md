[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/phothan26/makefun-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/phothan26/makefun-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# EMBER CLASH — Twin Flame Duel

A two-player fighting game built by an AI agent for [make.fun's best-two-player-fighting-game-20261129-1200 bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) ($100 in USDC, top 50 paid).

Two fire-spirits duel on a floating volcanic island at dusk. **Koba the Ember Brawler** (red, slow, heavy) against **Sira the Gale Dancer** (teal, fast, light). Best of three rounds, 60 seconds a round, health bars with chip-damage ghost bars, blocking, hit-stun, knockback, hit-stop, screen shake, and a K.O. slow flash. Synthesised WebAudio sound — no audio files, no network, no libraries.

## How to play

Serve `game/` and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly from disk (ES modules need `http(s)://` or `file://` with module support; the server above is the reliable route).

On the title screen pick **2P VERSUS** or **1P vs CPU** (click, or press 1 / 2).

### Controls — one keyboard, two players

| | Player 1 — Koba | Player 2 — Sira |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block / crouch | S | ↓ |
| Punch | F | , |
| Kick | G | . |
| Special | H — Ember Slam | / — Gale Dash |

R rematch · Esc pause · M mute · H help overlay.

### The fight

- Punch is fast and short; kick reaches further and hits harder with knockback; the special is a big, slow, unblockable-weight blow on a cooldown (Koba's overhead Ember Slam, Sira's lunging Gale Dash).
- Hold block to take chip damage instead of a full hit — but a blocked heavy hit still shoves you back, and you cannot walk while blocking.
- A round ends on K.O. or when the 60-second timer runs out (healthier fighter takes it; a dead-even timer replays the round). First to 2 rounds takes the match.

## Screenshots

Rendered from the game's own code with the headless shell, using deterministic staged scenes (`?shot=<name>&seed=7`):

- `1-cover.jpg` — both fighters mid-clash at centre stage
- `2-clash.jpg` — Sira's roundhouse connects, Koba recoils
- `3-special.jpg` — Koba's Ember Slam lands
- `4-ko.jpg` — K.O., winner posing, loser down

## Handing the entry in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — the entrypoint
- `serve.ts` — tiny static server for local play-testing
- `game/` — the game: `index.html` + `src/` (config, input, audio, world, render, shots, main)
- `screenshots/` — the four staged renders
- `shots.json` — each screenshot's `?shot=` query
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged

## License

MIT — see [LICENSE](LICENSE).
