# Deploying Emerald Panel (production)

This is the shortest safe path from the repo to your own domain. Everything is
environment-driven, so no code changes are needed.

## 1. Prerequisites

- A server with Docker + Compose (2 vCPU / 4 GB is enough; builds need disk).
- A domain, e.g. `yourdomain.tld`, plus a wildcard-capable proxy (Caddy is easiest).
- A DNS `A`/`AAAA` record for the app host and, if you use campaign pages, for
  `tools.yourdomain.tld`.

The bundled `Dockerfile` installs Go, JDK 21 and MinGW so EXE/DLL/JAR builds work
inside the container.

## 2. Configure

```bash
cp .env.example .env
```

Set at minimum:

```
APP_URL=https://yourdomain.tld
NEXT_PUBLIC_APP_URL=https://yourdomain.tld
NEXT_PUBLIC_WS_URL=wss://yourdomain.tld/ws
NEXT_PUBLIC_TOOLS_DOMAIN=tools.yourdomain.tld
AUTH_SECRET=<openssl rand -base64 48>
POSTGRES_PASSWORD=<strong>
```

Optional: `S3_*` for object storage (MinIO is included), `REDIS_URL`, and
`NEXT_PUBLIC_BRAND` to rename the product.

## 3. Start

```bash
docker compose up -d --build
```

The web and socket services share the same image. `docker/entrypoint.sh` pushes the
schema before the app starts. Seeding is optional (`RUN_SEED=false` for a clean
instance).

## 4. First account

Open `https://yourdomain.tld` and register. **The first account is the owner/admin
with full visibility.** Every later registration is a masked preview tenant.

## 5. Pin the installer

Admin → Landing page → *Compile fresh installer*. When the job hits 100% the public
download button unlocks and is pinned. Edit the copy in the same screen.

## 6. Reverse proxy (Caddy example)

```caddy
yourdomain.tld {
  encode zstd gzip
  reverse_proxy 127.0.0.1:3000
}

tools.yourdomain.tld {
  encode zstd gzip
  # Campaign landing pages are served by the same app by slug.
  reverse_proxy 127.0.0.1:3000
}
```

WebSocket upgrades pass through Caddy automatically. Put `/ws` on the socket service
if you split hosts:

```caddy
yourdomain.tld {
  handle /ws* {
    reverse_proxy 127.0.0.1:3001
  }
  handle {
    reverse_proxy 127.0.0.1:3000
  }
}
```

## 7. Health checks

```bash
curl -fsS https://yourdomain.tld/api/public/build   # {"ready":true,...}
curl -fsS http://127.0.0.1:3001/health              # {"ok":true,"agents":n,...}
```

## 8. Operational notes

- **Storage**: local `.storage` volume by default; set `STORAGE_DRIVER=s3` for MinIO or
  any S3 provider before taking real traffic.
- **Durability**: builds run in-process. For multiple app replicas, move `runBuild`
  onto a BullMQ worker.
- **Backups**: dump Postgres and mirror the storage bucket nightly.
- **Updates**: `git pull && docker compose up -d --build`; `prisma db push` runs on boot.
- **Signing**: builds are unsigned. Add Authenticode signing before advertising
  “signed” (see the gaps list in README).

## 9. Agent URL

Stubs get `APP_URL` baked in at compile time, so set it **before** your first build.
Changing domains later requires rebuilding stubs.
