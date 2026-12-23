// A tiny web server for the site folder, for the tests and for trying changes: npm start
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./site/', import.meta.url));
const types = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

async function send(response, status, path) {
  const body = await readFile(join(root, path));
  response
    .writeHead(status, {
      'content-type': types[extname(path)] ?? 'application/octet-stream',
    })
    .end(body);
}

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    const path = decodeURIComponent(pathname.replace(/\/$/, '/index.html'));
    await send(response, 200, normalize(path));
  } catch {
    await send(response, 404, '404.html'); // the same as GitHub Pages does
  }
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'));
