# INDEX.md — Project Map for AI Agents

> Generated: 2026-11-15 by /index-md. If older than 14 days, suggest running /index-md again.
> Read THIS file instead of scanning the repo. Never read files listed in § 9 Secrets map.

## 1. Overview

Aplaus is an unofficial Librus Synergia client: a pnpm monorepo combining a REST API on Cloudflare Workers with a React PWA. `packages/librus-client` is a deep module owning the entire unofficial Librus protocol (login dance with the `x-baner` header, cookie jars, G-gateway and M-messages sessions, typed readers). `apps/data-service` is a Hono Worker that stores only device tokens, account metadata and cookie jars in KV (never passwords) and proxies typed reads, plus a 5-minute cron that polls 8 resources and sends web push. `apps/web` is a React 19 + Vite + Tailwind v4 PWA with offline cache and push. A fourth package, `packages/librus-mcp`, exposes a subset of the client as a local stdio MCP server for chatting with an AI about school data. Deploys are CI-only with canary + readiness-gate + rollback; docs truth and generated-type freshness are enforced in CI like tests.

## 2. Tech stack

| Package | Language | Framework / runtime | Key dependencies |
|---|---|---|---|
| root | TypeScript 5.9 | Node 22 (`.nvmrc`), pnpm 12.18 | biome 2.4.4, vitest 4, knip, taze, tsx, semantic-release, simple-git-hooks |
| `packages/librus-client` | TS (no build step, consumed as source) | Node tests | none (plain `fetch`, injectable `HttpDeps`) |
| `packages/librus-mcp` | TS (tsx) | stdio MCP server | `@modelcontextprotocol/sdk`, `@repo/librus-client`, zod 4 |
| `apps/data-service` | TS | Cloudflare Workers (WorkerEntrypoint, `nodejs_compat`, compat date `2026-10-07`) | hono 4, `@hono/zod-validator`, zod 4, `webpush-webcrypto`, wrangler 4, `@cloudflare/vitest-plugin` |
| `apps/web` | TS + React 19 | Vite 7, PWA (injectManifest service worker `src/sw.ts`) | Tailwind 4 (`@tailwindcss/vite`), TanStack Query 5, Radix UI, Tabler icons, cva/clsx/tailwind-merge, vite-plugin-pwa, workbox, wrangler |

## 3. Directory map

| Path | Purpose |
|---|---|
| `apps/data-service/` | Hono API on CF Workers; envs dev/staging/production in `wrangler.jsonc`; KV only |
| `apps/data-service/src/index.ts` | Worker entrypoint class (fetch + cron `scheduled()`) |
| `apps/data-service/src/hono/` | `app.ts` + `handlers/` (thin) + `services/` (logic) + `middleware/` + `schemas/` (zod) + `types/` (Result) + `utils/` |
| `apps/data-service/src/kv/` | typed KV access: `store.ts`, `login-throttle.ts`, `push-store.ts` |
| `apps/data-service/scripts/` | `send-test-push.mjs` — send a test web push locally |
| `apps/web/` | React PWA; `index.html` (boot splash), `vite.config.ts`, `wrangler.jsonc` (assets-only Worker) |
| `apps/web/src/features/` | one dir per screen: auth, dashboard, grades, timetable, homework, attendance, messages, notifications, shell, school, notices, notes, conferences, justifications |
| `apps/web/src/lib/` | `api.ts`, `auth.tsx`, `router.tsx` (custom pushState router), `theme.tsx`, `offline-cache.ts` (IndexedDB), `push.ts`, `credentials.ts`, `usePullToRefresh.ts` |
| `apps/web/src/components/` | `Loader.tsx` (CRS loader + ButtonSpinner), `DetailOverlay.tsx`, `ui/` (hand-ported shadcn) |
| `packages/librus-client/` | whole Librus protocol; flat `src/*.ts`, barrel `index.ts` |
| `packages/librus-mcp/` | local MCP server (5 read-only tools, Polish) |
| `scripts/` | repo tooling: `doc-drift.ts`, `runtime-types-drift.ts`, `deploy-target.ts`, `init-project.ts` + `*.test.ts` files |
| `.claude/` | `CLAUDE.md` → symlink to `../AGENTS.md`; `rules/` (5 cross-cutting + `data-service/` 3), `agents/`, `commands/`, `settings.json` |
| `.biome-plugins/` | 5 Grit plugins: no-raw-throw, no-then-chains, no-ts-ignore, no-as-any, no-todo-comments |
| `.github/` | 6 workflows, dependabot.yml, CODEOWNERS, CONTRIBUTING/SECURITY/SUPPORT/CODE_OF_CONDUCT |
| `plans/` | PRD + phase plans (aplaus, better-auth, cf-standards, redesign-ui) |
| `docs/` | EMPTY directory |
| `crs-assets/` | owner's design/brand assets (excluded from biome + knip); `docs/` project rulebooks, `crack-button/` standalone React demo, `crs-theme.css`, `loader.tsx`, `sidedocs.tsx`, `wifi-spinner.md` |
| `public/` (root) | stray brand photos (`logo-light.heic`, `logo.JPG`) — not referenced by any app |
| `librus-api-audit.md` / `.json` | ground-truth audit of the unofficial Librus API (md human-readable, json 540 KB data) |

## 4. Key files & entry points

| File | Role |
|---|---|
| `apps/data-service/src/index.ts` | Worker entry: `DataService extends WorkerEntrypoint<Env>`, forwards to `App.fetch`, runs `scheduled()` cron (skips without VAPID secrets) |
| `apps/data-service/src/hono/app.ts` | Hono app + middleware chain (requestId → onError → cors); routes wired here |
| `apps/data-service/wrangler.jsonc` | 3 envs (`aplaus-ds-dev` / `aplaus-api` staging / `aplaus-production`), KV binding `KV`, ratelimits, `*/5` cron, observability |
| `apps/data-service/service-bindings.d.ts` | widens per-env vars to `string`, adds optional `VAPID_*` to `Env` |
| `apps/data-service/worker-configuration.d.ts` | GENERATED (623 KB) — never edit by hand; `pnpm run cf-typegen` |
| `apps/web/src/main.tsx` | web entry: registerSW, QueryClientProvider, renders `App` |
| `apps/web/src/App.tsx` | root component (auth gate, shell, routes) |
| `apps/web/src/lib/api.ts` | `apiFetch` — the single API boundary all queries go through |
| `apps/web/vite.config.ts` | Vite + Tailwind + VitePWA (injectManifest, manifest `theme_color #167c51`), `/api` proxy → `localhost:8788`, port 4000 |
| `apps/web/wrangler.jsonc` | PWA as assets-only Worker (`aplaus`, `dist/`, SPA fallback) |
| `packages/librus-client/src/index.ts` | barrel — the only allowed import path for consumers |
| `packages/librus-client/src/errors.ts` | `LibrusError` taxonomy with Polish messages |
| `packages/librus-client/src/login.ts` / `cookie-jar.ts` / `gateway.ts` / `messages-auth.ts` | login chain, KV-serializable jar, G gateway, M-session (MultiDomainLogon) |
| `packages/librus-mcp/src/index.ts` | MCP stdio server entry (env `LIBRUS_LOGIN`/`LIBRUS_PASSWORD` from local MCP config) |
| `biome.json`, `knip.json`, `taze.config.ts`, `vitest.config.ts` (projects), `.releaserc.json`, `.mcp.json` (Cloudflare docs MCP), `pnpm-workspace.yaml` | root configs |
| `scripts/doc-drift.ts`, `scripts/runtime-types-drift.ts`, `scripts/deploy-target.ts`, `scripts/init-project.ts` | root repo tooling |

## 5. Commands

| Where | Command | Does |
|---|---|---|
| root | `pnpm run setup` | `pnpm i` |
| root | `pnpm run dev:data-service` / `dev:web` | API dev (port 8788) / web dev (port 4000, `/api` proxied) |
| root | `pnpm run lint` / `lint:fix` / `lint:ci` | `biome check` / `--write` / `ci` |
| root | `pnpm run types` | `tsc --noEmit` in librus-client → data-service → web |
| root | `pnpm run test` / `test:watch` / `test:coverage` | vitest across all 5 projects incl. `repo-tooling` |
| root | `pnpm run check:docs` | doc-truth drift check (`scripts/doc-drift.ts`) |
| root | `pnpm run check:runtime-types` | stale `worker-configuration.d.ts` check |
| root | `pnpm run knip` | dead code/exports |
| root | `pnpm run deps` / `deps:update` / `deps:major` | taze recursive minor / -w / major |
| root | `pnpm run release` / `release:dry` | semantic-release (conventional commits → CHANGELOG + tag) |
| root | `pnpm run init-project` | one-shot template bootstrap (name, domains, env fan-out) |
| data-service | `dev` (`wrangler dev --env dev --port 8788`), `cf-typegen`, `types`, `test`, `test:watch`, `send:push` | no `deploy` script — deliberate |
| web | `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `types`, `cf-typegen` | no deploy script |
| librus-client / librus-mcp | `types`, `test`, `test:watch`; mcp also `start` (tsx) | — |
| hooks | pre-commit `lint:ci`; pre-push `types && knip` | simple-git-hooks |

## 6. Tests

| Suite | Location | Runtime | Run |
|---|---|---|---|
| librus-client | `packages/librus-client/src/*.test.ts` (colocated, ~30 files) | Node (no bindings) | `pnpm run test` or `pnpm --filter @repo/librus-client test` |
| librus-mcp | `packages/librus-mcp/src/tools.test.ts` | Node | root vitest |
| web | `apps/web/src/**/*.test.ts(x)` (colocated; jsdom, Testing Library, `apiFetch` mocked) | jsdom | root vitest |
| data-service | `apps/data-service/src/**/*.test.ts` (handlers, services, middleware) + `src/librus-boundary.test.ts` | **workerd** via `cloudflareTest()` — real KV/ratelimit bindings from `wrangler.jsonc` dev env, `import { env } from "cloudflare:workers"` | root vitest |
| repo tooling | `scripts/*.test.ts` (project `repo-tooling`) — validates workflows, docs, deploy-target, package manager, generated types | Node | root vitest |

All orchestrated by root `vitest.config.ts` (`projects` array). Coverage via `@vitest/coverage-v8`.

## 7. CI/CD (`.github/workflows/`)

| Workflow | Trigger | What it does |
|---|---|---|
| `checks.yml` | `workflow_call` | reusable gate: lint:ci → types → test → check:docs → check:runtime-types → knip |
| `pull-request.yml` | every PR | calls `checks.yml` |
| `release.yml` | push to `main` | checks, then `npx semantic-release` (angular rules; feat→minor, fix/perf/refactor/revert→patch, BREAKING→major; writes CHANGELOG.md, commits `chore(release)`) |
| `deploy.yml` | push `main` → staging; tag `v*.*.*` → production; manual dispatch | `guard` job (detects `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID`, skips with notice if absent; resolves env + readiness URL via `scripts/deploy-target.ts`); `deploy` job: dry-run → record previous version → bootstrap first deploy → `versions upload` → 10% canary → readiness gate (`GET /health/ready` with `Cloudflare-Workers-Version-Overrides` pinned, 12×5s) → promote 100% → verify → rollback on failure; `web` job (staging only): builds PWA with `VITE_API_URL=https://aplaus-api.crs-studio.workers.dev`, `wrangler deploy -c ../web/wrangler.jsonc` |
| `deps-update.yml` | cron Mon 06:00 | `taze -r -w` bumps + regenerates `worker-configuration.d.ts` (seeds `.dev.vars` from `.example.vars`) + opens PR |
| `compat-date.yml` | cron Wed 06:00 | bumps `compatibility_date` in `apps/*/wrangler.jsonc` if >90 days old, regenerates runtime types, opens PR |
| `dependabot.yml` | weekly | GitHub Actions updates; npm = **security-only** (`open-pull-requests-limit: 0`) since taze owns version bumps |

## 8. Docs & plans

| File | One-liner |
|---|---|
| `README.md` | Polish overview: structure, setup, dev ports, login model, deploy table |
| `AGENTS.md` (root; `.claude/CLAUDE.md` is a symlink to it) | agent-facing map: packages, architecture, commands, verification, deployment, UI/theming conventions, Don'ts |
| `llms.txt` | index for agents: rules files, package AGENTS.md links, agents/commands |
| `CHANGELOG.md` | semantic-release output (v1.5.0 current) |
| `librus-api-audit.md` / `librus-api-audit.json` | ground truth of the unofficial Librus API (4 test accounts, read/write scope, endpoint shapes); json is the raw data |
| `plans/aplaus-prd.md` | approved PRD: free PWA replacing paid Librus app; Plan 1 (PWA+Web) / Plan 2 (MCP) |
| `plans/aplaus-plan.md` | main phase plan; KV data model, auth decisions, phased issues |
| `plans/better-auth-integration.md` | Better Auth bearer-plugin plan (template lineage; NOT applied — no Better Auth in stack) |
| `plans/cloudflare-standards-and-deploy-readiness.md` | delivered 10-phase plan: CI gates, bot PRs, canary deploys (template heritage) |
| `plans/redesign-ui.md` | Plan 3: shadcn/tweakcn redesign, desktop layout, DetailOverlay, CRS tokens |
| `apps/data-service/AGENTS.md` | endpoint list (~50 routes), push/cron behavior, device auth, env/secrets, testing-in-workerd |
| `apps/data-service/README.md` | short Polish pointer to wrangler.jsonc / kv / hono dirs |
| `packages/librus-client/AGENTS.md` | module structure, HttpDeps injection, error-before-parse, G envelope normalization, M session, 500-line rule |
| `packages/librus-mcp/README.md` | 5 read-only Polish tools, Claude Code registration (Windows `cmd /c` caveat), inspector usage |
| `.claude/rules/*.md` | general, error-handling, deep-modules, cloudflare-deployment, atomic-imports |
| `.claude/rules/data-service/*.md` | hono (handler/service/zValidator patterns), cloudflare-workers (WorkerEntrypoint, cf-typegen), storage (KV/R2 patterns) |
| `.claude/agents/`, `.claude/commands/` | dd-w/dd-i/mvp-e agents; implement + verify-dd commands |
| `crs-assets/docs/*.md` | project rulebooks (treat as hard rules): DOCS-INDEX, SECURITY (master), AUTH, ENV, LEGAL (GDPR/EU), PERFORMANCE (budgets), RLS-POLICIES, SEO, THREAT-MODEL, GLOSSARY |
| `crs-assets/crack-button/README.md` | "Shatter" interactive button component demo (standalone Vite app) |
| `.github/CONTRIBUTING.md`, `SECURITY.md`, `SUPPORT.md`, `CODE_OF_CONDUCT.md` | standard community files |

## 9. Secrets map — ⚠️ DO NOT READ

Detected by name/`.gitignore` only — never open any of these.

| Path | Type |
|---|---|
| `.env.example` (root) | committed template — exists; **read is denied by `.claude/settings.json` deny rule `Read(./.env.*)`**, so variable names unknown |
| `apps/data-service/.dev.vars` | wrangler local dev secrets — **gitignored**; never read/commit |
| `apps/data-service/.staging.vars` / `.production.vars` | per-env secret files for `sync-secrets.sh` — **gitignored patterns** |
| `apps/data-service/.example.vars` | committed secret TEMPLATE, safe: only commented-out `VAPID_PUBLIC_KEY=` / `VAPID_PRIVATE_KEY=` + key-gen command; no values |
| `apps/data-service/sync-secrets.sh` | executable that pushes Worker secrets per env (`*secret*` name match) |
| `apps/web/src/lib/credentials.ts` | source module matched by `credentials*` pattern; by architecture it is client-side device credential handling (passwords live on device only) |
| CI-only secrets (repo settings, no files) | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `BOT_PR_TOKEN`, `GITHUB_TOKEN` |
| Worker secrets (bindings, not files) | `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` |

No `.pem`/`*.key`/keystores/`auth.json`/service-account files found. `wrangler.init-probe *.jsonc` files are mode-600 config copies — treated as untrusted strays, not opened.

## 10. Env variables

Root `.env.example` exists but its read is denied by a permission rule, so its variable names could not be collected. Known names from committed docs/config (not from `.env.example`):

| Name | Source | Purpose |
|---|---|---|
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | `.example.vars`, `service-bindings.d.ts` | web-push signing; absent = cron + `/api/push/public-key` degrade to skip/503 |
| `CLOUDFLARE_ENV` | `wrangler.jsonc` `env.<name>.vars` | dev \| staging \| production |
| `ALLOWED_ORIGINS` | `wrangler.jsonc` `env.<name>.vars` | comma-separated CORS origins (empty in dev = fixed localhost list) |
| `VITE_API_URL` | `deploy.yml` web job | API base baked into the PWA bundle at build time |
| `LIBRUS_LOGIN` / `LIBRUS_PASSWORD` | librus-mcp README | passed as `--env` to the local MCP server (stays on the machine) |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `BOT_PR_TOKEN` | workflows | repo secrets, enable deploys / bot PR checks |

## 11. Gotchas

- **`.claude/settings.json` denies reading `.env` AND `.env.*`** — that includes `.env.example`; Bash `cat`/`grep` on it is also blocked.
- **Biome auto-fix hook**: every Edit/Write triggers PostToolUse `biome check --write --unsafe` on that file. Combine import + first usage in ONE edit (`.claude/rules/atomic-imports.md`) or the auto-fix strips the "unused" import.
- **PreToolUse hook blocks edits** to `*/auth-schema.ts`, `*/worker-configuration.d.ts`, `*/routeTree.gen.ts` (generated files). Regenerate types with `pnpm run cf-typegen` from `apps/data-service`.
- **`worker-configuration.d.ts` (623 KB) is committed in BOTH apps**; CI checks its freshness (`check:runtime-types`); `compat-date.yml` and `deps-update.yml` regenerate it in the same PR. `service-bindings.d.ts` manually widens per-env vars and adds optional `VAPID_*`.
- **`check:docs` is a real gate**: any doc naming a file/dir/endpoint/script/scoped package/link that doesn't exist fails CI. Update AGENTS.md/README in the same change.
- **Symlinked CLAUDE.md → AGENTS.md** at root and in `apps/data-service`. But `apps/web` and `packages/librus-mcp` have **no** AGENTS.md/CLAUDE.md (root doc claims "each has its own" — slight drift).
- **Deploy only via CI**; no `deploy` script exists anywhere. Prod requires a `v*.*.*` tag plus a required reviewer on the GitHub environment. Pipeline refuses an environment with no probeable domain.
- **KV namespace ids in `wrangler.jsonc` are placeholders** (dev/staging/prod) — workerd simulates locally; a first real deploy needs `wrangler kv namespace create KV` + pasted ids.
- **500-line-per-source-file rule** — `packages/librus-client/src/messages.ts` is at 523 lines (over the limit); split before extending it.
- **pnpm-only repo, but stray `package-lock.json`** (281 KB) sits at root; biome and knip ignore it. `crs-assets/crack-button/` is a standalone npm project (own lockfile + node_modules), excluded from biome/knip/vitest — not a workspace member.
- **Commented-out `queues` blocks in wrangler.jsonc** are aspirational only — queues/DO/workflows/webhooks are NOT wired; don't scaffold or document them.
- **Tests run in different runtimes per package** (Node / workerd / jsdom) — a data-service test cannot stub bindings; use `import { env } from "cloudflare:workers"`. Rate-limit and config tests assert the shipped `wrangler.jsonc` values, so config edits move tests.
- **Message sends have no retry** on ambiguous outcome; justifications endpoint is 403 unless the active account is a parent (groupId 5); M cookie jar is per-account and re-established once from the G jar without credentials.
- **Theming**: re-theme by pasting tweakcn `:root`/`.dark` blocks over the top of `apps/web/src/index.css` (colors + `--radius` only); that file is excluded from biome. Sync static colors in `vite.config.ts` (`theme_color`) and `apps/web/index.html` boot splash.
- **Stray files**: `apps/data-service/wrangler.init-probe 2..6.jsonc` (5 leftover config-probe copies, mode 600); root `public/logo-light.heic` + `logo.JPG`; empty `docs/`; `.DS_Store` files in several dirs.
- **`librus-api-audit.md`/`.json` are the API source of truth** — consult before touching librus-client readers; the `.json` (540 KB) is excluded from biome.
- **simple-git-hooks are skipped in CI** (`SKIP_SIMPLE_GIT_HOOKS=1`) — local pre-commit/pre-push are a dev net only; CI is the contract.
