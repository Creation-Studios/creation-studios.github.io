# Test checklist: Creation Studio Arcade (games hub)

The tester owns this file. Do all of it after every change to the site, however small, and after every new game. Add an item for each new feature and each fixed bug. Never remove or weaken an item to make a test pass.

Numbers in brackets are the checks in the site's original plan.

- **Fails the site:** anything broken in the hub.
- **Goes in the notes:** anything confusing, slow or hard to read.
- **Reported to the game's makers:** a game that is broken after the hub opened the right address.
- **Not tried:** write "not checked", never "pass".

## Before you start

- Write down the exact commit. `git status --short` must show nothing.
- You need Node.js and Playwright with its Chromium browser, plus WebKit for the iPhone pass. Run these from the site's folder:

| To do this | Run |
|---|---|
| Open the site at http://127.0.0.1:8080/ | `node tests/serve.js` or `npm start` |
| Use another port | `node tests/serve.js 8090` |
| Run the automated tests (no internet needed) | `node --test tests/hub.test.js` or `npm test` |
| Open every listed game online (needs the internet) | `node --test tests/live.js` or `npm run test:live` |

- Use the server. The page can't load its game list when `index.html` is opened straight from a file.
- Use a new browser profile, so nothing saved earlier affects the result.
- To try a different game list, use a copy of the site outside this folder, or the stand-in `files` in `tests/serve.js`. Never edit the shipped `games.json` for a test.

**Sizes:** 320x640, 390x844, 699x900, 700x900, 768x1024, 844x390 (phone on its side), 1099x800, 1100x800, 1280x800 and 1920x1080. The layout changes at 360, 380, 700, 1100 and 1180 wide, so also look just below and at 360, 380 and 1180.

## 1. Automated tests

- [ ] `node --test tests/hub.test.js` (or `npm test`): every test passes and none is skipped
- [ ] `node --test tests/live.js` (or `npm run test:live`): every game in `games.json` passes
- [ ] Every feature and fixed bug has a test. Report any that has none
- [ ] No test was removed or loosened since the last version without a good reason

## 2. The games

`games.json` is the list of what should be on the page. Check it against the games that have really been released.

- [ ] Every released game appears once, newest first, in the same order as `games.json`. This version has exactly five: Easy Plow, then The Last Lamp Down, then Penny Patch, then Brick Breaker, then Coin Flip [1]
- [ ] No unreleased, sample or made-up game appears [1, 18]
- [ ] Each game has a name, picture, description and Play button
- [ ] Each name matches the title inside the game [2]
- [ ] Each picture is a real, recognizable screenshot of play in the current game: not a menu, not recolored, with nothing important cropped out [3]
- [ ] Each description is one or two plain sentences. Play the game and do everything the description says [4]
- [ ] Each picture's alt text describes what that picture shows [15]

## 3. Every link

Do this for every game, by touch at 390x844 and by mouse at 1280x800.

- [ ] Play opens that game's own address, in the same tab [5, 6]
- [ ] The game loads and responds when you play it, with no errors [5, 6]
- [ ] Back returns to the hub with every game still there [7]
- [ ] Forward opens the game again, and Back still works after that
- [ ] Tapping the picture, name or description does nothing. Only Play is a link
- [ ] The game's own Games button returns to the hub with every game still there
- [ ] Do this section once more in WebKit as an iPhone 13, and check the hub's layout there upright and on its side

`node --test tests/live.js` opens the real games at phone size only. At computer size `npm test` uses stand-in pages, so open the real games there yourself.

| Game | Address |
|---|---|
| Easy Plow | https://studiocreate.org/tractor-plowing/ |
| The Last Lamp Down | https://studiocreate.org/the-last-lamp-down/ |
| Penny Patch | https://studiocreate.org/penny-patch/ |
| Brick Breaker | https://studiocreate.org/brick-breaker/ |
| Coin Flip | https://studiocreate.org/coin-flip/ |

## 4. Layout

Take a picture of the whole page at every size and look at it. Passing tests isn't enough.

- [ ] Nothing scrolls sideways, overlaps or is cut off [12]
- [ ] One column of games below 700 wide, two from 700 and four from 1100
- [ ] Turn the phone on its side and back: the page fits both ways [12]
- [ ] The title and tagline look centered, and every letter is whole
- [ ] The tagline doesn't leave one word alone on a line at 320 wide
- [ ] Every Play button is at least 44x44 pixels [13]. In four columns, the buttons in a row are level
- [ ] Every picture is whole and unstretched in the same phone-shaped frame
- [ ] Empty "?" slots only finish the last row, and are the same size as the game slots in that row. There are never any on a phone
- [ ] No star is half hidden behind a slot, a red corner or the title
- [ ] The city and control deck come after the last game, at the bottom of the page

## 5. Look

- [ ] It still looks like a 90's arcade game select screen: striped title, stars, blue slots with red corner markers, "?" slots, sunset city, and a control deck with a joystick and buttons [8, 11]
- [ ] The title, tagline, game names, buttons and messages use the site's own pixel font [9]
- [ ] Outside the screenshots there are 16 colors or fewer, all listed at the top of `style.css`. The automated test must catch a color that isn't listed, whether it is written with `#`, as a color name or as `rgb()` [10]
- [ ] Exactly one slot is highlighted: the one under the pointer, or else the one the keyboard is in, or else the first
- [ ] Play turns white under the pointer and moves down slightly when pressed

## 6. Reading and access

- [ ] Descriptions are at least 16 pixels [14]
- [ ] All text has a contrast of at least 4.5 to 1. Measure this by hand, because no automated test does. Include each color band of the title, text on the normal and highlighted slots, Play in its normal and pointed-at colors, and both messages [14]
- [ ] By keyboard alone: Tab reaches every Play button in order, a clear outline shows where you are, and Enter opens the game
- [ ] Each Play button is announced with its game's name, such as "Play Coin Flip". Empty slots are not announced
- [ ] With the browser zoomed to 200%, everything can still be read and used
- [ ] With reduced motion on, nothing blinks or moves, including a pressed Play button. With it off, the red corners blink [16]
- [ ] The page names no person and makes no claims about the studio [23]
- [ ] Spelling and wording are right on the page, in the browser tab and in the search description

## 7. Try to break it

- [ ] Slow connection: the title and games arrive in the end, and nothing jumps out from under a thumb. Note how long the page shows no games
- [ ] Refresh several times quickly, and refresh partway through loading: the games appear once each
- [ ] Double-tap Play: one game opens, in one tab
- [ ] Go back and forward quickly several times: the hub is always complete
- [ ] Rotate the phone after coming back from a game
- [ ] With `games.json` missing, broken or empty, the page says "The games didn't load. Refresh the page to try again." Put it back and refresh: the games return
- [ ] Go offline after the page opens, then tap Play and go Back: the hub works again once online
- [ ] With JavaScript off, the page says "Turn on JavaScript to see the games."
- [ ] With one picture missing, its alt text shows, and the name, description and Play button still work
- [ ] `<b>` or `&` in a name or description shows as plain text

## 8. Light and private

- [ ] Each screenshot file is under 200 KB, and there is no outside code library [19]
- [ ] Opening the hub loads files only from the hub's own address, with no errors and no missing files [20]
- [ ] The hub saves nothing in the browser: no cookies, storage, databases or caches [21]
- [ ] Play Brick Breaker until it saves a best score, visit the hub, then go back: the saved data is identical. The hub and the games share one address online, so do this there once the site is public. Before that, use stand-in saved data on the local site [21]
- [ ] Do the same with Penny Patch: solve a board, visit the hub, then go back. The board is still marked as solved, and Brick Breaker's saved data is identical too
- [ ] Do the same with The Last Lamp Down: play to an ending, visit the hub, then go back. The same ending shows, and the other games' saved data is identical. Compare this game's values, not the raw text, because it saves them in a different order when it reopens
- [ ] Do the same with Easy Plow: plow a whole field, visit the hub, then go back. The finished field and the coins are still there, and the other games' saved data is identical. The coins can take about two seconds to show. This game saves as `studio-21`, not under its address

## 9. Room for more games

`npm test` covers these with made-up games. Look at them yourself too.

- [ ] A new game needs only one entry in `games.json` and one picture in `screenshots/`. `index.html`, `hub.js` and `style.css` stay the same [17]
- [ ] With 3, 5 and 10 games, everything in section 4 still holds at every size [18]
- [ ] An 11-letter word such as "Minesweeper" stays whole and inside its slot
- [ ] Wide and square pictures are shown whole, on black

## 10. When a real game is added

- [ ] Its entry is at the top of `games.json`, with a name, description, picture, alt text and link
- [ ] The game was added to the one list of expected games in the tests. That list is written out on purpose, so the tests fail until it matches `games.json`
- [ ] No other test needed changing. If one did, report it
- [ ] The tests cover the new game's words, picture, link, Play button and reserved folder name
- [ ] If the name has a word longer than 11 letters, look at it closely at 320, 380, 700 and 1100 wide
- [ ] Do sections 2 and 3 for every game, not only the new one
- [ ] The games that were already there still have the right words, pictures and links

## 11. Delivery

- [ ] No file or folder at the top of the site has the same name as a game's address, such as `coin-flip`, `brick-breaker`, `penny-patch`, `the-last-lamp-down` or `tractor-plowing`. It could clash with that game online [22]
- [ ] Every font and picture is listed in `CREDITS.md` with its source and how it may be used. Nothing was paid for [24]
- [ ] `README.md` is true for this version: follow its run, test and add-a-game steps exactly as written, open every link in it, and check it names the ticket for each change
- [ ] The change didn't touch the games' own files [25]
- [ ] There are no working files, and `git status --short` is still empty after testing [26]
- [ ] The commit tested is the one that will be published [26]
- [ ] Until it has final approval, this version is not public [27]

**After publishing only**

- [ ] https://studiocreate.org/ shows the approved version without signing in. Refresh first, because an old copy can linger for a few minutes [28]
- [ ] Every Play button there opens its game, and Back returns [28]
- [ ] Each game's own address still works

## 12. Judge it as a visitor

- [ ] On a phone, is it clear within a few seconds what this page is and what to tap?
- [ ] Is anything confusing, slow or hard to read?

## What automated Chromium tests can't check

List these as "not checked" in every sign-off until someone has tried them on that version.

- [ ] Safari on a real iPhone: layout, pixel font, title stripes, highlighted slot, and Back
- [ ] Firefox, and Chrome on a real Android phone
- [ ] How it feels under a thumb, and how it reads in bright light
- [ ] A real screen reader, such as VoiceOver or TalkBack
- [ ] Real mobile data. A slowed-down test connection is only an estimate
- [ ] Older browsers. The page relies on recent features and may not show games or highlights in them
