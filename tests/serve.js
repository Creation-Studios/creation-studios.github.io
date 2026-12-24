// Serves the site on this computer at /, as GitHub Pages will.
// Run with: node tests/serve.js [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.ttf': 'font/ttf',
};

// `files` holds stand-ins the tests can serve in place of, or next to, the real files: { 'games.json': text }.
// A stand-in of null is a missing file.
export async function serve(port = 0) {
  const site = { files: {} };
  const server = createServer(async (request, response) => {
    try {
      let name = decodeURIComponent(new URL(request.url, 'http://localhost').pathname.slice(1));
      if (!name || name.endsWith('/')) name += 'index.html';
      const file = path.join(ROOT, name);
      if (!file.startsWith(ROOT + path.sep)) throw new Error('outside the site');
      const body = name in site.files ? site.files[name] : await readFile(file);
      if (body === null) throw new Error('missing');
      response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  site.url = `http://127.0.0.1:${server.address().port}/`;
  site.close = () => server.close();
  return site;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await serve(Number(process.argv[2]) || 8080);
  console.log(`The site is at ${url} (Ctrl+C to stop)`);
}
