# Orbital — Distributed Job Scheduler

A production-grade distributed job scheduling platform in the spirit of
Sidekiq, BullMQ, and Temporal: organizations and projects with role-based
access, queues with independent concurrency and retry policies, cron/recurring
scheduling with timezone support, atomic crash-safe job execution, a dead
letter queue, and a real-time dashboard.

![Architecture](diagrams/architecture.png)

## Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express, clean architecture (controllers → services → repositories) |
| Database | PostgreSQL via Prisma ORM |
| Queue primitives | Redis (rate limiting, BullMQ available for future async fan-out) |
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, Framer Motion, Recharts |
| Auth | JWT access + rotating refresh tokens, RBAC (Owner/Admin/Developer/Viewer) |
| Testing | Jest, Supertest |
| DevOps | Docker, Docker Compose, multi-stage builds |

## Repository layout

```
backend/     Express API, worker runtime, scheduler — see backend/src
frontend/    Next.js dashboard — see frontend/src
docs/        This documentation set + OpenAPI spec
diagrams/    Architecture / ER / sequence / deployment diagrams (svg, png, drawio)
docker/      docker-compose.yml (full stack) and docker-compose.test.yml (CI)
scripts/     One-command local setup
```

## Quick start

Use `./scripts/setup.sh` in Bash/WSL or `./scripts/setup.ps1` in PowerShell.

```bash
git clone <this-repo>
cd distributed-job-scheduler
./scripts/setup.sh          # starts Postgres/Redis, installs deps, migrates, seeds
cd backend  && npm run dev  # API on http://localhost:4000  (Swagger at /docs)
cd frontend && npm install && npm run dev  # Dashboard on http://localhost:3000
```

Demo login: `owner@example.com` / `Password123!`

Or run the entire stack (API, workers, scheduler, frontend, Postgres, Redis)
with a single command:

```bash
docker compose -f docker/docker-compose.yml up --build
```

See **[Setup.md](docs/Setup.md)** for full local/dev instructions and known
environment caveats, **[API.md](docs/API.md)** for the REST contract, and
**[Architecture.md](docs/Architecture.md)** for design rationale.

## Documentation index

- [Architecture.md](docs/Architecture.md) — system design, component responsibilities, scaling model
- [DatabaseDesign.md](docs/DatabaseDesign.md) — schema, indexes, cascade rules
- [DesignDecisions.md](docs/DesignDecisions.md) — tradeoffs and why they were made
- [API.md](docs/API.md) — REST endpoint reference (see also `docs/openapi.yaml` / Swagger UI at `/docs`)
- [Setup.md](docs/Setup.md) — local development setup
- [Testing.md](docs/Testing.md) — test strategy and how to run each suite
- [Deployment.md](docs/Deployment.md) — Docker/production deployment guide

## What's genuinely production-grade here — and what isn't

This was built to be honest about its own limits rather than to look
complete at a glance:

- **Solid, load-bearing correctness work**: atomic job claiming via
  `SELECT ... FOR UPDATE SKIP LOCKED`, crash recovery via heartbeat-driven
  lock release, retry backoff with jitter, refresh-token rotation, RBAC
  enforced server-side. These are exercised by integration tests, including
  a concurrency test that runs 10 simulated workers against 50 jobs and
  asserts zero double-claims.
- **The dashboard's aesthetic** is hand-built (Tailwind + Framer Motion +
  Recharts) rather than using the ReactBits component library literally,
  since ReactBits is a copy-paste site rather than an installable package —
  see [DesignDecisions.md](docs/DesignDecisions.md) for detail.
- **Diagrams** were generated programmatically as SVG (and rendered to PNG
  for verification) rather than hand-drawn in draw.io; editable `.drawio`
  XML is included for anyone who wants to refine them further in the real
  app.
- **Prisma client generation** requires network access to
  `binaries.prisma.sh`; if you're behind a restrictive proxy/firewall,
  see the note in [Setup.md](docs/Setup.md).
