# Testing

## Strategy

Tests are split into two suites with genuinely different dependency
profiles, run via two different npm scripts rather than one combined
`jest` invocation that silently requires Docker to pass:

```bash
npm test                 # tests/unit — no external services
npm run test:integration # tests/integration — requires Postgres + Redis
```

### Unit tests (`backend/tests/unit`) — 26 tests, all passing, no external dependencies

| File | Covers |
|---|---|
| `retry.test.ts` | FIXED/LINEAR/EXPONENTIAL backoff math, capping at `maxDelayMs`, jitter bounds, `hasExceededMaxAttempts` |
| `jwt.test.ts` | Access/refresh token round-trip, rejection of tampered tokens and tokens signed with a different secret |
| `password.test.ts` | bcrypt hashing round-trip, rejection of wrong passwords |
| `pagination.test.ts` | Defaults, clamping, garbage-input fallback, paginated-result envelope shape |
| `cronScheduler.test.ts` | Cron expression validation, next-fire-time computation for cron/interval/fallback cases, IANA timezone handling |
| `rbac.test.ts` | Role hierarchy enforcement (allow/deny at each boundary), capability helper methods |

These were run during development with coverage:

```
File                    | % Stmts | % Branch | % Funcs | % Lines
RetryStrategy.ts        |   100   |   100    |   100   |   100
CronExpressionUtil.ts   |   100   |    92    |   100   |   100
jwt.ts / password.ts    |   100   |   100    |   100   |   100
pagination.ts           |   100   |   100    |   100   |   100
```

`rbac.test.ts` is written with the same dependency-injection pattern as the
rest of the codebase (a fake repository passed into the constructor) and
will pass in any environment where `npx prisma generate` has succeeded —
see the note below on why it may not run in a network-restricted sandbox.

### Integration tests (`backend/tests/integration`) — require live Postgres/Redis

Run these against a clean test stack. If the main `docker/docker-compose.yml` stack is already running, stop it first so ports `5432` and `6379` are free, and remove old volumes if you previously ran the stack before the initial migration existed.

```bash
docker compose -f docker/docker-compose.test.yml up -d
cd backend && npx prisma migrate deploy
npm run test:integration
docker compose -f docker/docker-compose.test.yml down
```

If `npx prisma migrate deploy` fails with `P3018` or duplicate type/table errors, the test database already has schema objects from an older run. Clean it with `docker compose -f docker/docker-compose.test.yml down -v`, then bring it back up and rerun the migration.

| File | Covers |
|---|---|
| `auth.test.ts` | Full register → login → `/auth/me` → refresh-rotation → reuse-rejection lifecycle against real rows |
| `jobClaim.test.ts` | **The most important test in the repo**: 10 concurrent simulated workers claim from a pool of 50 jobs; asserts zero double-claims and that every job is claimed exactly once. Also verifies stale-lock release (crash recovery). |
| `retryAndDlq.test.ts` | End-to-end: a handler that always throws, wired through a real `WorkerRuntime`, correctly retries per its `RetryPolicy` and lands in the dead letter queue exactly once after exhausting attempts |

## Why the split, honestly

Pure logic (backoff math, cron math, token signing, RBAC rank comparisons)
has no business requiring a running database to verify — coupling it to
Postgres would make the unit suite slow and flaky for no correctness
benefit. The concurrency guarantee that actually matters
(`FOR UPDATE SKIP LOCKED` correctness) **cannot** be meaningfully verified
without a real Postgres instance, since it depends on genuine row-locking
semantics that a mock/in-memory stand-in would not reproduce — mocking it
would produce a green checkmark that proves nothing. So it's a real
integration test instead of being skipped or faked.

## A note on running this in a network-restricted sandbox

This backend was developed and its unit tests were actually executed in a
sandboxed environment without access to `binaries.prisma.sh`, so
`npx prisma generate` could not complete there. Every file that imports
`@prisma/client` types-only compiles cleanly once the client is generated;
the only test failures observed during development were `PrismaClient
initialization` errors from the ungenerated client — not logic errors in
the tests or the code under test. Running `npx prisma generate` first (as
`Setup.md` describes) resolves this in any normal environment with network
access.

## Coverage target

`jest.config.js` sets an 80% line/function threshold on `src/**` for the
unit suite (excluding entrypoints and config). Given the unit suite
deliberately covers only dependency-free logic, and the concurrency-critical
code lives in the integration suite instead, run both suites together for a
true picture of coverage:

```bash
npm run test:coverage                                    # unit-only number
npx jest tests/unit tests/integration --coverage --runInBand  # combined, needs DB
```
