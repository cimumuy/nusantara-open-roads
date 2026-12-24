# Nusantara Open Roads

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/cimumuy/nusantara-open-roads/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/cimumuy/nusantara-open-roads/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An archipelago open world game built for the
[make.fun "Make the best open world game" bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).

You are the package courier of the isles. Five chained deliveries tour
eight landmarks — Pasar Pagi Market, Mount Api Volcano, the Rice
Terraces, Candi Gate Temple, Pelabuhan Harbor, Mercusuar Lighthouse,
Kampung Nelayan and the North Isle Shrine. Cross the world on foot, by
jeep over the great bridge, or by outrigger boat between the islands,
following the golden route on the minimap or the full chart (M).

## Play

Serve `game/` with any static HTTP server and open `index.html`:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Controls: **WASD** walk, **Shift** run, **E** enter jeep / boat,
**M** full map, **Click** drop a route marker, **P** pause.

## Layout

- `game/` — the playable game, static files, no network requests.
  Source split by job: `config` (world data), `world` (terrain),
  `actors` (courier, jeep, boat, villagers, traffic), `quests`
  (delivery chain), `hud` (minimap + chart), `input`, `audio`
  (synthesized gamelan plucks and waves), `main` (loop and rendering).
- `screenshots/` — real renders of the game.
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

MIT licensed. All art is drawn in code; all sound is synthesized.
