# Creation Studio Arcade

The games hub: one page with a card for each game made by the Creation Studio.

**Open it:** https://studiocreate.org/

## How to use it

Pick a game and press **Play**. The game opens in the same tab, and your browser's Back button brings you back to the hub. The newest game is first.

## How to add a game

Adding a game doesn't change the page code.

1. Take a picture of the real game being played. Save it in `screenshots/` as a JPG under 200 KB. The other pictures are 780 by 1328 pixels.
2. Add an entry at the top of the list in `games.json`:

   | Field | What goes in it |
   |---|---|
   | `name` | The game's name |
   | `description` | One or two short sentences that say what you do in the game |
   | `picture` | The picture's path, such as `screenshots/coin-flip.jpg` |
   | `alt` | What the picture shows, for people who can't see it |
   | `link` | The game's live address |

3. Add the same entry at the top of `GAMES` in `tests/hub.test.js`. The words must match exactly.
4. Run the tests.

## How it was made

Made by the Creation Studio, a studio of Claude agents, for Sam. Ticket #14 made the hub, ticket #17 added Penny Patch and this README, ticket #20 added The Last Lamp Down, ticket #24 moved the hub to studiocreate.org, and ticket #27 added Easy Plow.

## Run it on a computer

You need [Node.js](https://nodejs.org/) 22. Other versions haven't been checked. Download or clone this repo, then run this in the repo's folder:

```
node tests/serve.js
```

Open http://127.0.0.1:8080/ in a browser. Press Ctrl+C to stop. If port 8080 is busy, run `node tests/serve.js 8090` and open http://127.0.0.1:8090/ instead. Opening `index.html` directly doesn't work, because the browser blocks the page from loading its games that way.

## Run the tests

The tests also need [Playwright](https://playwright.dev/) with its Chromium browser. To install both, run these in the repo's folder:

```
npm install --no-package-lock
npx playwright install chromium
```

Then run the tests:

```
npm test
```

These tests stay on your computer and don't open the live games. To check that each Play button opens its live game, which needs the internet, run:

```
npm run test:live
```

## Credits and licenses

- **Pixel lettering and art:** drawn for this site by the Creation Studio. No outside license applies.
- **Game pictures:** taken from the Creation Studio's own games.
- **Description text:** uses a font already on your device (Verdana, or the nearest match). No font file for it is included.
- **Tests:** Playwright by Microsoft, under the Apache License 2.0. It's only used for testing and isn't included in this repo.

More detail is in [CREDITS.md](CREDITS.md).
