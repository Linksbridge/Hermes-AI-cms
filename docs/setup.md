# Setup guide

Four fidelity levels, same codebase, different adapters.

| Level | Where | DB | Files | Status |
|---|---|---|---|---|
| 1 | Laptop, no Docker | SQLite | Local folder | **Built — start here** |
| 2 | Laptop + Docker | SQL Server (dev container) | Azurite | Milestone 6 |
| 3 | Personal Azure | Azure SQL | Blob Storage | Milestone 8 |
| 4 | Work Azure | Azure SQL | Blob Storage | Milestone 8 |

---

## Prerequisites (all levels)

| Tool | Min version | Check |
|---|---|---|
| Node.js | 20 | `node --version` |
| npm | 10 | `npm --version` |
| Git | any | `git --version` |

Level 2+:
- Docker Desktop (or Docker Engine)

Level 3+:
- Azure CLI — `az --version`
- Azure Developer CLI (azd) — `azd version`
- Bicep CLI — `az bicep version` (or `bicep --version`)

---

## Level 1 — Local, no cloud

### 1. Get the code

```bash
git clone <repo-url> ai-cms
cd ai-cms
```

Or if starting from the reference pack:

```bash
# repo already initialised from ai-cms-reference/
cd /path/to/ai-cms
git init
```

### 2. Install dependencies

```bash
npm install
```

> **Known issue — npm cache permission error (`EACCES`)**
> If you see `permission denied, rename ... _cacache/...`, the npm cache has a root-owned directory.
> Fix: use a temporary cache location.
>
> ```bash
> npm install --cache /tmp/npm-cache-ai-cms
> ```
>
> To permanently fix the cache ownership (requires sudo):
> ```bash
> sudo chown -R $(whoami) ~/.npm
> npm install
> ```

### 3. Create your `.env`

```bash
cp .env.example .env
```

The defaults in `.env.example` are correct for Level 1. No changes needed to get started.

Key variables explained:

| Variable | Default | What it does |
|---|---|---|
| `NODE_ENV` | `development` | Never set to `production` locally |
| `CMS_STORAGE_LEVEL` | `1` | Selects SQLite + local file adapter |
| `CMS_DEV_LOGIN` | `true` | Injects a fake admin user — **local only** |
| `MAIN_APP_PORT` | `3000` | Express API server |
| `DISPLAY_APP_PORT` | `3001` | Display site (sandbox origin) |
| `SQLITE_PATH` | `./.data/aicms.db` | Created automatically on first run |
| `FILE_STORE_PATH` | `./.data/files` | Created automatically on first run |
| `CMS_FAKE_MODEL` | `true` | Returns canned pages without calling Claude API |
| `ANTHROPIC_API_KEY` | _(unset)_ | Required only when `CMS_FAKE_MODEL=false` |

### 4. Verify the environment

```bash
npm run doctor
```

All checks should pass. If `.data` is missing, that's expected — it is created on first run.

### 5. Start development

```bash
npm run dev
```

Starts three processes:

| Process | URL | What |
|---|---|---|
| Main app | http://localhost:3000 | Express API — `/api/health`, `/api/pages`, `/api/pages/:id/versions` |
| Display app | http://localhost:3001 | Sandbox origin — serves signed bundles at `/bundle/:hash` |
| Admin UI | http://localhost:5173 | Vite + React — proxies `/api` to :3000 |

Open **http://localhost:5173** — you should see the Pages list with three seeded sample pages.

### 6. Verify API directly

```bash
curl http://localhost:3000/api/health
# {"ok":true,"storageLevel":1,"devLogin":true}

curl http://localhost:3000/api/pages
# {"pages":[...]}
```

### First-run behaviour

On first start, the main app:
1. Creates `.data/aicms.db` and `.data/files/`
2. Runs migrations 1–3 — tables, content blocks, and updated `CheckStatus` constraint
3. Seeds three page types (dashboard, landing-page, interactive-tool)
4. Seeds three sample pages

Re-running does not re-seed (checks for empty tables first).

### Creating and viewing a version (Milestone 2)

1. Open the admin UI at http://localhost:5173
2. Click any page title to open the page detail view
3. Click **New version** and paste self-contained HTML into the textarea
4. Click **Save version** — the bundle is hashed (SHA-256), stored in `.data/files/bundles/`, and a Version record created with `checkStatus: imported`
5. Click **View ↗** next to the new version to open it in the display site at `http://localhost:3001/bundle/<hash>`

The display site serves the bundle with a strict CSP (`connect-src 'none'`, no external loads). `checkStatus: imported` is the M2 bypass path — the checker pipeline (M4) will gate on `passed` instead.

You can also use the sample HTML from `sample/bundle.html` as test content.

### Reset the database

```bash
rm -rf .data/
npm run dev   # re-seeds on next start
```

---

## Deployed — Azure App Service (Level 1, SQLite)

The app currently runs on Azure App Service (Linux, Node 22, B1 plan) with SQLite on the persistent `/home` volume. This is a working deployment, not the final architecture — it covers Milestones 1–3 without cloud database or blob storage.

### What's running

| Component | URL | Notes |
|---|---|---|
| Main app + admin UI | `https://hermes-ai-cms.azurewebsites.net` | Express API + Vite-built React UI |
| Auth | Microsoft Entra (Easy Auth v2) | Linksbridge tenant only; `/api/*` excluded from redirect |
| CI/CD | GitHub Actions → `main` branch | Build on ubuntu-22.04, deploy via `az webapp deploy --type zip` |

### CI/CD pipeline

`.github/workflows/deploy.yml` runs on every push to `main`:

1. Build on `ubuntu-22.04` — required so `better-sqlite3` native addon compiles against GLIBC 2.35, which matches the Azure container
2. `npm run build` — type-check + Vite bundle (outputs to `dist/ui/`)
3. `npm prune --omit=dev` — strip dev dependencies before zip
4. Zip everything except `.git`, `.data`, `.env*` — includes `node_modules/` and `dist/ui/`
5. Deploy via `az webapp deploy --type zip --async true` — async avoids the 10-minute startup polling timeout

Required GitHub secret:

| Secret | Value |
|---|---|
| `AZURE_CREDENTIALS` | Service principal JSON: `{"clientId":"...","clientSecret":"...","subscriptionId":"...","tenantId":"..."}` |

To create the service principal:
```bash
az ad sp create-for-rbac \
  --name "hermes-ai-cms-deploy" \
  --role contributor \
  --scopes /subscriptions/<sub>/resourceGroups/rg-ai-cms \
  --sdk-auth
```

### Azure App Settings

| Setting | Value | Notes |
|---|---|---|
| `NODE_ENV` | `production` | |
| `CMS_STORAGE_LEVEL` | `1` | SQLite + local file adapter |
| `SQLITE_PATH` | `/home/data/aicms.db` | Persisted across restarts — must start with `/home/` |
| `FILE_STORE_PATH` | `/home/data/files` | Same — must start with `/home/` |
| `WEBSITE_RUN_FROM_PACKAGE` | `1` | Mounts zip read-only; bypasses Oryx startup script |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | `false` | Prevents Oryx from running `npm install` (times out on B1) |
| `ENABLE_ORYX_BUILD` | `false` | Belt-and-suspenders Oryx disable |
| `WEBSITES_ENABLE_APP_SERVICE_STORAGE` | `true` | Enables `/home` persistent volume |
| `MAIN_APP_URL` | `https://hermes-ai-cms.azurewebsites.net` | |
| `DISPLAY_APP_URL` | `https://hermes-ai-cms.azurewebsites.net` | Same origin for now (display site not yet separate) |
| `MICROSOFT_PROVIDER_AUTHENTICATION_SECRET` | _(rotated, in portal)_ | Easy Auth client secret — never in code |
| `CMS_API_KEY` | _(random 256-bit hex, in portal)_ | Service-to-service API key for MCP integration |

> **Important:** `SQLITE_PATH` and `FILE_STORE_PATH` must use `/home/...` paths.
> On Windows dev machines, avoid setting these via Git Bash — it expands `/home` to `C:/Program Files/Git/home`.
> Use PowerShell or the Azure portal to set them.

### Authentication

Easy Auth v2 is configured on the App Service with:
- **Provider:** Microsoft Entra (Linksbridge tenant `08da5958-7890-484c-b92c-ba495b4218bd`)
- **App registration:** `Hermes AI CMS` (`f47fd873-c959-449a-aa87-7b0771f4d498`)
- **Audience:** `AzureADMyOrg` — Linksbridge accounts only
- **Unauthenticated action:** `RedirectToLoginPage` — browsers get redirected to Microsoft login
- **Excluded paths:** `/api/*` — API routes bypass Easy Auth's redirect requirement

The Express server then handles auth in layers:
1. `easyAuthMiddleware` reads `X-MS-CLIENT-PRINCIPAL` headers injected by Easy Auth and populates `req.user` with the signed-in user's name, email, and OID
2. `apiKeyMiddleware` accepts an `Authorization: Bearer <key>` header as an alternative to Easy Auth headers — used by server-to-server callers
3. `requireAuth()` on each API route rejects requests where neither produced a user

Browser users → Easy Auth injects claims → `req.user` populated → API works.
Service callers → pass `Authorization: Bearer <CMS_API_KEY>` → `req.user` set to service account → API works.

### MCP integration (1000MonkeysAPI)

The CMS is exposed to Claude via the 1000MonkeysAPI function app at `/api/cms-mcp`. That app proxies six CMS tools to this API using the `CMS_API_KEY`.

Required app settings on 1000MonkeysAPI:

| Setting | Value |
|---|---|
| `CMS_API_URL` | `https://hermes-ai-cms.azurewebsites.net` |
| `CMS_DISPLAY_URL` | `https://hermes-ai-cms.azurewebsites.net` |
| `CMS_API_KEY` | _(same value as `CMS_API_KEY` on hermes-ai-cms)_ |

To generate a new API key if rotation is needed:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Then update `CMS_API_KEY` on **both** app services.

### Known limitations of this deployment

- SQLite on `/home` works but is single-instance only. Scaling out (multiple App Service instances) would corrupt the database. Stay at one instance until migrated to Azure SQL (Level 3/4).
- The display site runs on the same origin as the admin app — the sandbox iframe is not fully isolated. Acceptable for Milestone 1–3; fixed when the display app gets its own App Service and domain.
- `WEBSITE_RUN_FROM_PACKAGE=1` mounts the zip read-only. The app cannot write to its own directory, which is expected. All writes go to `/home/data/`.

---

## Level 2 — Docker (SQL Server + Azurite)

> **Not yet implemented.** Target: Milestone 6.

When built, the setup will be:

```bash
# Start SQL Server dev container + Azurite
npm run db:up          # docker compose up -d

# Point .env at the containers
CMS_STORAGE_LEVEL=2
SQLSERVER_CONNECTION=Server=localhost,1433;Database=aicms;User Id=sa;Password=<local-dev-only>;TrustServerCertificate=true
AZURITE_CONNECTION=UseDevelopmentStorage=true

npm run dev
```

The adapter interfaces (`PageStore`, `FileStore`) are the only thing that changes — the rest of the app is identical to Level 1.

---

## Level 3 & 4 — Azure

> **Not yet implemented.** Target: Milestone 8 (Bicep + azd). Documented here so the design is clear before building.

### Azure resources required

| Resource | Service | Notes |
|---|---|---|
| Main app | App Service (Linux, Node) | API + admin UI + MCP server |
| Display site | App Service (second, small) | Signed bundles only, separate domain |
| Database | Azure SQL — Basic/S0 | Schema `aicms`; serverless is an option |
| File storage | Blob Storage | Content-hash keys; no public access |
| Secrets | Key Vault | Model API key, bundle signing key |
| Identity | Managed Identity (system) | No connection strings, no passwords |
| Auth | Microsoft Entra | App Service Authentication (EasyAuth) |
| Logs | Application Insights | Linked to both app services |

### Pre-deployment checklist

Work through these **before** running `azd up` — some require IT/admin involvement and can take days.

**Networking and firewall**
- [ ] Outbound internet access from App Service to `api.anthropic.com` — needs firewall/proxy allowlist at work
- [ ] Decision: private endpoints for SQL + Blob (adds VNet complexity) or public with firewall rules
- [ ] VNet subnet ID if using private endpoints

**Entra (Azure AD)**
- [ ] Permission to create an App Registration (or ask IT to create one)
- [ ] App Registration created: redirect URI = `https://<main-app-hostname>/.auth/login/aad/callback`
- [ ] Client secret or certificate created and noted (goes into Key Vault, not `.env`)
- [ ] Admin consent granted if the tenant requires it
- [ ] Entra admin role on the SQL logical server (needed to create the DB user for managed identity)

**Azure Policy compliance**
- [ ] Check policies in the target subscription: mandatory tags, TLS minimum version, no-public-blob, naming conventions
- [ ] Identify required tags (`namePrefix`, `tags` object in Bicep parameters)
- [ ] Confirm whether existing App Service plan can be reused (`existingPlanId` parameter) or new plan needed

**Existing resources**
- [ ] Note any existing Key Vault name (`existingKeyVaultName`)
- [ ] Note existing App Service plan ID if sharing
- [ ] Note existing SQL logical server if reusing

**DNS and certificates**
- [ ] Choose display site hostname (must be different domain/subdomain from main app — different origin)
- [ ] DNS ownership and certificate process confirmed

**Employment/IP check**
- [ ] If building at home for work use: check employment agreement on IP ownership before investing heavily

### Azure setup steps (once Milestone 8 is built)

```bash
# 1. Login
az login
azd auth login

# 2. Create environment (dev / prod)
azd env new cms-dev

# 3. Set parameters
azd env set AZURE_LOCATION uksouth
azd env set NAME_PREFIX cms
azd env set EXISTING_PLAN_ID ""          # or /subscriptions/.../resourceGroups/.../providers/...
azd env set EXISTING_KEY_VAULT_NAME ""   # or your-vault-name
azd env set DISPLAY_HOSTNAME cms-display.yourdomain.com
# ... see infra/main.parameters.json for full list

# 4. Provision + deploy
azd up

# 5. Bootstrap (run once after first provision)
# Creates DB user for managed identity, seeds page types, grants first admin role
npm run bootstrap -- --env cms-dev

# 6. Verify
npm run doctor -- --env cms-dev
```

### App Service environment variables (set via azd / App Settings)

These replace `.env` in production. Never commit secrets.

```
NODE_ENV=production
CMS_STORAGE_LEVEL=3
CMS_DEV_LOGIN=                        # must be absent or false
MAIN_APP_URL=https://cms.yourdomain.com
DISPLAY_APP_URL=https://cms-display.yourdomain.com
AZURE_SQL_SERVER=<server>.database.windows.net
AZURE_SQL_DATABASE=aicms
AZURE_STORAGE_ACCOUNT=<account>
KEY_VAULT_NAME=<vault>
ENTRA_TENANT_ID=<tenant>
ENTRA_CLIENT_ID=<client>
CMS_FAKE_MODEL=false
# ANTHROPIC_API_KEY comes from Key Vault via Key Vault reference:
# @Microsoft.KeyVault(SecretUri=https://<vault>.vault.azure.net/secrets/model-api-key/)
```

### Database setup detail

The managed identity approach means **no passwords in config**:

1. App Service gets a system-assigned managed identity
2. Bicep grants the identity `db_datareader` + `db_datawriter` on `aicms` schema only
3. First-time only: someone with Entra admin role on the SQL server runs:
   ```sql
   CREATE USER [<app-service-name>] FROM EXTERNAL PROVIDER;
   ALTER ROLE db_datareader ADD MEMBER [<app-service-name>];
   ALTER ROLE db_datawriter ADD MEMBER [<app-service-name>];
   GRANT ALTER ON SCHEMA::aicms TO [<app-service-name>];
   ```
4. `bootstrap` script handles step 3 under an admin identity
5. `doctor` flags clearly if the app identity cannot log in yet

### Key Vault secrets to create

| Secret name | Contains |
|---|---|
| `model-api-key` | Anthropic API key |
| `bundle-signing-key` | HMAC key for signing bundles (random 256-bit, base64) |
| `entra-client-secret` | Entra app registration client secret (if not using cert) |

Generate signing key:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Display site — CSP headers

The display App Service must set these response headers on all bundle responses:

```
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
```

The main app must set `X-Frame-Options: DENY` (the admin UI should never be iframed).

### Operational notes

- Keep both apps **stateless** — no in-process sessions or caches. App Service can scale out.
- Long checker runs (headless browser tier, deferred): return a job ID immediately, finish in a worker thread. If that is not enough: Azure Queue + WebJob or Function.
- Request timeout on App Service is ~230 s — budget accordingly.
- Signing key lives in Key Vault. Plan rotation: new key → old key kept for reads for one TTL period → delete old key. The display site verifies with the current key only.
- Do not use SQLite on App Service — `/home` is a network share and WAL mode breaks on network filesystems.
- Application Insights: instrument both apps with the same connection string. Use `operationId` to correlate checker runs with the page version they processed.

---

## Troubleshooting

### `npm install` fails with `EACCES`
See Level 1 step 2. Use `--cache /tmp/npm-cache-ai-cms`.

### Port already in use
```bash
lsof -i :3000   # find the process
kill <PID>
```

### SQLite locked
Only one `tsx watch` process should be running against the same `.data/aicms.db`. Check for stale processes:
```bash
ps aux | grep tsx
```

### Dev login not working (401 from API)
Check `.env` has `CMS_DEV_LOGIN=true` and `NODE_ENV=development`. The middleware throws if `NODE_ENV=production`.

### `tsc --noEmit` errors after editing
Run `npm run build` to see full type errors. The `moduleResolution: Bundler` setting means no `.js` extensions needed on relative imports.

### Azure: `doctor` reports DB login failure
The managed identity DB user has not been created yet. Run `npm run bootstrap` with an identity that has the Entra admin role on the SQL logical server.

### Azure: display site returns 403
Check the bundle signing key is in Key Vault and the managed identity has `get` permission on secrets. Run `npm run doctor` for a full checklist.
