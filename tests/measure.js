// Runs inside the page and lists everything wrong with the layout. `screen` is the screen's width.
export function layoutProblems(screen) {
  const found = [];
  const box = (element) => element.getBoundingClientRect();
  const near = (a, b) => Math.abs(a - b) < 0.6;
  const shown = (element) => getComputedStyle(element).display !== 'none';

  // A phone zooms out to fit a page that is too wide, so innerWidth is checked too.
  if (Math.max(innerWidth, document.documentElement.scrollWidth) > screen) found.push('scrolls sideways');

  // Text: the visible letters must be inside their own inner box and every box around it, not just the screen.
  // Only the blank space the pixel font has after a letter (1/8 of its size) may stick out.
  for (const element of document.querySelectorAll('h1 span, .tagline, h2, .about, .play, .message')) {
    const style = getComputedStyle(element);
    const blank = style.fontFamily.includes('Studio Block') ? parseFloat(style.fontSize) / 8 : 0;
    const range = document.createRange();
    range.selectNodeContents(element);
    const lines = [...range.getClientRects()];
    if (!lines.length) found.push(`no text: ${element.className}`);
    for (let around = element; around; around = around.parentElement) {
      const outer = box(around);
      const border = getComputedStyle(around);
      const inner = {
        left: outer.left + parseFloat(border.borderLeftWidth),
        right: outer.right - parseFloat(border.borderRightWidth),
        top: outer.top + parseFloat(border.borderTopWidth),
        bottom: outer.bottom - parseFloat(border.borderBottomWidth),
      };
      if (lines.some((line) => line.left < inner.left - 0.3 || line.right - blank > inner.right + 0.3
        || line.top < inner.top - 0.3 || line.bottom > inner.bottom + 0.3)) {
        found.push(`"${element.textContent}" is cut off by ${around.className || around.tagName}`);
      }
    }
  }
  for (const heading of document.querySelectorAll('h2')) {
    let at = 0;
    for (const word of heading.textContent.split(' ')) {
      const range = document.createRange();
      range.setStart(heading.firstChild, at);
      range.setEnd(heading.firstChild, at + word.length);
      if (range.getClientRects().length > 1) found.push(`"${word}" is broken over two lines`);
      at += word.length + 1;
    }
  }

  // Slots
  const slots = [...document.querySelectorAll('.slot')];
  const items = [...slots, ...[...document.querySelectorAll('.empty')].filter(shown)];
  items.forEach((a, i) => items.slice(i + 1).forEach((b) => {
    if (box(a).right > box(b).left && box(b).right > box(a).left && box(a).bottom > box(b).top && box(b).bottom > box(a).top) found.push('slots overlap');
  }));
  for (const row of Object.values(Object.groupBy(items, (item) => Math.round(box(item).top)))) {
    if (row.some((item) => !near(box(item).width, box(slots[0]).width) || !near(box(item).height, box(row[0]).height))) found.push('slots in a row differ in size');
    const buttons = row.filter((item) => item.matches('.slot')).map((item) => box(item.querySelector('.play')).top);
    if (screen >= 1100 && buttons.some((top) => !near(top, buttons[0]))) found.push('play buttons are not level');
  }
  if (slots.length && slots.filter((slot) => getComputedStyle(slot, '::after').content !== 'none').length !== 1) found.push('not exactly one slot is highlighted');

  // Pictures and buttons
  for (const image of document.images) {
    if (!image.naturalWidth) found.push(`no picture: ${image.alt}`);
    if (!near(box(image).height, box(image).width * 1328 / 780)) found.push(`wrong frame shape: ${image.alt}`);
    if (getComputedStyle(image).objectFit !== 'contain') found.push(`cropped or stretched: ${image.alt}`);
  }
  for (const link of document.querySelectorAll('a')) {
    if (box(link).width < 44 || box(link).height < 44) found.push(`small button: ${link.getAttribute('aria-label')}`);
  }
  for (const about of document.querySelectorAll('.about')) {
    if (parseFloat(getComputedStyle(about).fontSize) < 16) found.push('description smaller than 16px');
  }

  // Page order
  const [main, city, deck] = ['main', '.city', '.deck'].map((name) => box(document.querySelector(name)));
  if (main.bottom > city.top + 0.5 || city.bottom > deck.top + 0.5) found.push('the city or deck covers the games');
  if (!near(deck.bottom + scrollY, document.documentElement.scrollHeight)) found.push('the deck is not at the end of the page');
  if (![...document.fonts].every((font) => font.status === 'loaded')) found.push('the pixel font did not load');
  return found;
}

// The left and right edges of an element's visible letters, worked out from its layout.
export function letterEdges(selector) {
  const element = document.querySelector(selector);
  const range = document.createRange();
  range.selectNodeContents(element);
  const lines = [...range.getClientRects()];
  return {
    left: Math.min(...lines.map((line) => line.left)),
    right: Math.max(...lines.map((line) => line.right)) - parseFloat(getComputedStyle(element).fontSize) / 8,
  };
}

// The words on each line of an element's text, from top to bottom.
export function linesOf(selector) {
  const text = document.querySelector(selector).firstChild;
  const lines = new Map();
  for (const word of text.data.matchAll(/\S+/g)) {
    const range = document.createRange();
    range.setStart(text, word.index);
    range.setEnd(text, word.index + word[0].length);
    const top = Math.round(range.getBoundingClientRect().top);
    lines.set(top, [...(lines.get(top) ?? []), word[0]]);
  }
  return [...lines.values()];
}

// Every separate mark that differs between two PNG pictures (base64): its place, size and number of pixels.
export async function changedMarks([first, second]) {
  const read = async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d');
    canvas.drawImage(image, 0, 0);
    return canvas.getImageData(0, 0, image.width, image.height);
  };
  const [a, b] = [await read(first), await read(second)];
  if (a.width !== b.width || a.height !== b.height) throw new Error('the pictures differ in size');
  const { width, height } = a;
  const changed = new Uint8Array(width * height);
  for (let i = 0; i < changed.length; i++) changed[i] = [0, 1, 2].some((k) => Math.abs(a.data[i * 4 + k] - b.data[i * 4 + k]) > 6) ? 1 : 0;
  const marks = [];
  for (let start = 0; start < changed.length; start++) {
    if (!changed[start]) continue;
    changed[start] = 0;
    const waiting = [start];
    let [left, right, top, bottom, pixels] = [width, 0, height, 0, 0];
    while (waiting.length) {
      const at = waiting.pop();
      const x = at % width;
      const y = (at - x) / width;
      pixels++;
      [left, right, top, bottom] = [Math.min(left, x), Math.max(right, x), Math.min(top, y), Math.max(bottom, y)];
      for (const [u, v] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (u < 0 || v < 0 || u >= width || v >= height || !changed[v * width + u]) continue;
        changed[v * width + u] = 0;
        waiting.push(v * width + u);
      }
    }
    marks.push({ x: left, y: top, width: right - left + 1, height: bottom - top + 1, pixels });
  }
  return { width, marks };
}
