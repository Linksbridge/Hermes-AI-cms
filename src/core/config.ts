import 'dotenv/config';

function optional(key: string, defaultVal: string): string {
  return process.env[key] ?? defaultVal;
}

const nodeEnv = optional('NODE_ENV', 'development');
const devLogin = process.env.CMS_DEV_LOGIN === 'true';

if (devLogin && nodeEnv === 'production') {
  throw new Error('CMS_DEV_LOGIN cannot be enabled in production');
}

export const config = {
  nodeEnv,
  storageLevel: parseInt(optional('CMS_STORAGE_LEVEL', '1'), 10),
  devLogin,

  mainPort: parseInt(process.env.PORT ?? optional('MAIN_APP_PORT', '3000'), 10),
  displayPort: parseInt(optional('DISPLAY_APP_PORT', '3001'), 10),
  mainUrl: optional('MAIN_APP_URL', 'http://localhost:3000'),
  displayUrl: optional('DISPLAY_APP_URL', 'http://localhost:3001'),

  sqlite: {
    path: optional('SQLITE_PATH', './.data/aicms.db'),
  },
  fileStore: {
    path: optional('FILE_STORE_PATH', './.data/files'),
  },

  fakeModel: process.env.CMS_FAKE_MODEL === 'true',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
} as const;
