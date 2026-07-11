// Global test setup. Integration tests that touch Postgres/Redis expect
// DATABASE_URL / REDIS_HOST to point at the docker-compose test services
// (see docker/docker-compose.test.yml). Unit tests have no external deps.
process.env.JWT_ACCESS_SECRET = 'test_access_secret';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret';
process.env.DATABASE_URL = 'postgresql://postgres:abhasbali123@localhost:5432/djs_db?schema=public';
process.env.REDIS_HOST = 'localhost';
process.env.REDIS_PORT = '6379';
