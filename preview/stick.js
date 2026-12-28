// The joystick leans when pressed, then opens the secret page. Without this file it is still a plain link.
const PUSH = 500; // milliseconds; the same as the push in style.css, so change both together

const stick = document.querySelector('.stick');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let timer = 0;

function reset() {
  clearTimeout(timer);
  timer = 0;
  stick.classList.remove('pushed');
}

stick.addEventListener('click', (event) => {
  // Clicks that open a new tab or window are left to the browser.
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  // So is any click once the push is over, including the one below that opens the page.
  const over = stick.classList.contains('pushed') && !timer;
  if (over || (still.matches && !timer)) return;
  event.preventDefault();
  if (timer) return;
  stick.classList.add('pushed');
  timer = setTimeout(() => {
    timer = 0;
    stick.click();
  }, PUSH);
});

// Browsers can keep this page as it was left and show it again on Back, so stand the stick up both times.
// A first load also counts as "shown", and must not cancel a push made while the pictures were loading.
addEventListener('pagehide', reset);
addEventListener('pageshow', (event) => { if (event.persisted) reset(); });
