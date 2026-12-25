# embervale-lantern-roads

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/TTs109/embervale-lantern-roads/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/TTs109/embervale-lantern-roads/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Embervale — The Lantern Roads** is a complete third-person open world
game in the browser. Cross a lantern-lit valley on foot or driving an
ember-stag cart: follow the golden Lantern Road from Lanternfall village
over Ember Bridge to the Stone Arch, Windmill Hill, Castle Emberfall,
Mirror Lake and the Beacon Lighthouse. Talk to villagers, gather ember
shards, relight the three beacons, fend off dusk wolves with your sword,
and watch golden hour melt into a starry, lantern-lit night — with a
compass, minimap, full world map, quest tracker, satchel, levels and a
procedural road-song soundscape. No build step and no network requests:
every file the game loads lives under `game/`.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or hand the entry in exactly as the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: **WASD** move, **mouse drag** camera, **Shift** sprint,
**Space** jump, **click** sword, **E** talk / ride cart / light beacon,
**M** map, **I** satchel, **Q** potion, **N** nightfall.

Source layout: `game/src/world-data.js` (places, roads, quests),
`terrain.js` (heightfield, river, roads, sky), `buildings.js` (village,
windmill, lighthouse, castle, forest), `actors.js` (hero, villagers,
cart, stag, wolves, birds), `hud.js` (compass and maps), `audio.js`
(procedural sound), `main.js` (game loop and quest chain). Three.js is
vendored as `game/vendor/three.min.js`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=1nk42je8&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
