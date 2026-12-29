#!/usr/bin/env node
// Zero-dependency static preview server for the built www/ output (with gzip for text assets).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', 'www');
const port = Number(process.env.LAPWING_PORT || 4173);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};
const compressible = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.map']);
const gzipCache = new Map();

if (!fs.existsSync(path.join(root, 'index.html'))) {
  console.error('www/index.html is missing — run npm run build first');
  process.exit(1);
}

function sendText(res, status, body) {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' });
  res.end(body);
}

function readAsset(target, stat) {
  const key = `${target}:${stat.mtimeMs}:${stat.size}`;
  let entry = gzipCache.get(key);
  if (!entry) {
    const raw = fs.readFileSync(target);
    const ext = path.extname(target).toLowerCase();
    entry = { raw, gzip: compressible.has(ext) ? zlib.gzipSync(raw, { level: 9 }) : null };
    gzipCache.set(key, entry);
  }
  return entry;
}

const server = http.createServer((req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { allow: 'GET, HEAD', 'content-type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }
    const requestUrl = new URL(req.url || '/', 'http://example.invalid');
    let pathname = decodeURIComponent(requestUrl.pathname);
    if (pathname.endsWith('/')) {
      pathname += 'index.html';
    }
    const target = path.resolve(root, '.' + pathname);
    const relative = path.relative(root, target);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      sendText(res, 403, 'Forbidden');
      return;
    }
    fs.stat(target, (statError, stat) => {
      if (statError || !stat.isFile()) {
        sendText(res, 404, 'Not Found');
        return;
      }
      let entry;
      try {
        entry = readAsset(target, stat);
      } catch {
        sendText(res, 500, 'Internal Server Error');
        return;
      }
      const acceptsGzip = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
      const useGzip = acceptsGzip && entry.gzip !== null;
      const headers = {
        'content-type': mime[path.extname(target).toLowerCase()] || 'application/octet-stream',
        'cache-control': 'no-cache',
        'x-content-type-options': 'nosniff',
        vary: 'Accept-Encoding',
      };
      let body = entry.raw;
      if (useGzip) {
        headers['content-encoding'] = 'gzip';
        body = entry.gzip;
      }
      headers['content-length'] = String(body.length);
      res.writeHead(200, headers);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(body);
    });
  } catch {
    sendText(res, 400, 'Bad Request');
  }
});

server.on('error', (error) => {
  if (error && error.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use. Start with another port, for example: LAPWING_PORT=4174 npm start`);
  } else {
    console.error('Preview server failed: ' + (error && error.message ? error.message : String(error)));
  }
  process.exit(1);
});

server.listen(port, () => {
  console.log(`Lapwing preview server ready on port ${port} (path /)`);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
