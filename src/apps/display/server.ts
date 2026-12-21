import 'dotenv/config';
import path from 'path';
import express from 'express';
import { config } from '../../core/config';
import { LocalFileStore } from '../../adapters/local/LocalFileStore';
import { getDb } from '../../adapters/sqlite/db';
import { SQLitePageStore } from '../../adapters/sqlite/SQLitePageStore';

const app = express();
const fileStore = new LocalFileStore(config.fileStore.path);
const pageStore = new SQLitePageStore(getDb(config.sqlite.path));

const SLUG_CACHE_TTL = 60_000;
const slugCache = new Map<string, { hash: string; exp: number }>();

async function resolveSlug(slug: string): Promise<string | null> {
  const cached = slugCache.get(slug);
  if (cached && cached.exp > Date.now()) return cached.hash;
  const page = await pageStore.getPageBySlug(slug);
  if (!page?.currentVersionHash) return null;
  slugCache.set(slug, { hash: page.currentVersionHash, exp: Date.now() + SLUG_CACHE_TTL });
  return page.currentVersionHash;
}

function sendBundle(res: express.Response, content: Buffer | string) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy',
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; " +
    "img-src data: 'self'; font-src data:; connect-src 'none'; " +
    "frame-src 'none'; object-src 'none'; base-uri 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(content);
}

app.use('/sample', express.static(path.join(process.cwd(), 'sample')));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/bundle/:hash', async (req, res) => {
  const { hash } = req.params;
  if (!/^[0-9a-f]{64}$/.test(hash)) {
    res.status(400).send('Bad request');
    return;
  }
  try {
    const content = await fileStore.get(`bundles/${hash}.html`);
    if (!content) {
      res.status(404).send('Bundle not found');
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    sendBundle(res, content);
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal server error');
  }
});

app.get('/pages/:slug', async (req, res) => {
  const { slug } = req.params;
  if (!/^[a-z0-9-]+$/.test(slug)) {
    res.status(400).send('Bad request');
    return;
  }
  try {
    const hash = await resolveSlug(slug);
    if (!hash) {
      res.status(404).send('Page not found');
      return;
    }
    const content = await fileStore.get(`bundles/${hash}.html`);
    if (!content) {
      res.status(404).send('Bundle not found');
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=60');
    sendBundle(res, content);
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal server error');
  }
});

app.listen(config.displayPort, () => {
  console.log(`Display app: http://localhost:${config.displayPort}`);
});
