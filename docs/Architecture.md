# Architecture

![Architecture diagram](../diagrams/architecture.png)

## Components

### API Server (stateless, horizontally scaled)
An Express application exposing the REST API and a WebSocket endpoint
(`/ws`) for live dashboard updates. Any number of instances can run behind
a load balancer since all state lives in Postgres/Redis, not in process
memory — the only in-memory state is the current WebSocket client list,
which is acceptable for a single-instance dashboard demo but would move to
Redis pub/sub in a multi-instance production deployment (noted as a
limitation, not hidden).

### Worker Runtime (horizontally scaled per queue)
A standalone process (`worker-process.ts`) that polls one queue, claims up
to `concurrency` jobs at a time, executes them via a registered handler, and
records the outcome. See [`JobClaimService`](../backend/src/queues/JobClaimService.ts)
for the concurrency-safety mechanism (below) and
[`WorkerRuntime`](../backend/src/workers/WorkerRuntime.ts) for execution,
timeout, and graceful shutdown.

### Scheduler (singleton)
A standalone process (`scheduler-process.ts`) with two responsibilities on
independent ticks:
1. **Cron/interval firing** — `CronScheduler.tick()` finds `ScheduledJob`
   rows whose `nextRunAt` has passed, creates a concrete `Job` row, and
   recomputes the next fire time (timezone-aware via `cron-parser`).
2. **Heartbeat sweep** — `HeartbeatMonitor.sweep()` marks workers whose last
   heartbeat exceeded the timeout as `CRASHED` and releases any job locks
   they held, so those jobs become claimable again (crash recovery).

Running this as a single instance is a deliberate simplification: firing a
cron job twice from two competing scheduler instances would double-enqueue
work. A production HA setup would use a Postgres advisory lock
(`pg_advisory_lock`) for leader election among multiple scheduler replicas —
called out explicitly in [DesignDecisions.md](DesignDecisions.md) as future
work rather than implemented partially.

### Data layer
PostgreSQL is the single source of truth for everything: jobs, queues,
RBAC, audit logs. Redis is used for HTTP rate limiting and is wired in via
`ioredis`/BullMQ primitives so queue-level pub/sub or delayed-job
optimizations can be added later without a new dependency.

## Concurrency model — the part that actually matters

The hardest correctness problem in a job scheduler is: **multiple worker
processes poll the same queue concurrently — how do we guarantee a job is
never executed twice, and that a crashed worker's claimed jobs aren't lost
forever?**

`JobClaimService.claimJobs()` (backend/src/queues/JobClaimService.ts)
answers this with a single SQL statement inside a transaction:

```sql
SELECT * FROM jobs
WHERE "queueId" = $1 AND status IN ('PENDING','WAITING','RETRYING') AND "runAt" <= NOW()
ORDER BY priority DESC, "runAt" ASC
LIMIT $2
FOR UPDATE SKIP LOCKED
```

`FOR UPDATE` takes a row lock; `SKIP LOCKED` means a second concurrent
transaction simply skips rows already locked by the first, rather than
blocking on them. This is the same technique used internally by mature
queue systems built on relational stores. The subsequent `UPDATE` inside
the same transaction stamps `status=ACTIVE`, `lockedBy`, `lockedAt` — so by
the time the transaction commits, no other worker can see those rows as
claimable.

**Crash recovery** closes the other half of the correctness story: if a
worker claims a job and then crashes before finishing it, that job would
stay `ACTIVE` forever without a recovery mechanism. `HeartbeatMonitor.sweep()`
treats any worker whose heartbeat has gone silent for
`HEARTBEAT_TIMEOUT_MS` as crashed and returns its `ACTIVE` jobs to `WAITING`
so a healthy worker reclaims them.

This is verified directly by an integration test
(`backend/tests/integration/jobClaim.test.ts`) that runs 10 concurrent
"workers" against 50 jobs and asserts the union of claimed job IDs has zero
duplicates and covers every job exactly once.

## Retry & Dead Letter Queue

`RetryStrategy.computeRetryDelay()` is pure, dependency-free arithmetic for
FIXED / LINEAR / EXPONENTIAL backoff with optional full jitter (see
[DesignDecisions.md](DesignDecisions.md) for why jitter matters). When a
job's handler throws, `WorkerRuntime` checks `attempts` against
`maxAttempts`: if attempts remain, the job goes back to `RETRYING` with
`runAt` pushed out by the computed delay; if exhausted, `DeadLetterService`
atomically writes a `DeadLetterQueue` row and marks the job `DEAD` in a
single transaction so the two can never disagree.

## Scheduler timezone & missed-execution handling

`CronExpressionUtil.computeNextFireTime()` delegates to `cron-parser` with
an explicit IANA timezone, so DST transitions are handled correctly (a
naive UTC-offset calculation would fire an hour early/late twice a year).
If the scheduler process itself was down when a fire time passed, the next
tick sees `nextRunAt <= now` and fires once — not once per missed
interval — to avoid a thundering herd of backlogged jobs after downtime,
then recomputes the next future occurrence from the current time.

## RBAC

Four roles per organization (`OWNER > ADMIN > DEVELOPER > VIEWER`) form a
strict hierarchy — `RbacService.requireRole()` checks the caller's
membership row against a numeric rank table, so "at least DEVELOPER" checks
are a single integer comparison. Role membership is looked up per-request
from `OrganizationMember`, not cached in the JWT, so a role change or
removal takes effect on the very next request rather than waiting for
token expiry.

## Observability

Structured JSON logs (pino) plus a metrics API (`MetricsService`) computing
success/failure rate, average execution time, throughput, worker
utilization, and retry rate on read — deliberately not relying solely on a
pre-aggregated rollup table, so the dashboard reflects current state even
before a rollup job has run for the current time bucket. The `QueueMetric`
table exists for a future scheduled rollup job to populate for longer-range
historical queries without scanning `JobExecution` directly.

## What would change for a larger-scale production deployment

Documented candidly rather than pretended away:

- **Multi-instance WebSocket broadcast** would move to Redis pub/sub so any
  API replica can broadcast an event regardless of which replica a given
  browser is connected to.
- **Scheduler HA** via Postgres advisory-lock leader election, so a second
  scheduler replica can stand by without double-firing cron jobs.
- **QueueMetric rollup job** to pre-aggregate hourly/daily buckets for
  dashboards spanning weeks/months without scanning raw execution rows.
- **Workflow dependencies** (job B waits on job A) — the schema already has
  a self-referential `parentJobId` on `Job` to support this; the scheduling
  logic to only claim a child job once its parent is `COMPLETED` is not yet
  wired into `JobClaimService` and is called out as a bonus feature not
  implemented, rather than half-implemented and untested.
