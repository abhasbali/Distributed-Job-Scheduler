# API Reference

Full machine-readable contract: [`docs/openapi.yaml`](openapi.yaml) — also
served as interactive Swagger UI at `http://localhost:4000/docs` when the
API server is running.

Base URL: `http://localhost:4000/api/v1`

## Auth

All endpoints except `/auth/register`, `/auth/login`, and `/auth/refresh`
require `Authorization: Bearer <accessToken>`.

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Create a user, returns `{ accessToken, refreshToken }` |
| POST | `/auth/login` | Log in, returns `{ accessToken, refreshToken }` |
| POST | `/auth/refresh` | Rotate refresh token: old one is revoked, new pair issued |
| GET | `/auth/me` | Return the authenticated user |

Access tokens are short-lived (15m default); refresh tokens are long-lived
(7d default) and **rotate on every use** — reusing an already-rotated
refresh token is rejected with 401, which detects token theft/replay.

## Organizations & Projects

| Method | Path | Role required |
|---|---|---|
| POST | `/organizations` | any authenticated user (becomes OWNER) |
| GET | `/organizations` | any authenticated user (lists their orgs) |
| POST | `/organizations/:organizationId/projects` | DEVELOPER+ |
| GET | `/organizations/:organizationId/projects` | VIEWER+ |
| GET | `/projects/:projectId` | any member |

## Queues

| Method | Path | Description |
|---|---|---|
| POST | `/projects/:projectId/queues` | Create a queue (concurrency, max workers, retry policy) |
| GET | `/projects/:projectId/queues` | List queues in a project |
| GET | `/queues/:queueId` | Queue detail incl. retry policy |
| PATCH | `/queues/:queueId` | Update concurrency/maxWorkers/retryPolicy |
| POST | `/queues/:queueId/pause` | Stop workers claiming new jobs from this queue |
| POST | `/queues/:queueId/resume` | Resume claiming |

## Jobs

| Method | Path | Description |
|---|---|---|
| POST | `/queues/:queueId/jobs` | Enqueue a job (immediate/delayed/scheduled/recurring/batch) |
| POST | `/queues/:queueId/jobs/batch` | Enqueue up to 1000 jobs atomically, tagged with one `batchId` |
| GET | `/queues/:queueId/jobs` | List jobs — supports `status`, `name`, `page`, `pageSize`, `sortBy`, `sortDir` |
| GET | `/jobs/:jobId` | Job detail incl. execution history and recent logs |
| POST | `/jobs/:jobId/cancel` | Cancel a non-terminal job |
| POST | `/jobs/:jobId/retry` | Force an immediate retry (resets to PENDING, `runAt=now`) |
| GET | `/jobs/:jobId/logs` | Structured logs emitted during execution |

### Enqueue payload

```json
{
  "name": "send-invoice-email",
  "type": "DELAYED",
  "payload": { "invoiceId": "inv_123" },
  "priority": 5,
  "runAt": "2026-07-15T09:00:00.000Z",
  "maxAttempts": 5,
  "retryPolicyId": "uuid-of-a-retry-policy",
  "idempotencyKey": "invoice-inv_123-send",
  "timeoutMs": 60000
}
```

`type` is one of `IMMEDIATE | DELAYED | SCHEDULED | RECURRING | BATCH`.
`CRON` jobs are created via the `/scheduled-jobs` endpoints below, not here —
a `CRON` type on this endpoint returns 400, since cron jobs are templates
that spawn many `Job` rows, not a single row themselves.

## Scheduled (cron / recurring) jobs

| Method | Path | Description |
|---|---|---|
| POST | `/queues/:queueId/scheduled-jobs` | Create a cron or fixed-interval template |
| GET | `/queues/:queueId/scheduled-jobs` | List templates for a queue |
| PATCH | `/scheduled-jobs/:scheduledJobId` | `{ "isActive": false }` to pause |
| DELETE | `/scheduled-jobs/:scheduledJobId` | Remove a template |

```json
{
  "name": "nightly-invoice-sweep",
  "jobTemplate": { "name": "log-message", "payload": { "text": "nightly" } },
  "cronExpression": "0 2 * * *",
  "timezone": "Asia/Kolkata"
}
```

Provide either `cronExpression` (5-field cron, validated with `cron-parser`)
or `intervalMs` for a fixed-interval recurring job — not both.

## Workers

| Method | Path | Description |
|---|---|---|
| GET | `/queues/:queueId/workers` | List workers with their latest heartbeat |
| GET | `/workers/:workerId` | Worker detail with heartbeat history |

## Retry Policies

| Method | Path | Description |
|---|---|---|
| POST | `/retry-policies` | Create a reusable policy |
| GET | `/retry-policies` | List all policies |
| GET | `/retry-policies/:retryPolicyId` | Detail |
| PATCH | `/retry-policies/:retryPolicyId` | Update |

```json
{
  "name": "aggressive-exponential",
  "strategy": "EXPONENTIAL",
  "baseDelayMs": 500,
  "maxDelayMs": 30000,
  "maxAttempts": 8,
  "jitter": true
}
```

## Dead Letter Queue

| Method | Path | Description |
|---|---|---|
| GET | `/queues/:queueId/dead-letters` | Paginated list of dead-lettered jobs |
| POST | `/dead-letters/:deadLetterId/reprocess` | Requeue for another attempt |

## Metrics

| Method | Path | Description |
|---|---|---|
| GET | `/queues/:queueId/metrics/summary` | Status breakdown, success/failure rate, avg duration, DLQ count |
| GET | `/queues/:queueId/metrics/throughput?minutes=60` | Completed-jobs-per-minute over a window |
| GET | `/queues/:queueId/metrics/workers` | Per-worker utilization |
| GET | `/queues/:queueId/metrics/retries` | Retry rate and totals |

## Audit

| Method | Path | Role required |
|---|---|---|
| GET | `/organizations/:organizationId/audit-logs` | ADMIN+ |

## Conventions

- **Pagination**: `?page=1&pageSize=20` (default 20, max 100); responses use
  `{ data: [...], pagination: { page, pageSize, total, totalPages } }`.
- **Errors**: `{ error: { code, message, details? } }` with an appropriate
  HTTP status (`400` validation, `401` auth, `403` RBAC, `404` not found,
  `409` conflict, `429` rate limited, `500` unexpected).
- **Validation**: all request bodies are validated with `zod`; invalid
  payloads return `400 VALIDATION_ERROR` with per-field details.
- **Rate limiting**: 300 req/min per IP globally, 20 req/min on auth
  endpoints specifically.
