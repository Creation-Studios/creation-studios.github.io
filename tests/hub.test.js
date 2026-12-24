// The site in a real browser (Chromium). The live games are never reached:
// their addresses get a stand-in page, and the browser can't look up any outside address.
// To check the live games, run: npm run test:live
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { unlistedColors } from './colors.js';
import { changedEdges, layoutProblems, letterEdges } from './measure.js';
import { ROOT, serve } from './serve.js';

const { chromium } = createRequire(import.meta.url)('playwright');

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const COMPUTER = { viewport: { width: 1280, height: 800 } };
const SIZES = [[320, 640], [390, 844], [699, 900], [700, 900], [768, 1024], [844, 390], [1099, 800], [1100, 800], [1280, 800], [1920, 1080]];
const LOAD_MESSAGE = 'The games didn\'t load. Refresh the page to try again.';
const SCRIPT_MESSAGE = 'Turn on JavaScript to see the games.';
// The games the page must show, in order. When a real game is added, this is the only change the tests need.
// It is written out on purpose, not read from games.json, so a mistake there is caught.
const GAMES = [
  {
    name: 'Brick Breaker',
    description: 'Bounce the ball off your paddle. Break all the bricks to clear the level.',
    picture: 'screenshots/brick-breaker.jpg',
    alt: 'Brick Breaker on level 1: a white ball moving above the paddle, below rows of colored bricks with several gone.',
    link: 'https://creation-studios.github.io/brick-breaker/',
  },
  {
    name: 'Coin Flip',
    description: 'Pick heads or tails, then flip the coin. See if you guessed right.',
    picture: 'screenshots/coin-flip.jpg',
    alt: 'Coin Flip after a flip: a coin with a dog\'s face and the message "Heads. You guessed right!"',
    link: 'https://creation-studios.github.io/coin-flip/',
  },
];

// Made-up games, only ever served by the tests: an 11-letter word, a wide picture and a square one come first.
const svg = (width, height) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#2fd24f"/></svg>`;
const PICTURES = { 'screenshots/wide.svg': svg(1600, 900), 'screenshots/square.svg': svg(600, 600), 'screenshots/tall.svg': svg(780, 1328) };
const MADE_UP = ['Minesweeper', 'Space Rocks', 'Snake', 'Maze Runner Deluxe', 'Memory Match', 'Pinball', 'Frog Jump', 'Tic Tac Toe Plus', 'Road Racer', 'Star Hopper'].map((name, i) => ({
  name,
  description: 'A made-up game for testing. It has two short sentences.',
  picture: Object.keys(PICTURES)[Math.min(i, 2)],
  alt: `${name} test picture`,
  link: `https://creation-studios.github.io/made-up-${i + 1}/`,
}));
const madeUp = (count) => ({ ...PICTURES, 'games.json': JSON.stringify(MADE_UP.slice(0, count)) });

let browser;
let site;
before(async () => {
  site = await serve();
  browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
});
after(async () => {
  await browser?.close();
  site?.close();
});

// Runs the test, and fails on any page error, missing file or outside request that it doesn't expect.
// Outside requests are answered here with a stand-in page. `files` are stand-ins for the site's own files.
function hub(name, { files = {}, outside = [], problems = [], ...options }, run) {
  test(name, async () => {
    site.files = files;
    const context = await browser.newContext(options);
    try {
      const seenProblems = [];
      const seenOutside = [];
      await context.route((url) => url.protocol.startsWith('http') && !url.href.startsWith(site.url), (route) => {
        seenOutside.push(route.request().url());
        return route.fulfill({ contentType: 'text/html', body: '<link rel="icon" href="data:,"><title>Stand-in</title>' });
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => seenProblems.push(error.message));
      page.on('console', (entry) => { if (entry.type() === 'error') seenProblems.push(entry.text()); });
      page.on('requestfailed', (request) => seenProblems.push(`failed ${request.url()}`));
      await run(page, context);
      assert.equal(seenProblems.length, problems.length, seenProblems.join('\n'));
      problems.forEach((expected, i) => assert.match(seenProblems[i], expected));
      assert.deepEqual(seenOutside, outside);
    } finally {
      site.files = {};
      await context.close();
    }
  });
}
// Opens the page and waits until the slots or the message, the pictures and the font are all there.
async function open(page) {
  await page.goto(site.url);
  await page.locator('.slot, .message').first().waitFor();
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
}
const shownGames = (page) => page.locator('.slot').evaluateAll((slots) => slots.map((slot) => ({
  name: slot.querySelector('h2').textContent,
  description: slot.querySelector('.about').textContent,
  picture: slot.querySelector('img').getAttribute('src'),
  alt: slot.querySelector('img').alt,
  link: slot.querySelector('a').getAttribute('href'),
})));

hub('the page shows exactly the expected games, in order, with the approved words', PHONE, async (page) => {
  await open(page);
  assert.deepEqual(await shownGames(page), GAMES);
  assert.equal(await page.title(), 'Creation Studio Arcade');
  assert.equal(await page.textContent('h1'), 'Creation Studio Arcade');
  assert.equal(await page.textContent('.tagline'), 'Pick a game and press Play.');
  assert.equal(await page.getAttribute('meta[name=description]', 'content'), 'Pick a game and play it in your browser.');
  assert.deepEqual(await page.locator('.play').allTextContents(), GAMES.map(() => 'Play'));
  assert.deepEqual(await page.locator('.play').evaluateAll((all) => all.map((link) => link.getAttribute('aria-label'))), GAMES.map(({ name }) => `Play ${name}`));
});

for (const [size, options] of [['phone', PHONE], ['computer', COMPUTER]]) {
  hub(`the play buttons open the games in the same tab, and Back returns to the hub, at ${size} size`, { ...options, outside: GAMES.map((game) => game.link) }, async (page, context) => {
    await open(page);
    for (const { name, link } of GAMES) {
      const button = page.locator(`[aria-label="Play ${name}"]`);
      await (options.hasTouch ? button.tap() : button.click());
      await page.waitForURL(link);
      assert.equal(await page.title(), 'Stand-in');
      assert.equal(context.pages().length, 1);
      await page.goBack();
      await page.waitForURL(site.url);
      await page.locator('.slot').nth(GAMES.length - 1).waitFor();
      assert.deepEqual(await shownGames(page), GAMES);
    }
  });
}

for (const [width, height] of SIZES) {
  const options = width < 700 ? { ...PHONE, viewport: { width, height } } : { viewport: { width, height } };
  const columns = width >= 1100 ? 4 : width >= 700 ? 2 : 1;
  const lists = [['the shipped games', GAMES.length, {}], ...[2, 3, 5, 10].map((count) => [`${count} made-up games`, count, madeUp(count)])];
  for (const [which, count, files] of lists) {
    hub(`layout at ${width}x${height} with ${which}`, { ...options, files }, async (page) => {
      await open(page);
      assert.deepEqual(await page.evaluate(layoutProblems, width), []);
      const layout = await page.evaluate(() => {
        const shown = [...document.querySelectorAll('.empty')].filter((slot) => getComputedStyle(slot).display !== 'none');
        const tops = [...document.querySelectorAll('.slot')].map((slot) => slot.getBoundingClientRect().top);
        return { games: tops.length, empty: shown.length, columns: tops.filter((top) => Math.abs(top - tops[0]) < 1).length };
      });
      assert.deepEqual(layout, { games: count, empty: (columns - (count % columns)) % columns, columns: Math.min(columns, count) });
    });
  }
  hub(`the title and tagline are centered and whole at ${width}x${height}`, options, async (page) => {
    await open(page);
    await page.addStyleTag({ content: 'header { background: none !important }' }); // no stars
    const compare = await browser.newPage();
    try {
      for (const words of ['h1 .small', 'h1 .big', '.tagline']) {
        const seen = await visibleEdges(page, compare, words);
        const middle = (seen.left + seen.right) / 2 - width / 2;
        assert.ok(Math.abs(middle) <= 1, `${words} is ${middle}px off center`);
        assert.equal(await missingLetters(page, words, seen), null);
      }
      // Proof that this check works: hide the title's last letters in a way that changes no box.
      await page.addStyleTag({ content: 'header { clip-path: inset(0 45% 0 0) }' });
      assert.ok(await missingLetters(page, 'h1 .big', await visibleEdges(page, compare, 'h1 .big')));
    } finally {
      await compare.close();
    }
  });
}

// Says so if the letters seen stop short of where the layout puts the first and last letter.
// They may reach a pixel or two past it, because the browser softens letter edges.
async function missingLetters(page, words, seen) {
  const letters = await page.evaluate(letterEdges, words);
  const whole = seen.left <= letters.left + 1 && seen.right >= letters.right - 1;
  return whole ? null : `${words} shows ${JSON.stringify(seen)} of ${JSON.stringify(letters)}`;
}

// The edges of the letters a visitor really sees, from two pictures: with the words and without them.
async function visibleEdges(page, compare, words) {
  const picture = async () => (await page.screenshot({ animations: 'disabled' })).toString('base64');
  const shown = await picture();
  const hide = await page.addStyleTag({ content: `${words} { visibility: hidden !important }` });
  const edges = await compare.evaluate(changedEdges, [shown, await picture()]);
  await hide.evaluate((style) => style.remove());
  const sharpness = await page.evaluate(() => devicePixelRatio);
  return { left: edges.left / sharpness, right: edges.right / sharpness };
}

// Proof that the cut-off check works: clip the title on purpose, each box in turn, and it must be reported.
for (const [where, css, by] of [
  ['its own box', 'h1 .big { width: 90% !important; overflow: hidden }', 'big'],
  ['the heading around it', 'h1 { width: 200px !important; overflow: hidden } h1 .big { width: max-content !important }', 'H1'],
  ['the header around that', 'header { width: 200px; padding: 0 !important; overflow: hidden } h1, h1 .big { width: max-content !important }', 'HEADER'],
]) {
  hub(`the cut-off check fails when the title is clipped by ${where}`, PHONE, async (page) => {
    await open(page);
    assert.deepEqual(await page.evaluate(layoutProblems, 390), []);
    await page.addStyleTag({ content: css });
    const found = await page.evaluate(layoutProblems, 390);
    assert.ok(found.includes(`"Arcade" is cut off by ${by}`), found.join('\n'));
  });
}

hub('a new game needs only one entry and one picture', {
  ...PHONE,
  files: { 'games.json': JSON.stringify([MADE_UP[0], ...GAMES]), [MADE_UP[0].picture]: PICTURES[MADE_UP[0].picture] },
}, async (page) => {
  await open(page);
  assert.deepEqual(await shownGames(page), [MADE_UP[0], ...GAMES]);
  assert.deepEqual(await page.evaluate(layoutProblems, 390), []);
  assert.deepEqual(await page.locator('img').first().evaluate((image) => [image.naturalWidth, image.naturalHeight]), [1600, 900]);
});

hub('game text is shown as plain text, not HTML', {
  ...PHONE,
  files: { 'games.json': JSON.stringify([{ ...GAMES[0], name: 'Rock & <b>Roll</b>', description: '<img src=x onerror=alert(1)>' }]) },
}, async (page) => {
  await open(page);
  assert.equal(await page.textContent('h2'), 'Rock & <b>Roll</b>');
  assert.equal(await page.textContent('.about'), '<img src=x onerror=alert(1)>');
  assert.equal(await page.locator('.slot b, .about img').count(), 0);
});

for (const [why, body, problems] of [
  ['is missing', null, [/404/, /gave 404/]],
  ['is broken', '[{ "name": ', [/JSON/]],
  ['is empty', '[]', [/lists no games/]],
]) {
  hub(`when the game list ${why}, the page says so`, { ...PHONE, files: { 'games.json': body }, problems }, async (page) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      if (width === SIZES[0][0]) await open(page);
      assert.deepEqual(await page.evaluate(layoutProblems, width), [], `${width} wide`);
    }
    assert.equal(await page.textContent('.message[role=alert]'), LOAD_MESSAGE);
    assert.equal(await page.locator('.games, .slot, .empty').count(), 0);
  });
}

hub('with JavaScript off, the page says to turn it on', { ...PHONE, javaScriptEnabled: false }, async (page) => {
  await open(page);
  assert.ok(await page.locator('.message').isVisible());
  assert.equal(await page.textContent('.message'), SCRIPT_MESSAGE);
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    assert.deepEqual(await page.evaluate(layoutProblems, width), [], `${width} wide`);
  }
});

hub('with JavaScript on, no message is shown', PHONE, async (page) => {
  await open(page);
  assert.equal(await page.locator('.message').count(), 0);
});

hub('the title, names, buttons and messages use the site\'s own pixel font', PHONE, async (page) => {
  await open(page);
  const fonts = await page.locator('h1 span, .tagline, h2, .play').evaluateAll((all) => all.map((element) => getComputedStyle(element).fontFamily.split(',')[0]));
  assert.deepEqual([...new Set(fonts)], ['"Studio Block"']);
  assert.ok(await page.evaluate(() => document.fonts.check('16px "Studio Block"')));
});

hub('the page saves nothing, and leaves a game\'s saved data alone', PHONE, async (page, context) => {
  // The hub shares its address with the games, so their saved data is within its reach.
  await page.goto(`${site.url}art/icon.svg`);
  await page.evaluate(() => localStorage.setItem('brick-breaker', '{"best":120}'));
  await open(page);
  const saved = await page.evaluate(async () => ({
    local: { ...localStorage },
    session: sessionStorage.length,
    databases: (await indexedDB.databases()).length,
    caches: (await caches.keys()).length,
    workers: (await navigator.serviceWorker.getRegistrations()).length,
  }));
  assert.deepEqual(saved, { local: { 'brick-breaker': '{"best":120}' }, session: 0, databases: 0, caches: 0, workers: 0 });
  assert.deepEqual(await context.cookies(), []);
});

for (const [size, options] of [['phone', PHONE], ['computer', COMPUTER]]) {
  hub(`nothing moves with reduced motion on, at ${size} size`, { ...options, reducedMotion: 'reduce' }, async (page) => {
    const moving = () => page.evaluate(() => document.getAnimations().length);
    await open(page);
    assert.equal(await moving(), 0);
    // With the setting off the page does move, so the check above can tell the difference.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    assert.ok(await moving() > 0);
  });
}

test('the shipped files are complete, light and self-contained', async () => {
  const names = (await readdir(ROOT, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(ROOT, path.join(entry.parentPath, entry.name)))
    .filter((name) => !/^(tests|node_modules|\.git)\//.test(name));
  const text = {};
  for (const name of names.filter((file) => /\.(html|css|svg|js)$/.test(file))) text[name] = await readFile(path.join(ROOT, name), 'utf8');
  const games = JSON.parse(await readFile(path.join(ROOT, 'games.json'), 'utf8'));
  assert.deepEqual(games, GAMES, 'no test games are shipped');

  const used = new Set(['index.html', 'games.json', ...games.map((game) => game.picture)]);
  for (const [name, body] of Object.entries(text)) {
    const addresses = (body.match(/(?:https?:)?\/\/[^\s"')]+\.[^\s"')]+/g) ?? []).filter((address) => address !== 'http://www.w3.org/2000/svg');
    assert.deepEqual(addresses, [], `${name} holds no outside address`);
    assert.doesNotMatch(body, /localStorage|sessionStorage|indexedDB|cookie|@import|innerHTML/, name);
    for (const [, link] of body.matchAll(/(?:href="|src="|url\()([^")]+)/g)) {
      assert.doesNotMatch(link, /^\//, `${name} must use relative paths`);
      used.add(path.posix.join(path.posix.dirname(name), link));
    }
  }
  assert.deepEqual([...used].filter((name) => !names.includes(name)), [], 'every file named exists');
  assert.deepEqual(names.filter((name) => /^(art|fonts|screenshots)\//.test(name) && !used.has(name)), [], 'every picture and font is used');
  // Online, a game's address is a folder next to this site's own files, so those names are taken.
  const reserved = GAMES.map(({ link }) => new URL(link).pathname.split('/')[1]);
  assert.ok(reserved.every(Boolean));
  assert.deepEqual(names.filter((name) => reserved.includes(name.split('/')[0])), [], 'no file or folder is named like a game\'s address');
  for (const { picture } of games) assert.ok((await stat(path.join(ROOT, picture))).size < 200_000, `${picture} is under 200 KB`);
});

test('the site uses 16 colors or fewer, all listed at the top of style.css', async () => {
  const css = await readFile(path.join(ROOT, 'style.css'), 'utf8');
  const top = css.match(/:root \{(.*?)\}/s)[1];
  const listed = new Set([...top.matchAll(/--\w+: (#[0-9a-f]{6});/g)].map((match) => match[1]));
  assert.ok(listed.size > 0 && listed.size <= 16, `${listed.size} colors`);
  const page = await browser.newPage();
  try {
    assert.deepEqual(await unlistedColors(page, css, listed), [], 'style.css');
    for (const name of await readdir(path.join(ROOT, 'art'))) {
      assert.deepEqual(await unlistedColors(page, await readFile(path.join(ROOT, 'art', name), 'utf8'), listed), [], name);
    }
    assert.deepEqual((await readFile(path.join(ROOT, 'index.html'), 'utf8')).match(/<style|\sstyle=/g), null, 'index.html sets no colors');

    // Proof that this check works: each of these, added to style.css or an SVG, must be reported.
    for (const [added, color] of [
      ['.x { color: #123456; }', '#123456'],
      ['.x { color: #fff }', '#fff'],
      ['.x { color: tomato; }', 'tomato'],
      ['.x { border: 4px solid Red }', 'Red'],
      ['.x:hover { color: var(--missing, pink); }', 'pink'],
      [':root { --extra: teal; }', 'teal'],
      ['.x { color: CanvasText; }', 'CanvasText'],
      ['.x { color: rgb(1, 2, 3); }', 'rgb(1, 2, 3)'],
      ['.x { background: linear-gradient(rgba(1 2 3 / 50%), var(--red)); }', 'rgba(1 2 3 / 50%)'],
      ['.x { color: hsl(120deg 50% 50%) }', 'hsl(120deg 50% 50%)'],
      ['<rect fill="tomato"/>', 'tomato'],
    ]) {
      assert.deepEqual(await unlistedColors(page, `${css}\n${added}`, listed), [color], added);
    }
  } finally {
    await page.close();
  }
});
