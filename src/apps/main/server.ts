import 'dotenv/config';
import path from 'path';
import { createHash } from 'node:crypto';
import express from 'express';
import { config } from '../../core/config';
import { getDb } from '../../adapters/sqlite/db';
import { runMigrations } from '../../adapters/sqlite/migrations';
import { SQLitePageStore } from '../../adapters/sqlite/SQLitePageStore';
import { LocalFileStore } from '../../adapters/local/LocalFileStore';
import { devLoginMiddleware, apiKeyMiddleware } from '../../auth/devLogin';
import { easyAuthMiddleware } from '../../auth/easyAuth';
import { pagesRouter } from './routes/pages';
import { versionsRouter } from './routes/versions';
import { DEMO_BUNDLES } from './demoContent';
import type { PageStore } from '../../core/adapters/PageStore';
import type { FileStore } from '../../core/adapters/FileStore';
import type { Manifest } from '../../core/types';

async function main() {
  const app = express();
  app.use(express.json());

  app.use(easyAuthMiddleware());
  app.use(apiKeyMiddleware());

  if (config.devLogin) {
    app.use(devLoginMiddleware());
  }

  const db = getDb(config.sqlite.path);
  runMigrations(db);
  const pageStore = new SQLitePageStore(db);
  const fileStore = new LocalFileStore(config.fileStore.path);

  await seedIfEmpty(pageStore);
  await seedDemoVersions(pageStore, fileStore);

  app.use('/sample', express.static(path.join(process.cwd(), 'sample')));
  app.use('/api/pages', pagesRouter(pageStore));
  app.use('/api/pages/:pageId/versions', versionsRouter(pageStore, fileStore));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, storageLevel: config.storageLevel, devLogin: config.devLogin });
  });

  app.get('/api/me', (req, res) => {
    if (!req.user) { res.status(401).json({ error: 'Not authenticated' }); return; }
    res.json({ user: req.user });
  });

  const uiDist = path.join(process.cwd(), 'dist/ui');
  app.use(express.static(uiDist));
  app.get('*', (_req, res) => res.sendFile(path.join(uiDist, 'index.html')));

  app.listen(config.mainPort, () => {
    console.log(`Main app:    http://localhost:${config.mainPort}`);
    console.log(`Admin UI:    http://localhost:5173`);
    if (config.devLogin) console.log('  Dev login active — do not use in production');
  });
}

main().catch(err => { console.error(err); process.exit(1); });

async function seedIfEmpty(store: SQLitePageStore) {
  const types = await store.listPageTypes();
  if (types.length > 0) return;

  const dashboard = await store.createPageType({ name: 'dashboard', skillRef: null, defaultRenderer: 'iframe', config: {} });
  const landing = await store.createPageType({ name: 'landing-page', skillRef: null, defaultRenderer: 'iframe', config: {} });
  await store.createPageType({ name: 'interactive-tool', skillRef: null, defaultRenderer: 'iframe', config: {} });

  await store.createPage({ slug: 'revenue-dashboard', title: 'Revenue Dashboard', typeId: dashboard.id, status: 'draft', ownerId: 'dev-user-1' });
  await store.createPage({ slug: 'q4-overview', title: 'Q4 Overview', typeId: dashboard.id, status: 'published', ownerId: 'dev-user-1' });
  await store.createPage({ slug: 'product-landing', title: 'Product Landing', typeId: landing.id, status: 'draft', ownerId: 'dev-user-1' });

  console.log('Seeded default page types and sample pages');
}

async function seedDemoVersions(pageStore: PageStore, fileStore: FileStore) {
  for (const [slug, html] of Object.entries(DEMO_BUNDLES)) {
    const page = await pageStore.getPageBySlug(slug);
    if (!page || page.currentVersionId) continue;

    const content = Buffer.from(html, 'utf-8');
    const hash = createHash('sha256').update(content).digest('hex');
    const storageKey = `bundles/${hash}.html`;

    if (!(await fileStore.exists(storageKey))) {
      await fileStore.put(storageKey, content);
    }

    const manifest: Manifest = {
      name: slug,
      type: 'hand-authored',
      contractVersion: '1',
      renderer: 'iframe',
      props: {},
      events: {},
      capabilities: [],
      libraries: [],
    };

    const version = await pageStore.createVersion({
      pageId: page.id,
      versionNumber: 1,
      parentVersionId: null,
      authorKind: 'person',
      authorId: 'dev-user-1',
      label: 'demo',
      storageKey,
      contentHash: hash,
      manifest,
      renderer: 'iframe',
      checkStatus: 'imported',
      checkReport: null,
      configSnapshot: null,
    });

    await pageStore.updatePageCurrentVersion(page.id, version.id);
    console.log(`Seeded demo version for ${slug}`);
  }
}
