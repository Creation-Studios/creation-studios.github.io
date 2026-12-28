// Fills the page from games.json. To add a game, add its entry there and its picture to screenshots/.
const EMPTY_SLOTS = 3; // style.css shows only the ones needed to fill the last row
const LONG_WORD = 8; // letters; style.css uses smaller lettering for names with a word this long

// Text is added as plain text, never as HTML.
function make(tag, properties, ...children) {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
}

function gameSlot({ name, description, picture, alt, link }) {
  const heading = make('h2', {}, name);
  if (name.split(/\s+/).some((word) => word.length >= LONG_WORD)) heading.className = 'long';
  const play = make('a', { className: 'play', href: link }, 'Play');
  play.setAttribute('aria-label', `Play ${name}`);
  return make('li', { className: 'slot' },
    make('div', { className: 'picture' }, make('img', { src: picture, alt })),
    make('div', { className: 'words' }, heading, make('p', { className: 'about' }, description), play));
}

function emptySlot() {
  const slot = make('li', { className: 'empty' });
  slot.setAttribute('aria-hidden', 'true');
  return slot;
}

const list = document.querySelector('.games');
try {
  const response = await fetch('games.json');
  if (!response.ok) throw new Error(`games.json gave ${response.status}`);
  const games = await response.json();
  if (!games.length) throw new Error('games.json lists no games');
  list.append(...games.map(gameSlot), ...Array.from({ length: EMPTY_SLOTS }, emptySlot));
} catch (error) {
  console.error(error);
  const message = make('p', { className: 'message' }, 'The games didn\'t load. Refresh the page to try again.');
  message.setAttribute('role', 'alert');
  list.replaceWith(message);
}
