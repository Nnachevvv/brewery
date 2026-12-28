import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { bubbleStyles, escapeHtml, renderPage } from './page.mjs';
import { formToken, receiveContact } from './contact.mjs';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';
const publicDir = fileURLToPath(new URL('./public', import.meta.url));
const configuredOrigin = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : '';
const mime = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
const imageCache = 'public, max-age=604800';
const cacheControl = {
  '.woff2': 'public, max-age=31536000, immutable',
  '.webp': imageCache,
  '.svg': imageCache,
  '.jpg': imageCache,
  '.png': imageCache,
};
const compressible = /^(text\/|application\/(xml|json))/;

function reply(res, status, type, content, extra = {}) {
  const headers = { 'Content-Type': type, ...extra };
  if (compressible.test(type) && res.req.method !== 'POST') {
    headers.Vary = 'Accept-Encoding';
    // Skip POST re-renders: they reflect visitor input next to a form token, so keep their size independent of it.
    if (content.length > 1024 && /\bgzip\b/.test(res.req.headers['accept-encoding'] || '')) {
      content = gzipSync(content);
      headers['Content-Encoding'] = 'gzip';
    }
  }
  res.writeHead(status, headers);
  res.end(content);
}

function siteOrigin(req) {
  if (configuredOrigin) return configuredOrigin;
  const proto = req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted ? 'https' : 'http';
  const authority = req.headers['x-forwarded-host'] || req.headers.host;
  if (!authority || !/^[A-Za-z0-9.:[\]-]+$/.test(authority)) return `http://localhost:${port}`;
  return `${proto}://${authority}`;
}

function html(res, req, lang, status = 200, feedback) {
  reply(res, status, 'text/html; charset=utf-8', renderPage({
    lang, origin: siteOrigin(req),
  }), { 'Cache-Control': 'no-store', 'Content-Language': lang });
}

async function parseBody(req) {
  if (!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) return null;
  let length = 0;
  const chunks = [];
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 42000) return null;
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'");

  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/api/contact' && req.method === 'POST') {
      const params = await parseBody(req);
      const result = params ? await receiveContact(req, params) : { status: 400, code: 'invalid', lang: 'bg' };
      if (req.headers.accept?.includes('application/json')) {
        const refresh = result.code === 'sent' || result.code === 'expired';
        return reply(res, result.status, 'application/json; charset=utf-8', JSON.stringify({
          code: result.code,
          ...(refresh && { token: formToken() }),
        }), { 'Cache-Control': 'no-store' });
      }
      return html(res, req, result.lang, result.status, result);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply(res, 405, 'text/plain', 'Method not allowed');
    if (path === '/' || path === '/en/') return html(res, req, path === '/' ? 'bg' : 'en');
    if (path === '/en') return reply(res, 308, 'text/plain', '', { Location: '/en/' });
    if (path === '/bubbles.css') return reply(res, 200, mime['.css'], bubbleStyles, { 'Cache-Control': 'public, max-age=3600' });
    if (path === '/robots.txt') return reply(res, 200, mime['.txt'], `User-agent: *\nAllow: /\nSitemap: ${siteOrigin(req)}/sitemap.xml\n`);
    if (path === '/sitemap.xml') {
      const root = escapeHtml(siteOrigin(req));
      const urls = ['/', '/en/'].map((route) => `<url><loc>${root}${route}</loc></url>`).join('');
      return reply(res, 200, 'application/xml; charset=utf-8', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
    }
    const asset = resolve(publicDir, `.${path}`);
    const type = mime[extname(asset)];
    if (type && asset.startsWith(publicDir + sep)) {
      const content = await readFile(asset).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
      });
      if (content) return reply(res, 200, type, content, { 'Cache-Control': cacheControl[extname(asset)] || 'public, max-age=3600' });
    }
    return reply(res, 404, 'text/plain; charset=utf-8', 'Страницата не е намерена. / Page not found.');
  } catch (error) {
    console.error('Request failed.', error.code || error.name);
    if (!res.headersSent) return reply(res, 500, 'text/plain; charset=utf-8', 'Възникна грешка. / Something went wrong.');
    res.end();
  }
});

server.requestTimeout = 15000;
server.headersTimeout = 10000;
server.listen(port, host, () => console.log(`BraveHops is running on port ${port}.`));
