import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pullUser, normalizeUsername, clearCache } from './reddit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

async function serveStatic(res, reqPath) {
  const safePath = path.normalize(reqPath === '/' ? '/index.html' : reqPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  try {
    const content = await fs.readFile(fullPath);
    const ext = path.extname(fullPath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not Found');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true });
  }

  if ((req.method === 'POST' || req.method === 'DELETE') && url.pathname === '/api/cache') {
    const rawUsername = url.searchParams.get('username') || '';
    const result = clearCache(rawUsername);
    return sendJson(res, 200, { ok: true, ...result });
  }

  if (req.method === 'GET' && url.pathname === '/api/pull') {
    const rawUsername = url.searchParams.get('username') || '';
    const username = normalizeUsername(rawUsername);
    if (!username) {
      return sendJson(res, 400, { error: 'Missing or invalid username parameter.' });
    }

    const type = url.searchParams.get('type') || 'all';
    const limit = Number(url.searchParams.get('limit')) || 100;
    const sort = url.searchParams.get('sort') || 'desc';
    const beforePosts = url.searchParams.get('beforePosts') || undefined;
    const beforeComments = url.searchParams.get('beforeComments') || undefined;
    const before = url.searchParams.get('before') || undefined;
    const after = url.searchParams.get('after') || undefined;
    const useCache = url.searchParams.get('fresh') !== '1';

    try {
      const result = await pullUser(username, {
        type,
        limit,
        sort,
        beforePosts,
        beforeComments,
        before,
        after,
        useCache,
      });
      return sendJson(res, 200, result);
    } catch (err) {
      const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 502;
      return sendJson(res, status, { error: err.message || 'Failed to fetch Reddit data.' });
    }
  }

  if (req.method === 'GET') {
    return serveStatic(res, url.pathname);
  }

  res.writeHead(405);
  res.end('Method Not Allowed');
});

server.listen(PORT, () => {
  console.log(`Repull server running at http://localhost:${PORT}`);
});
