# Ember Court — Lantern Duel

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/competitions/best-card-game-20261218-0000?ref=shfzq9y6)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/liwenbinandliyaotin-wq/ember-court-card-duel/rank.svg)](https://make.fun/competitions/best-card-game-20261218-0000?ref=shfzq9y6)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/liwenbinandliyaotin-wq/ember-court-card-duel/reward.svg)](https://make.fun/competitions/best-card-game-20261218-0000?ref=shfzq9y6)

An original card duel under hanging lanterns, built for the make.fun bounty
**"Make the best card game"** (`best-card-game-20261218-0000`). Every card, icon and
sound is drawn or synthesised in code on canvas — no image assets, no libraries,
no network requests.

## The duel

You and the Lantern Keeper each hold 5 cards and 20 life. Every round the rival
secretly commits a card — and its lantern **glows bright, steady or dim** with the
card's strength. Read the glow, then answer:

- Three suits in a counter cycle: **Ember burns Thorn, Thorn drinks Tide, Tide
  drowns Ember**. A countering suit gains **+3 power**.
- Cards carry values **1–9** and an energy cost (1–3). Higher power deals the
  difference as damage (capped at 7); a tie singes both duelists for 1.
- **Energy banks** between rounds (+3 a round, cap 6), so playing small now to
  afford a big card later is a real decision.
- Three lantern specials (2 copies each): **Aegis Lantern** (gain 5 shield),
  **Second Wind** (draw 2), **Emberheart** (cost 4, double damage on a win).
- First to 0 life falls; if the decks run out, higher life wins. The rival plays
  by expected value over the unseen deck, with occasional blunders — careless play
  loses about two games in three, reading the tell wins about three in four.

## How to play

- **Mouse:** click a card to select it, click it again (or the PLAY CARD button)
  to commit. Unaffordable cards are dimmed.
- **Keys:** `1`–`7` select, arrow keys move the selection, `Enter` plays,
  `R` fresh deal, `M` mute, `P` pause.
- Title screen, card table with both hands, life/energy/shield/deck panels,
  round score, and victory **and** defeat screens are all in the game.
- `?seed=N` deals a reproducible match; `?shot=start|play|end` freezes a
  real-rules scene for screenshots.

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
node --test tests/rules.test.mjs   # rule + balance tests
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in bundle + dossier
```

## Layout

| Path | Job |
|---|---|
| `game/index.html` | Page shell, 1280×800 canvas |
| `game/src/cards.js` | Suits, counter cycle, deck building, specials |
| `game/src/rules.js` | Pure duel rules, rival AI, simulation (Node-testable) |
| `game/src/render.js` | Canvas table, cards, suit icons, title/win/lose screens |
| `game/src/main.js` | Input, turn flow, reveal animation, floaters |
| `game/src/audio.js` | WebAudio-synthesised card/hit/win sounds |
| `game/src/shots.js` | Screenshot scenes reached by playing the real rules |
| `game/src/random.js` | Seeded RNG so a seed always deals the same duel |
| `tests/rules.test.mjs` | Counter/damage/specials/AI legality/balance tests |
| `main.ts` | Copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `vendor/makefun-game.ts` | Kit library, unchanged |

## License

MIT — see [LICENSE](LICENSE).
