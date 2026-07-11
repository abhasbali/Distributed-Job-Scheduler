# Database Design

![ER diagram](../diagrams/er-diagram.png)

Full schema source: [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma).

## Tables

| Table | Purpose |
|---|---|
| `users`, `sessions`, `refresh_tokens` | Identity and auth |
| `organizations`, `organization_members` | Multi-tenant root + RBAC membership |
| `projects` | Grouping of queues within an organization |
| `queues` | Named work channels with concurrency/retry config |
| `retry_policies` | Reusable backoff strategy configs, attachable to queues or individual jobs |
| `jobs` | The unit of work — status machine, priority, attempts, locking fields |
| `job_executions` | One row per attempt; durable audit trail of every execution |
| `job_logs` | Free-form structured logs emitted during execution |
| `dead_letter_queue` | Jobs that exhausted retries, with failure context |
| `scheduled_jobs` | Cron/interval templates that spawn `jobs` rows |
| `workers` | Registered worker processes |
| `worker_heartbeats` | Time-series liveness/resource pings per worker |
| `queue_metrics` | Pre-aggregation target for rollup jobs (not yet populated by a rollup — see Architecture.md) |
| `audit_logs` | Every mutating action, who did it, when |

## Why relational (not just Redis/BullMQ) for job storage

BullMQ (Redis-backed) is excellent for pure throughput, but this assignment
explicitly asks for relational modeling with FKs, cascades, and indexes, and
for durable historical data (execution history, audit logs, DLQ with
context) that's naturally query-heavy and reporting-oriented, not just a
work queue. Postgres gives us both a durable system of record and — via
`FOR UPDATE SKIP LOCKED` — good-enough claim-based concurrency for the
throughput this system targets (dashboards, background jobs, scheduled
reports), without needing two systems to keep in sync. BullMQ/Redis remains
available in the dependency tree for a future high-throughput queue lane if
needed.

## Indexing rationale

Every index below was added for a specific access pattern, not
speculatively:

- **`jobs(queueId, status, runAt)`** — the hot path. `JobClaimService`
  filters on exactly these three columns every poll cycle; a composite
  index lets Postgres satisfy the `WHERE` and `ORDER BY runAt` without a
  separate sort.
- **`jobs(status, priority)`** — supports the dashboard's status-filtered,
  priority-ordered job explorer view without a full table scan.
- **`jobs(lockedBy)`** — supports the crash-recovery sweep's lookup of
  which jobs a specific (crashed) worker was holding.
- **`jobs(batchId)`** — batch job detail views group by this.
- **`jobs(queueId, idempotencyKey)` unique** — enforces the idempotency
  contract at the database level, not just in application code, so a retried
  client request with the same key can't create a duplicate job even under
  a race.
- **`job_executions(jobId)`, `(workerId)`, `(status)`** — job detail view,
  worker detail view, and metrics aggregation all filter on these.
- **`worker_heartbeats(workerId, receivedAt)`** — `HeartbeatMonitor` always
  wants "most recent heartbeat for worker X"; composite index makes that an
  index-only scan with `ORDER BY receivedAt DESC LIMIT 1`.
- **`scheduled_jobs(nextRunAt, isActive)`** — the scheduler's `tick()` query
  is `WHERE isActive = true AND nextRunAt <= now()`; this composite index
  serves it directly.
- **`organization_members(organizationId, userId)` unique** — this is both
  the RBAC lookup path (every authenticated request that touches an org
  resource) and the natural key preventing duplicate memberships.
- **`audit_logs(organizationId, createdAt)`, `(userId)`, `(entityType, entityId)`** —
  supports the three ways the audit log is actually queried: "show me this
  org's timeline", "show me this user's actions", "show me this entity's
  history".

## Cascade rules

Cascade behavior was chosen per relationship based on what should happen
when the parent is deleted:

- **`onDelete: Cascade`** is used for strictly-owned child data: deleting a
  `User` cascades to their `Session`/`RefreshToken` rows (no orphaned
  sessions); deleting an `Organization` cascades to `Project` →
  `Queue` → `Job` → `JobExecution`/`JobLog`/`DeadLetterQueue` (deleting a
  tenant should not leave orphaned work-queue data behind).
- **`onDelete: SetNull`** is used on `AuditLog`'s foreign keys
  (`organizationId`, `projectId`, `userId`) deliberately, so that deleting an
  org/project/user does not delete the audit trail that recorded actions
  against it — audit logs are meant to outlive the entities they reference,
  which is exactly why they're nullable FKs rather than cascading deletes.

## Job status state machine

```
PENDING/DELAYED → WAITING → ACTIVE → COMPLETED
                              │  └──→ RETRYING → WAITING (loop)
                              └──→ DEAD (after max attempts, via DeadLetterQueue)
Any non-terminal state → CANCELLED (explicit user action)
```

`ACTIVE` is the only state that carries a lock (`lockedBy`/`lockedAt`); every
other state is inherently safe for any worker to pick up, which is what
makes the claim query's `WHERE status IN (...)` clause correct and simple.
