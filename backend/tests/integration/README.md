# Integration Tests

These tests exercise real Postgres + Redis behavior (transactions, row
locking, atomic claiming) and therefore require live services rather than
mocks. Run them against the test compose stack:

```bash
docker compose -f docker/docker-compose.test.yml up -d
cd backend
npx prisma migrate deploy
npx jest tests/integration --runInBand
docker compose -f docker/docker-compose.test.yml down
```

They are excluded from the default `npm test` unit run so that `npm test`
never requires Docker to be installed; `npm run test:integration` runs them
explicitly. See `docs/Testing.md` for full rationale.
