# Deployment

![Deployment diagram](../diagrams/deployment.png)

## Docker Compose (single host)

```bash
cp docker/.env.example docker/.env
# edit docker/.env: set JWT_ACCESS_SECRET / JWT_REFRESH_SECRET to real random values
docker compose -f docker/docker-compose.yml up --build -d
```

Services started:

| Service | Image/build | Notes |
|---|---|---|
| `postgres` | `postgres:16-alpine` | Persistent volume `postgres_data` |
| `redis` | `redis:7-alpine` | Rate limiting / cache |
| `migrate` | `backend/Dockerfile` | One-shot: runs `prisma migrate deploy` + seed, then exits |
| `api` | `backend/Dockerfile` | Express API + WebSocket server, port 4000 |
| `worker` | `backend/Dockerfile.worker` | `deploy.replicas: 2` by default |
| `scheduler` | `backend/Dockerfile.scheduler` | Single replica — see Architecture.md on why |
| `frontend` | `frontend/Dockerfile` | Next.js production build, port 3000 |

Health checks are defined for `postgres`, `redis`, and `api`; `migrate`
blocks `api`/`worker`/`scheduler` from starting via
`depends_on: condition: service_completed_successfully`.

## Scaling

- **API and worker are stateless** — scale with `docker compose up --scale api=4 --scale worker=8`
  or the equivalent in your orchestrator. Workers scale independently per
  queue by running the `worker` service multiple times with different
  `QUEUE_ID` values.
- **Scheduler must remain a single active instance** (see Architecture.md
  and DesignDecisions.md) unless/until Postgres advisory-lock leader
  election is added.
- **Postgres** is the eventual bottleneck at high scale; the schema
  supports adding a read replica for dashboard/analytics queries (see the
  `postgres-replica` box in the deployment diagram) without any application
  code change beyond pointing read-only queries at a second connection
  string.

## Kubernetes

Every Docker Compose service maps 1:1 to a Kubernetes `Deployment` (or
`StatefulSet` for Postgres):

```
postgres    → StatefulSet + PersistentVolumeClaim + Service
redis       → Deployment + Service
migrate     → Job (run-to-completion, init-style dependency for api/worker/scheduler)
api         → Deployment (HorizontalPodAutoscaler on CPU or request rate) + Service + Ingress
worker      → Deployment per queue (HPA on queue depth via a custom metric, or CPU as a simpler start)
scheduler   → Deployment with replicas: 1 (or replicas: 2 + leader election once implemented)
frontend    → Deployment + Service + Ingress
```

The existing Dockerfiles (multi-stage, non-root final images, health check
built into `backend/Dockerfile`) are usable as-is as the container images
referenced by these manifests; this repo does not include Helm charts/raw
manifests, since the compose file already expresses the full topology and
translating it is mechanical once your specific ingress/HPA/secrets
approach is decided.

## Environment & secrets

Required secrets in any environment: `JWT_ACCESS_SECRET`,
`JWT_REFRESH_SECRET`, `DATABASE_URL`, `REDIS_HOST`/`REDIS_PORT`
(+`REDIS_PASSWORD` if your Redis requires auth). In Kubernetes these belong
in a `Secret`, not a `ConfigMap` — the compose file's `.env` pattern is a
local/single-host convenience, not a production secrets-management
strategy.

## Migrations in production

`migrate` runs `prisma migrate deploy` (not `migrate dev`) — this applies
already-generated migration files without prompting or attempting to
generate new ones, which is the correct mode for CI/CD and production. Run
`npx prisma migrate dev` locally when you actually change `schema.prisma`
to generate the migration files that `deploy` will apply everywhere else.

## Zero-downtime deploys

`api` and `worker` are stateless and safe to rolling-restart. `worker`'s
`WorkerRuntime.shutdown()` drains in-flight jobs (up to a 30s timeout)
before exiting, so a rolling restart doesn't kill jobs mid-execution under
normal circumstances — send `SIGTERM` and wait for the process to exit
rather than `SIGKILL`ing it, which most orchestrators do by default with a
configurable grace period (set it to at least 30s to match the drain
timeout).
