import 'dotenv/config';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const API = process.env.MAIN_APP_URL ?? `http://localhost:${process.env.MAIN_APP_PORT ?? 3000}`;
const DISPLAY = process.env.DISPLAY_APP_URL ?? `http://localhost:${process.env.DISPLAY_APP_PORT ?? 3001}`;

async function call(path: string, options?: RequestInit) {
  const res = await fetch(`${API}${path}`, options);
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`CMS API ${path} → ${res.status}: ${text}`);
  }
  return res.json();
}

const server = new McpServer({ name: 'ai-cms', version: '0.1.0' });

server.registerTool(
  'list_page_types',
  { description: 'List all page types available in the CMS (e.g. dashboard, landing-page)' },
  async () => {
    const data = await call('/api/pages/types');
    return { content: [{ type: 'text' as const, text: JSON.stringify(data.types, null, 2) }] };
  },
);

server.registerTool(
  'list_pages',
  { description: 'List all pages in the CMS with their ID, slug, status, and current version' },
  async () => {
    const data = await call('/api/pages');
    return { content: [{ type: 'text' as const, text: JSON.stringify(data.pages, null, 2) }] };
  },
);

server.registerTool(
  'get_page',
  {
    description: 'Get details for a single page by ID',
    inputSchema: { id: z.string().describe('Page ID') },
  },
  async ({ id }) => {
    const data = await call(`/api/pages/${id}`);
    return { content: [{ type: 'text' as const, text: JSON.stringify(data.page, null, 2) }] };
  },
);

server.registerTool(
  'create_page',
  {
    description: 'Create a new page in the CMS',
    inputSchema: {
      title: z.string().describe('Human-readable page title'),
      slug: z.string().describe('URL-safe slug, e.g. "q4-dashboard"'),
      typeId: z.string().describe('Page type ID — get from list_page_types'),
    },
  },
  async ({ title, slug, typeId }) => {
    const data = await call('/api/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, slug, typeId }),
    });
    return { content: [{ type: 'text' as const, text: JSON.stringify(data.page, null, 2) }] };
  },
);

server.registerTool(
  'list_versions',
  {
    description: 'List all versions for a page',
    inputSchema: { pageId: z.string().describe('Page ID') },
  },
  async ({ pageId }) => {
    const data = await call(`/api/pages/${pageId}/versions`);
    return { content: [{ type: 'text' as const, text: JSON.stringify(data.versions, null, 2) }] };
  },
);

server.registerTool(
  'upload_version',
  {
    description: `Upload a self-contained HTML document as a new version of a page.

RULES — the bundle will be rejected if any of these are violated:
- Must be a complete <!DOCTYPE html> document
- All CSS and JS must be inline — no <link> or <script src="..."> to external URLs
- No fetch(), XMLHttpRequest, or WebSocket calls to arbitrary URLs
- No eval(), Function(), or dynamic import()
- No external images — use inline SVG or data: URIs
- No hardcoded credentials, tokens, connection strings, or PII
The CSP on the display site enforces connect-src 'none', so external calls will be blocked anyway.

DATA — if the bundle needs data from the host app, use these two patterns only:

1. URL params (initial state / deep-linking):
   Read on load: const params = new URLSearchParams(location.search);
   e.g. ?region=africa&year=2023

2. postMessage (dynamic updates from parent):
   window.addEventListener('message', (e) => {
     if (e.origin !== document.referrer.replace(/\\/$/, '') && e.origin !== location.origin) return;
     if (e.data?.type !== 'cms:props') return;
     // apply e.data fields
   });
   ALWAYS validate e.origin before trusting message data.
   ALWAYS check e.data.type to ignore unrelated messages.

Declare accepted props in the manifest (name, type, description) so the host app knows what to pass.`,
    inputSchema: {
      pageId: z.string().describe('Page ID to add a version to'),
      html: z.string().describe('Complete self-contained HTML document'),
      label: z.string().optional().describe('Short label, e.g. "initial draft"'),
    },
  },
  async ({ pageId, html, label }) => {
    const data = await call(`/api/pages/${pageId}/versions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ html, label }),
    });
    const v = data.version;
    const viewUrl = `${DISPLAY}/bundle/${v.contentHash}`;
    return {
      content: [{
        type: 'text' as const,
        text: `Version v${v.versionNumber} saved.\nHash: ${v.contentHash}\nView: ${viewUrl}`,
      }],
    };
  },
);

const transport = new StdioServerTransport();
server.connect(transport).catch((err: unknown) => {
  process.stderr.write(`MCP server error: ${err}\n`);
  process.exit(1);
});
