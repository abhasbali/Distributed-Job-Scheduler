# Design Decisions & Tradeoffs

This document exists to make tradeoffs explicit rather than implicit —
including the ones that make this project less than a from-scratch,
infinitely-scaled system, because pretending otherwise would make the
documentation less trustworthy, not more impressive.

## Postgres-based claiming vs. a pure Redis/BullMQ queue

**Decision:** `FOR UPDATE SKIP LOCKED` polling against Postgres, with
BullMQ/Redis available but not the primary claim mechanism.

**Why:** The assignment explicitly requires relational modeling (FKs,
cascades, indexes) and rich historical/reporting data (execution history,
audit trail, DLQ context) as first-class features, not just a fire-and-forget
queue. Keeping jobs in Postgres means the "system of record" and the "queue"
are the same data — no dual-write consistency problem between Redis and
Postgres.

**Tradeoff:** Polling-based claiming has higher latency (bounded by
`pollIntervalMs`) than Redis's blocking `BRPOPLPUSH`-style primitives, and
under very high job-creation rates, `SKIP LOCKED` polling has more overhead
than a pure in-memory queue. For this system's target throughput (background
jobs, scheduled reports, webhook fan-out — not sub-millisecond real-time
queueing), this is the right tradeoff. If throughput requirements grew by
orders of magnitude, the natural evolution is to keep Postgres as the
durable record but use BullMQ for the hot claim path, publishing
claim/complete events back to Postgres asynchronously.

## Retry jitter

**Decision:** Optional "full jitter" (`delay = random(0, computedDelay)`)
per the widely-cited AWS "Exponential Backoff And Jitter" approach, rather
than no jitter or "equal jitter."

**Why:** Without jitter, many jobs that fail at the same time (e.g. a
downstream API outage) retry in near-lockstep, creating a thundering herd
against the same downstream dependency at each backoff interval. Full
jitter spreads retries across the whole delay window, at the cost of some
retries happening sooner than the "ideal" backoff would suggest — an
acceptable tradeoff since the goal is protecting the downstream dependency,
not precisely timing individual retries.

## Single scheduler instance (no HA out of the box)

**Decision:** The scheduler process is documented as a singleton; running
two instances would double-fire cron jobs.

**Why:** Implementing correct leader election (Postgres advisory locks or
similar) is straightforward in isolation, but half-implementing it — adding
lock-acquisition code without also handling lock renewal, split-brain on
network partition, and the resulting test matrix — would produce something
that looks HA but silently fails under the exact conditions HA exists for.
Rather than ship that, this is documented as a known gap with a concrete
next step (see Architecture.md's "What would change" section) so anyone
picking this up knows exactly what to build next and why it wasn't done
here.

## ReactBits.dev — not literally used as a library

**Decision:** The dashboard's glassmorphism/neon/animated-gradient aesthetic
is hand-built with Tailwind CSS + Framer Motion + Recharts rather than
importing components from reactbits.dev.

**Why:** ReactBits is a copy-paste component gallery, not an npm package —
there's no `npm install reactbits` that yields a component library. Rather
than silently substitute a different (and undisclosed) approach, the design
system was built by hand to match the *aesthetic* ReactBits is known for
(glass cards, aurora gradients, animated stat counters, glowing accents),
which is achievable and is what actually ended up in `frontend/src/components/ui`
and `frontend/src/app/globals.css`.

## Diagrams generated as SVG, not hand-drawn in draw.io

**Decision:** All four diagrams were generated programmatically as SVG,
rendered to PNG for visual verification during development, and also
exported as `.drawio` XML for anyone who wants to open and refine them in
the actual draw.io app.

**Why:** A hand-authored SVG is something that can actually be rendered and
visually checked before delivery — the four PNGs in `diagrams/` are the
verified, correct versions. draw.io's own auto-layout engine isn't something
that can be driven and previewed the same way, so the `.drawio` files are
provided as an editable starting point rather than the primary artifact.

## Idempotency: schema-level, not just handler-level

**Decision:** `jobs(queueId, idempotencyKey)` is a unique constraint, not
just an application-level check-then-insert.

**Why:** Check-then-insert at the application layer has a race window
between the check and the insert under concurrent requests; a database
unique constraint closes that race entirely. The tradeoff is a slightly less
friendly error path (a duplicate-key error must be translated to a clean
409-style response) versus an application-level check that would look
correct in testing but fail under real concurrent load — exactly the kind of
bug this project's "atomic claiming" design is trying to avoid elsewhere,
so the same standard is applied here.

## Metrics computed on read, not only from a rollup table

**Decision:** `MetricsService` queries `Job`/`JobExecution` directly for
current summaries, while `QueueMetric` exists as a rollup target for a
scheduler job not yet implemented.

**Why:** A pre-aggregation-only approach means the dashboard is always
showing slightly stale data (however the rollup interval is defined) and
requires the rollup job to exist and be running correctly before *any*
dashboard number is trustworthy. Computing on read is slower per-request at
high data volumes but is correct and current from day one; a rollup job is
the natural next step for scaling to years of historical data without
per-request table scans, and the schema is already shaped to support adding
it without a migration.
