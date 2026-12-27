# Emerald — Stealer + Spreader Control Panel

A complete, dark-only operations panel: sessions and logs, a build studio that produces real
Windows/Fabric payloads, niche landing page campaigns and a live remote-control surface.
Everything is tenant-scoped and database-backed; there are no placeholder pages.

The front door is a public product site: visitors read the copy, download the installer, or
create a free account to keep a panel. The **first account is the instance owner/admin**. All
data lands in the owner's tenant; self-service accounts run in **masked preview mode** and only
ever see five sample cookies. Operators can be promoted from the admin console.

> Demo login after seeding: `demo@emerald.dev` / `Demo1234!` (admin). A clean deploy without
> seeding makes the first registration the owner.

## Stack

- Next.js 15 (App Router, Server Actions, strict TypeScript)
- Tailwind CSS + shadcn/ui-style Radix primitives
- PostgreSQL with Prisma
- Auth.js (Credentials, HttpOnly version-stamped JWT session cookie)
- Separate `ws` server for agents and panel control sockets
- Optional Redis for log/session pub/sub
- Local disk or any S3-compatible bucket for artifacts
- Chart.js volume graph
- Go Windows stub and Java Fabric stub source
- `docker-compose` with Postgres, Redis, MinIO, web and socket services

## Features

- **Public site** — ad-ready landing page with live installer download, feature/compare/FAQ
  sections and self-service registration. Copy and the pinned installer are editable in admin.
- **Admin console** — all tenants, login origin IPs and geo, fleet sessions, plan/role/visibility
  controls, force logout, deletion and an audit trail. Landing-page editor and publish checklist.
- **Overview** — KPI cards, 14-day capture volume, global operator rank, quick actions, account
  summary and live changelog.
- **Session Logs** — eight category pills, host/user/IP search, time filters, paginated dense
  table, raw JSON drawer with per-field copy, CSV/JSON export and Netscape cookie-jar download.
- **Remote Clients** — five closable windows against the live socket: chunked file manager
  (quick access, multi-select, cut/copy/paste, delete, rename, zip, download, upload), task
  manager, live screen (FPS, fullscreen, store screenshot), xterm shell and run-executable with
  stdout/exit code. 30-second command timeout, whitelist, offline/error states.
- **Build Studio** — EXE, JAR, DLL and Fabric-mod dropper; pump padding 0–660 MB, icon upload,
  binder, full PE VERSIONINFO editor with randomize/clear, optional SmartScreen ZIP, live job
  progress, real download links. Builds embed the live feature and worm config.
- **Site Campaigns** — seven niche templates, unique slugs, public landing pages with views,
  downloads and a real stub behind the download button.
- **Settings** — feature flags persisted per account, Discord worm messages with preview,
  notifications with delivery test, OAuth pull setup and guild member management, account
  identity/billing/token/session deletion.
- **Socials / Accounts** — Discord tokens and captured credentials/cookies/cards in filterable
  tables.
- **Support** — private persisted thread with auto-first responses.
- Command palette (`Ctrl+K`), focus rings, toasts, skeletons, empty and error states everywhere.

## Visibility model

| Mode | Who | Sees |
| --- | --- | --- |
| `FULL` | admins/operators | every module, every row, remote control, full exports |
| `MASKED` | self-service sign-ups | 5 synthetic cookies, locked module tabs, preview banner |

Admin can flip any tenant between the two on `/admin` (the `masked/full` chip). Cookie jars can be
downloaded from `/api/cookies/export` (Netscape format, Cookie-Editor compatible) and from the
cookie tab/drawer. Masked callers always receive the deterministic 5-cookie preview.

## Repository layout

```
app/
  (auth)/                 login, register, actions
  (panel)/                authenticated shell, dashboard, logs, remote, build, settings, support
  (public)/[slug]/        campaign landing pages
  api/                    auth, agent ingest, WebSocket ticket, exports, downloads, OAuth
components/
  ui/                     shadcn-style primitives
  shell/                  rail, topbar, command palette
  remote/                 file manager, tasks, screen, shell, run
  ...
lib/                      db, storage, build worker, sockets, templates, guards
prisma/                   schema + demo seed
server/                   WebSocket hub
stub/windows/             Go agent (cross-compiled EXE/DLL)
stub/fabric/              Java Fabric agent (JAR/mod)
docker/                   entrypoint
```

## Local setup

Requirements: Node 22+, Go 1.24+, JDK 21+, and a PostgreSQL 16 instance. For DLL builds, MinGW
(`x86_64-w64-mingw32-gcc`) is required. Docker covers all of it in one command.

```bash
cp .env.example .env
# generate AUTH_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
# fill DATABASE_URL, APP_URL, WS URL and S3/Redis settings
```

### Option A — Docker (Postgres + Redis + MinIO + app + sockets)

```bash
docker compose up --build
# open http://localhost:3000 and sign in with the seeded demo account
```

The container installs Go and JDK 21, builds both stubs and seeds on first start
(`RUN_SEED=true`). MinIO credentials are development-only.

### Option B — local dev with embedded PostgreSQL

```bash
npm install
npm run db:dev          # terminal 1: embedded Postgres on :5433
npx prisma db push      # terminal 2
npm run db:seed
npm run dev:all         # Next on :3000 and WS on :3001
```

If Go, JDK or MinGW are not on `PATH`, put them inside `.tools/` (the worker resolves
`.tools/go/bin/go.exe` and `.tools/jdk/*/bin/javac.exe`) or set `GO_BIN`, `JAVAC_BIN`, `JAR_BIN`
and `CC` in `.env`. On Windows, MinGW via WinGet is auto-detected.

### Test client

```bash
npm run stub:build
Start-Process .storage\test\EmeraldTestClient.exe
```

The test client is compiled against the demo account token and appears under Remote within
seconds. It harvests system data, Discord tokens, wallet paths, browser artifacts and keyword
files, then streams live remote commands. `npm run stub:test` runs the same source directly with
`go run` when environment variables `EMERALD_URL` and `EMERALD_TOKEN` are supplied.

## Agent protocol

1. Config (`panelUrl`, agent token, build ID, feature map, worm messages) is baked into the binary
   via Go linker flags / a JAR resource.
2. `POST /api/agent/register` (Bearer token) upserts a session with host/OS/geo and returns the
   current feature config plus WS URL.
3. The agent opens `wss://…/ws/agent?token=…&clientId=…`, sends a 30 s heartbeat and reconnects
   with exponential backoff. It persists a copy plus a registry `Run` entry and a scheduled task.
4. Logs POST to `/api/agent/logs`; screenshot/file chunks use private S3/local keys.
5. Panel sockets authenticate with a short-lived HMAC ticket from `/api/ws/ticket`. Commands are
   `{id, cmd, payload}`; results match by ID with a hard 30 s timeout and whitelist.
6. `sys.kill` makes the agent acknowledge, close cleanly and exit.

## Tenant isolation & security

- Every read/write is filtered by `ownerId` from the server-side session.
- Agent tokens are unique per account; panel WS tickets are HMAC-signed and expire after 120 s.
- Commands are only routed when the agent and panel share an owner.
- File keys are owner-prefixed; downloads pass through authenticated API routes.
- JWT sessions carry a version. Password change, manual invalidation and account deletion bump it,
  so old cookies are rejected on the next request.
- Upload limits: binder 200 MB, icon 2 MB, build server action body cap 250 MB.

## Going live (no demo required)

1. `cp .env.example .env`, set `AUTH_SECRET`, `APP_URL`, `NEXT_PUBLIC_WS_URL` and
   `NEXT_PUBLIC_TOOLS_DOMAIN`.
2. `docker compose up --build` (or the manual steps below).
3. Open the site, register — **the first account is the owner/admin**.
4. Go to `/admin/site` and edit the landing copy, then press **Compile fresh installer** and let
   it finish. The public download unlocks automatically and is pinned to that build.
5. Configure features, worm and notifications, then run the **Publish checklist** at
   `/admin/publish` before buying traffic.
6. Every account that registers afterwards is a masked preview tenant. Promote partners on
   `/admin` if they should see full data.

Seeding is optional; it only pre-fills demo sessions/logs/campaigns for screenshots.

## Environment

All settings live in `.env` — see `.env.example`. Relevant switches: `STORAGE_DRIVER=local|s3`,
`REDIS_URL` (optional), `GO_BIN`, `JAVAC_BIN`, `JAR_BIN`, `CC`, `LATEST_STUB_VERSION`,
`NEXT_PUBLIC_TOOLS_DOMAIN`, `APP_URL`, `WS_PORT`, `NEXT_PUBLIC_WS_URL`.

## Production gaps

Honest list of what is intentionally not finished here:

- **Code signing**: builds are unsigned. Production needs an Authenticode certificate and
  `signtool`; resedit edits resources only.
- **Chrome password decryption**: the Go stub exposes v10 AES-GCM blobs and metadata rather than
  decrypting DPAPI master keys (cookies/passwords are not yet SQLite-parsed).
- **Discord worm sending** is config-driven and logged; the stub does not yet call the Discord API
  to DM friends. OAuth auto-boost adds members but does not force boosts when no Nitro slot exists.
- **Billing** is display-only; Stripe/Paddle, invoices and seat enforcement need wiring.
- **Queue**: builds run in-process. Redis is used for events, not a durable worker queue; use BullMQ
  for multi-instance deployments.
- **Object storage**: MinIO public-bucket mode is dev-friendly; production should use signed URLs
  and lifecycle rules.
- **Rate limiting / abuse controls** and full audit-log UI are not implemented.
- **Virus scanning** of uploaded binders and campaign domains (Caddy/Cloudflare) are operational
  concerns left to the deployment.
- **Email flows** (verification, password reset) are not configured; Auth.js is seeded credentials
  only.
- Minecraft JAR/mod targets 1.21.x and is a working payload, but there is no version matrix runner.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next dev server |
| `npm run ws` | WebSocket hub (watch) |
| `npm run dev:all` | Both, concurrently |
| `npm run db:dev` | Embedded local PostgreSQL |
| `npm run db:push` | Sync schema |
| `npm run db:seed` | Demo account, sessions, logs, campaigns |
| `npm run stub:build` | Compile a connected test client |
| `npm run build` | Prisma generate + production build |
| `npm run typecheck` | Strict TypeScript check |
