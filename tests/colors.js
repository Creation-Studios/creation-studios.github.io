// Finds colors in a CSS or SVG file that aren't in `listed`, however they are written:
// #hex, a color name (including system ones, such as Canvas) or a function such as rgb() or hsl().
// `page` is any browser page. The browser itself says which words are color names.
const NOT_A_COLOR = ['transparent', 'currentcolor', 'inherit', 'initial', 'unset', 'revert', 'revert-layer'];
const FUNCTIONS = /\b(?:rgba?|hsla?|hwb|(?:ok)?lab|(?:ok)?lch|color|color-mix|light-dark)\([^)]*\)?/gi;

export async function unlistedColors(page, file, listed) {
  const values = file
    .replace(/\/\*.*?\*\//gs, ' ')
    .replace(/url\([^)]*\)/gi, ' ')
    // In an SVG, colors are in attributes. Turn those into declarations before the quoted text goes.
    .replace(/\s(?:fill|stroke|stop-color|flood-color|color|style)=(["'])(.*?)\1/gs, ' ;x: $2; ')
    .replace(/"[^"]*"|'[^']*'/g, ' ')
    .replace(/--[\w-]+/g, ' ') // names such as --red, but not a color given to one
    .matchAll(/:([^;{}]*)(?=[;}])/g);
  const text = [...values].map((match) => match[1]).join(' ; ');

  const hex = (text.match(/#[0-9a-f]+/gi) ?? []).filter((color) => !listed.has(color.toLowerCase()));
  const functions = text.match(FUNCTIONS) ?? [];
  const words = [...new Set(text.replace(/#[0-9a-f]+/gi, ' ').match(/(?<![\w-])[a-z][a-z-]*(?![\w(-])/gi) ?? [])]
    .filter((word) => !NOT_A_COLOR.includes(word.toLowerCase()));
  const names = await page.evaluate((all) => all.filter((word) => CSS.supports('color', word)), words);
  return [...hex, ...functions, ...names];
}
