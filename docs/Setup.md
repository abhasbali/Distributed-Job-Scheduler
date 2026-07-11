# Setup

## Prerequisites

- Node.js 20+
- Docker + Docker Compose (for Postgres/Redis, or the full stack)
- npm

## Option A — one-command bootstrap

Use `./scripts/setup.sh` from Bash/WSL, or `./scripts/setup.ps1` from PowerShell.

```bash
./scripts/setup.sh
```

This starts Postgres + Redis via Docker, installs backend dependencies,
generates the Prisma client, runs migrations, and seeds demo data
(`owner@example.com` / `Password123!`, one organization, one project, one
queue, a few demo jobs, and a nightly cron template).

Then in separate terminals:

```bash
cd backend  && npm run dev                          # API on :4000
cd backend  && QUEUE_ID=<queue-id> npm run dev:worker  # a worker for that queue
cd backend  && npm run dev:scheduler                # cron + heartbeat sweep
cd frontend && npm install && npm run dev           # dashboard on :3000
```

Find `<queue-id>` from the seed output, or via `GET /api/v1/projects/:projectId/queues`.

## Option B — full Docker Compose stack

```bash
cp docker/.env.example docker/.env   # set real JWT secrets
docker compose -f docker/docker-compose.yml up --build
```

This builds and runs Postgres, Redis, a one-shot migrate+seed job, the API,
two worker replicas, the scheduler, and the frontend — everything needed
end-to-end with zero manual steps beyond setting the two JWT secrets.

- Dashboard: http://localhost:3000
- API: http://localhost:4000
- Swagger UI: http://localhost:4000/docs

The `worker` service reads `QUEUE_ID` from the environment; set
`DEFAULT_QUEUE_ID` in `docker/.env` once you know which queue's jobs it
should process (or run additional `docker compose run` invocations with
different `QUEUE_ID` values for multiple queues).

## Environment variables

See `backend/.env.example` and `frontend/.env.example` for the full list.
The only ones you must change for anything beyond local development are
`JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` — generate real random values,
e.g. `openssl rand -hex 32`.

## Running tests

```bash
cd backend
npm test                    # unit tests — no external services required
npm run test:integration    # requires docker/docker-compose.test.yml running
```

See [Testing.md](Testing.md) for full detail on what each suite covers.

## Known environment caveats

**Prisma client generation requires network access to `binaries.prisma.sh`.**
If you're behind a corporate proxy or an egress allowlist that blocks this
domain, `npx prisma generate` will fail with a `403` fetching the schema
engine binary. This is a Prisma platform requirement, not something
specific to this project — allowlist `binaries.prisma.sh` (and
`registry.npmjs.org` for the packages themselves), or generate the client
once somewhere with open network access and commit/ship the generated
`node_modules/.prisma` directory alongside the rest of `node_modules` for
environments that can't reach it directly.

**Google Fonts (`fonts.googleapis.com`) network access** is required for
`next/font/google` at build time in `frontend/src/app/layout.tsx`. If your
build environment blocks this, either allowlist the domain or switch to
`next/font/local` with self-hosted font files — the rest of the design
system (Tailwind config, component styling) is unaffected either way.

## Troubleshooting Docker

**`failed to resolve reference "docker.io/library/..."` or `lookup registry-1.docker.io: no such host`** means Docker cannot reach Docker Hub from this machine. The compose stack pulls `postgres:16-alpine` and `redis:7-alpine` from Docker Hub, so you need working DNS and outbound HTTPS access to `registry-1.docker.io`, or a configured corporate proxy that Docker Desktop can use. If your environment blocks that access, pre-pull the images on a machine with network access or mirror them into an accessible registry before running `docker compose up`.

**`PrismaClientInitializationError: ... Error loading shared library libssl.so.1.1`**
in the `api`/`worker`/`scheduler` containers, or a `migrate` container that
fails with `Could not parse schema engine response: SyntaxError: Unexpected
token 'E', "Error load"...` — both are the same underlying issue: Prisma's
engine binary was compiled against OpenSSL 1.1.x, but `node:*-alpine` images
(Alpine 3.17+) ship OpenSSL 3.x only, and musl's dynamic linker can't find
the version the engine expects. The backend Dockerfiles here use
`node:20-bookworm-slim` (Debian, glibc, compatible OpenSSL) specifically to
avoid this, with `binaryTargets` in `schema.prisma` pinned to
`["native", "debian-openssl-3.0.x", "linux-musl-openssl-3.0.x"]` so the
right engine variant gets generated regardless of which base image a fork
of this project ends up using. If you switch back to an Alpine base
yourself, add `RUN apk add --no-cache openssl` to both build and runtime
stages, or you'll hit this exact error again.

**`worker` containers stuck restart-looping with `"msg":"QUEUE_ID
environment variable is required"`** — the worker process needs a real
queue ID to poll. `docker-compose.yml` defaults `QUEUE_ID` to
`00000000-0000-0000-0000-000000000001`, the fixed ID `prisma/seed.ts`
assigns to its demo "invoice-processing" queue, so a fresh
`docker compose up` has something valid to point at immediately. If you
delete that seeded queue or point workers at a different one, set
`DEFAULT_QUEUE_ID` in `docker/.env` to the real queue's ID (from
`GET /api/v1/projects/:projectId/queues`) before starting the `worker`
service, or it will keep crash-looping by design (failing fast on missing
required config, rather than silently polling nothing).


## Demo job handlers

`backend/src/workers/handlers.ts` registers a few example handlers so the
seeded demo jobs actually do something when a worker runs against them:

- `log-message` — writes a `JobLog` row (always succeeds)
- `http-webhook` — validates payload shape (network call intentionally
  omitted from example code so demos/CI don't make live requests)
- `flaky-demo` — fails deterministically on the first two attempts, then
  succeeds on the third — useful for watching retry backoff and (if
  `maxAttempts` is lower) the dead letter queue in action
- `noop` — always succeeds immediately

Register additional handlers for your own job types by extending the `Map`
returned from `buildDefaultHandlers()` or passing your own map into
`new WorkerRuntime(queueId, yourHandlers, concurrency)`.
