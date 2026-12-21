import { v4 as uuidv4 } from 'uuid';
import type Database from 'better-sqlite3';
import type { PageStore, ListPagesOptions } from '../../core/adapters/PageStore';
import type { Page, PageType, Version, ContentBlock, BlockVersion, Renderer, PageStatus, CheckStatus, AuthorKind } from '../../core/types';

export class SQLitePageStore implements PageStore {
  constructor(private db: Database.Database) {}

  listPageTypes(): Promise<PageType[]> {
    const rows = this.db.prepare('SELECT * FROM aicms_PageTypes ORDER BY Name').all() as any[];
    return Promise.resolve(rows.map(rowToPageType));
  }

  getPageType(id: string): Promise<PageType | null> {
    const row = this.db.prepare('SELECT * FROM aicms_PageTypes WHERE Id = ?').get(id) as any;
    return Promise.resolve(row ? rowToPageType(row) : null);
  }

  getPageTypeByName(name: string): Promise<PageType | null> {
    const row = this.db.prepare('SELECT * FROM aicms_PageTypes WHERE Name = ?').get(name) as any;
    return Promise.resolve(row ? rowToPageType(row) : null);
  }

  async createPageType(data: Omit<PageType, 'id' | 'createdAt'>): Promise<PageType> {
    const id = uuidv4();
    this.db.prepare(`
      INSERT INTO aicms_PageTypes (Id, Name, SkillRef, DefaultRenderer, Config)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, data.name, data.skillRef, data.defaultRenderer, JSON.stringify(data.config));
    return (await this.getPageType(id))!;
  }

  listPages(opts: ListPagesOptions = {}): Promise<Page[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    let sql = `
      SELECT p.*, pt.Name AS TypeName, v.ContentHash AS CurrentVersionHash, v.AuthorId AS CurrentVersionAuthorId, v.AuthorKind AS CurrentVersionAuthorKind
      FROM aicms_Pages p
      LEFT JOIN aicms_PageTypes pt ON p.TypeId = pt.Id
      LEFT JOIN aicms_Versions v ON p.CurrentVersionId = v.Id
    `;

    if (opts.status) { conditions.push('p.Status = ?'); params.push(opts.status); }
    if (opts.typeId) { conditions.push('p.TypeId = ?'); params.push(opts.typeId); }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');

    sql += ' ORDER BY p.UpdatedAt DESC';

    if (opts.limit) {
      sql += ' LIMIT ?';
      params.push(opts.limit);
      if (opts.offset) { sql += ' OFFSET ?'; params.push(opts.offset); }
    }

    const rows = this.db.prepare(sql).all(...(params as Parameters<Database.Statement['all']>)) as any[];
    return Promise.resolve(rows.map(rowToPage));
  }

  getPage(id: string): Promise<Page | null> {
    const row = this.db.prepare(`
      SELECT p.*, pt.Name AS TypeName, v.ContentHash AS CurrentVersionHash, v.AuthorId AS CurrentVersionAuthorId, v.AuthorKind AS CurrentVersionAuthorKind
      FROM aicms_Pages p
      LEFT JOIN aicms_PageTypes pt ON p.TypeId = pt.Id
      LEFT JOIN aicms_Versions v ON p.CurrentVersionId = v.Id
      WHERE p.Id = ?
    `).get(id) as any;
    return Promise.resolve(row ? rowToPage(row) : null);
  }

  getPageBySlug(slug: string): Promise<Page | null> {
    const row = this.db.prepare(`
      SELECT p.*, pt.Name AS TypeName, v.ContentHash AS CurrentVersionHash, v.AuthorId AS CurrentVersionAuthorId, v.AuthorKind AS CurrentVersionAuthorKind
      FROM aicms_Pages p
      LEFT JOIN aicms_PageTypes pt ON p.TypeId = pt.Id
      LEFT JOIN aicms_Versions v ON p.CurrentVersionId = v.Id
      WHERE p.Slug = ?
    `).get(slug) as any;
    return Promise.resolve(row ? rowToPage(row) : null);
  }

  async createPage(data: Omit<Page, 'id' | 'createdAt' | 'updatedAt' | 'currentVersionId' | 'currentVersionHash' | 'currentVersionAuthorId' | 'currentVersionAuthorKind' | 'typeName'>): Promise<Page> {
    const id = uuidv4();
    this.db.prepare(`
      INSERT INTO aicms_Pages (Id, Slug, Title, TypeId, Status, OwnerId)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, data.slug, data.title, data.typeId, data.status, data.ownerId);
    return (await this.getPage(id))!;
  }

  updatePageCurrentVersion(pageId: string, versionId: string): Promise<void> {
    this.db.prepare(`UPDATE aicms_Pages SET CurrentVersionId = ?, UpdatedAt = datetime('now') WHERE Id = ?`)
      .run(versionId, pageId);
    return Promise.resolve();
  }

  updatePageStatus(pageId: string, status: PageStatus): Promise<void> {
    this.db.prepare(`UPDATE aicms_Pages SET Status = ?, UpdatedAt = datetime('now') WHERE Id = ?`)
      .run(status, pageId);
    return Promise.resolve();
  }

  listVersions(pageId: string): Promise<Version[]> {
    const rows = this.db.prepare(
      'SELECT * FROM aicms_Versions WHERE PageId = ? ORDER BY VersionNumber DESC'
    ).all(pageId) as any[];
    return Promise.resolve(rows.map(rowToVersion));
  }

  getVersion(id: string): Promise<Version | null> {
    const row = this.db.prepare('SELECT * FROM aicms_Versions WHERE Id = ?').get(id) as any;
    return Promise.resolve(row ? rowToVersion(row) : null);
  }

  async createVersion(data: Omit<Version, 'id' | 'createdAt'>): Promise<Version> {
    const id = uuidv4();
    this.db.prepare(`
      INSERT INTO aicms_Versions
        (Id, PageId, VersionNumber, ParentVersionId, AuthorKind, AuthorId, Label,
         StorageKey, ContentHash, Manifest, Renderer, CheckStatus, CheckReport, ConfigSnapshot)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, data.pageId, data.versionNumber, data.parentVersionId,
      data.authorKind, data.authorId, data.label,
      data.storageKey, data.contentHash,
      JSON.stringify(data.manifest),
      data.renderer, data.checkStatus,
      data.checkReport != null ? JSON.stringify(data.checkReport) : null,
      data.configSnapshot != null ? JSON.stringify(data.configSnapshot) : null,
    );
    return (await this.getVersion(id))!;
  }

  // ContentBlocks

  listBlocks(pageId: string): Promise<ContentBlock[]> {
    const rows = this.db.prepare(
      'SELECT * FROM aicms_ContentBlocks WHERE PageId = ? ORDER BY SlotKey'
    ).all(pageId) as any[];
    return Promise.resolve(rows.map(rowToBlock));
  }

  getBlock(id: string): Promise<ContentBlock | null> {
    const row = this.db.prepare('SELECT * FROM aicms_ContentBlocks WHERE Id = ?').get(id) as any;
    return Promise.resolve(row ? rowToBlock(row) : null);
  }

  getBlockBySlot(pageId: string, slotKey: string): Promise<ContentBlock | null> {
    const row = this.db.prepare(
      'SELECT * FROM aicms_ContentBlocks WHERE PageId = ? AND SlotKey = ?'
    ).get(pageId, slotKey) as any;
    return Promise.resolve(row ? rowToBlock(row) : null);
  }

  async createBlock(data: Omit<ContentBlock, 'id' | 'createdAt' | 'updatedAt' | 'currentVersionId'>): Promise<ContentBlock> {
    const id = uuidv4();
    this.db.prepare(`
      INSERT INTO aicms_ContentBlocks (Id, PageId, SlotKey, Title, Status, OwnerId)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, data.pageId, data.slotKey, data.title, data.status, data.ownerId);
    return (await this.getBlock(id))!;
  }

  updateBlockCurrentVersion(blockId: string, versionId: string): Promise<void> {
    this.db.prepare(`UPDATE aicms_ContentBlocks SET CurrentVersionId = ?, UpdatedAt = datetime('now') WHERE Id = ?`)
      .run(versionId, blockId);
    return Promise.resolve();
  }

  updateBlockStatus(blockId: string, status: PageStatus): Promise<void> {
    this.db.prepare(`UPDATE aicms_ContentBlocks SET Status = ?, UpdatedAt = datetime('now') WHERE Id = ?`)
      .run(status, blockId);
    return Promise.resolve();
  }

  // BlockVersions

  listBlockVersions(blockId: string): Promise<BlockVersion[]> {
    const rows = this.db.prepare(
      'SELECT * FROM aicms_BlockVersions WHERE BlockId = ? ORDER BY VersionNumber DESC'
    ).all(blockId) as any[];
    return Promise.resolve(rows.map(rowToBlockVersion));
  }

  getBlockVersion(id: string): Promise<BlockVersion | null> {
    const row = this.db.prepare('SELECT * FROM aicms_BlockVersions WHERE Id = ?').get(id) as any;
    return Promise.resolve(row ? rowToBlockVersion(row) : null);
  }

  async createBlockVersion(data: Omit<BlockVersion, 'id' | 'createdAt'>): Promise<BlockVersion> {
    const id = uuidv4();
    this.db.prepare(`
      INSERT INTO aicms_BlockVersions
        (Id, BlockId, VersionNumber, ParentVersionId, AuthorKind, AuthorId, Label,
         StorageKey, ContentHash, Manifest, Renderer, CheckStatus, CheckReport, ConfigSnapshot)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, data.blockId, data.versionNumber, data.parentVersionId,
      data.authorKind, data.authorId, data.label,
      data.storageKey, data.contentHash,
      JSON.stringify(data.manifest),
      data.renderer, data.checkStatus,
      data.checkReport != null ? JSON.stringify(data.checkReport) : null,
      data.configSnapshot != null ? JSON.stringify(data.configSnapshot) : null,
    );
    return (await this.getBlockVersion(id))!;
  }
}

function rowToPageType(row: any): PageType {
  return {
    id: row.Id,
    name: row.Name,
    skillRef: row.SkillRef,
    defaultRenderer: row.DefaultRenderer as Renderer,
    config: JSON.parse(row.Config),
    createdAt: row.CreatedAt,
  };
}

function rowToPage(row: any): Page {
  return {
    id: row.Id,
    slug: row.Slug,
    title: row.Title,
    typeId: row.TypeId,
    typeName: row.TypeName ?? undefined,
    status: row.Status as PageStatus,
    ownerId: row.OwnerId,
    currentVersionId: row.CurrentVersionId ?? null,
    currentVersionHash: row.CurrentVersionHash ?? null,
    currentVersionAuthorId: row.CurrentVersionAuthorId ?? null,
    currentVersionAuthorKind: row.CurrentVersionAuthorKind ?? null,
    createdAt: row.CreatedAt,
    updatedAt: row.UpdatedAt,
  };
}

function rowToVersion(row: any): Version {
  return {
    id: row.Id,
    pageId: row.PageId,
    versionNumber: row.VersionNumber,
    parentVersionId: row.ParentVersionId ?? null,
    authorKind: row.AuthorKind as AuthorKind,
    authorId: row.AuthorId,
    label: row.Label ?? null,
    storageKey: row.StorageKey,
    contentHash: row.ContentHash,
    manifest: JSON.parse(row.Manifest),
    renderer: (row.Renderer ?? null) as Renderer | null,
    checkStatus: row.CheckStatus as CheckStatus,
    checkReport: row.CheckReport ? JSON.parse(row.CheckReport) : null,
    configSnapshot: row.ConfigSnapshot ? JSON.parse(row.ConfigSnapshot) : null,
    createdAt: row.CreatedAt,
  };
}

function rowToBlock(row: any): ContentBlock {
  return {
    id: row.Id,
    pageId: row.PageId,
    slotKey: row.SlotKey,
    title: row.Title,
    status: row.Status as PageStatus,
    ownerId: row.OwnerId,
    currentVersionId: row.CurrentVersionId ?? null,
    createdAt: row.CreatedAt,
    updatedAt: row.UpdatedAt,
  };
}

function rowToBlockVersion(row: any): BlockVersion {
  return {
    id: row.Id,
    blockId: row.BlockId,
    versionNumber: row.VersionNumber,
    parentVersionId: row.ParentVersionId ?? null,
    authorKind: row.AuthorKind as AuthorKind,
    authorId: row.AuthorId,
    label: row.Label ?? null,
    storageKey: row.StorageKey,
    contentHash: row.ContentHash,
    manifest: JSON.parse(row.Manifest),
    renderer: (row.Renderer ?? null) as Renderer | null,
    checkStatus: row.CheckStatus as CheckStatus,
    checkReport: row.CheckReport ? JSON.parse(row.CheckReport) : null,
    configSnapshot: row.ConfigSnapshot ? JSON.parse(row.ConfigSnapshot) : null,
    createdAt: row.CreatedAt,
  };
}
