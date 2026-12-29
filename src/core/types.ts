export type Renderer = 'spec' | 'function' | 'iframe';
export type PageStatus = 'draft' | 'published' | 'archived';
export type CheckStatus = 'pending' | 'passed' | 'failed' | 'imported';
export type AuthorKind = 'person' | 'ai';
export type Role = 'viewer' | 'editor' | 'publisher' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface PageType {
  id: string;
  name: string;
  skillRef: string | null;
  defaultRenderer: Renderer;
  config: Record<string, unknown>;
  createdAt: string;
}

export interface Page {
  id: string;
  slug: string;
  title: string;
  typeId: string;
  typeName?: string;
  status: PageStatus;
  ownerId: string;
  currentVersionId: string | null;
  currentVersionHash: string | null;
  currentVersionAuthorId: string | null;
  currentVersionAuthorKind: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Manifest {
  name: string;
  type: string;
  contractVersion: string;
  renderer: Renderer;
  props: Record<string, string>;
  events: Record<string, string>;
  capabilities: string[];
  libraries: Array<{ name: string; version: string }>;
}

export interface Version {
  id: string;
  pageId: string;
  versionNumber: number;
  parentVersionId: string | null;
  authorKind: AuthorKind;
  authorId: string;
  label: string | null;
  storageKey: string;
  contentHash: string;
  manifest: Manifest;
  renderer: Renderer | null;
  checkStatus: CheckStatus;
  checkReport: unknown | null;
  configSnapshot: unknown | null;
  createdAt: string;
}

export interface ContentBlock {
  id: string;
  pageId: string;
  slotKey: string;
  title: string;
  status: PageStatus;
  ownerId: string;
  currentVersionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlockVersion {
  id: string;
  blockId: string;
  versionNumber: number;
  parentVersionId: string | null;
  authorKind: AuthorKind;
  authorId: string;
  label: string | null;
  storageKey: string;
  contentHash: string;
  manifest: Manifest;
  renderer: Renderer | null;
  checkStatus: CheckStatus;
  checkReport: unknown | null;
  configSnapshot: unknown | null;
  createdAt: string;
}
