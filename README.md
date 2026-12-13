# Embermere — Last Light at the Dock

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Takoyaki061/make-fun-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Takoyaki061/make-fun-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
One lake, one dock, one day at a time: cast into the reed shallows, the dock
shade or the deep channel, tell nibbles from the plunge, then read each
fish's surges — reel inside the green tension band, ease off when it runs,
and never let the line go slack.

## Play

Serve `game/` with any static server, or from this repo:

```sh
node serve.ts        # then open http://localhost:8080
```

No network, no build step, no assets — every fish, splash and sound is code.

## How it plays

- **Spots & times matter** — three spots hold different species; morning
  feeds the small fish, lamp-light wakes the rare ones in the shade.
- **Bait & gear change the cast** — honey crumb, ember lure or night moth;
  spend catch coins on a long rod, brass reel, braided line, ember lamp and
  landing net, each with a real mechanical effect.
- **A catch needs reading** — nibbles dip and lie, the bite plunges;
  five fight personalities (dart, bulldog, eel slack-trick, thrash,
  freight-train tow) telegraph their surges.
- **The day is counted** — every catch is weighed, sold and entered in the
  nine-species log; beat the day goal before last light, then a harder dawn.

Controls: mouse/A/D aim · hold SPACE or click to charge, release to cast ·
SPACE/click to strike · hold to reel, release on surges · 1/2/3 spot ·
Q bait · B shop · L log · H help · M mute · N end day.

## Layout

- `game/src/config.js` — spots, baits, species, gear, day goals
- `game/src/world.js` — simulation: ecology, cast, bite, surge-reel fight, shop
- `game/src/render.js` — clock-driven sky, lake, dock, HUD, panels
- `game/src/fish-art.js` — nine species silhouettes drawn in code
- `game/src/audio.js` — WebAudio synth splashes, reel, bite and landing
- `game/src/input.js`, `game/src/shots.js`, `game/src/main.js`
- `main.ts` hands the game in; `vendor/makefun-game.ts` is the kit library

MIT licensed. See `DESIGN.md` for the concept critique that picked this game.
