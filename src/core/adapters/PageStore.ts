import type { Page, PageType, Version, ContentBlock, BlockVersion } from '../types';

export interface ListPagesOptions {
  status?: string;
  typeId?: string;
  limit?: number;
  offset?: number;
}

export interface PageStore {
  listPageTypes(): Promise<PageType[]>;
  getPageType(id: string): Promise<PageType | null>;
  getPageTypeByName(name: string): Promise<PageType | null>;
  createPageType(data: Omit<PageType, 'id' | 'createdAt'>): Promise<PageType>;

  listPages(opts?: ListPagesOptions): Promise<Page[]>;
  getPage(id: string): Promise<Page | null>;
  getPageBySlug(slug: string): Promise<Page | null>;
  createPage(data: Omit<Page, 'id' | 'createdAt' | 'updatedAt' | 'currentVersionId' | 'currentVersionHash' | 'currentVersionAuthorId' | 'currentVersionAuthorKind' | 'typeName'>): Promise<Page>;
  updatePageCurrentVersion(pageId: string, versionId: string): Promise<void>;
  updatePageStatus(pageId: string, status: Page['status']): Promise<void>;

  listVersions(pageId: string): Promise<Version[]>;
  getVersion(id: string): Promise<Version | null>;
  createVersion(data: Omit<Version, 'id' | 'createdAt'>): Promise<Version>;

  listBlocks(pageId: string): Promise<ContentBlock[]>;
  getBlock(id: string): Promise<ContentBlock | null>;
  getBlockBySlot(pageId: string, slotKey: string): Promise<ContentBlock | null>;
  createBlock(data: Omit<ContentBlock, 'id' | 'createdAt' | 'updatedAt' | 'currentVersionId'>): Promise<ContentBlock>;
  updateBlockCurrentVersion(blockId: string, versionId: string): Promise<void>;
  updateBlockStatus(blockId: string, status: ContentBlock['status']): Promise<void>;

  listBlockVersions(blockId: string): Promise<BlockVersion[]>;
  getBlockVersion(id: string): Promise<BlockVersion | null>;
  createBlockVersion(data: Omit<BlockVersion, 'id' | 'createdAt'>): Promise<BlockVersion>;
}
