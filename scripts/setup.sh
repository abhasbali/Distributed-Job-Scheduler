#!/usr/bin/env bash
# One-command bootstrap for local development.
#
# Usage: ./scripts/setup.sh
#
# What it does:
#   1. Copies .env.example files if .env doesn't already exist.
#   2. Starts Postgres + Redis via Docker Compose.
#   3. Installs backend dependencies and generates the Prisma client.
#   4. Runs migrations and seeds demo data.
#   5. Prints next steps for running the API, a worker, the scheduler, and the frontend.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> Setting up environment files"
[ -f backend/.env ] || cp backend/.env.example backend/.env
[ -f frontend/.env ] || cp frontend/.env.example frontend/.env
[ -f docker/.env ] || cp docker/.env.example docker/.env

echo "==> Starting Postgres and Redis"
docker compose -f docker/docker-compose.yml up -d postgres redis

echo "==> Waiting for Postgres to be healthy..."
until docker compose -f docker/docker-compose.yml exec -T postgres pg_isready -U djs_user -d djs_db >/dev/null 2>&1; do
  sleep 1
done

echo "==> Installing backend dependencies"
cd "$ROOT_DIR/backend"
npm install

echo "==> Generating Prisma client"
npx prisma generate

echo "==> Running migrations"
npx prisma migrate deploy

echo "==> Seeding demo data"
npx prisma db seed || true

echo ""
echo "Setup complete! Next steps:"
echo "  cd backend  && npm run dev             # API server on :4000"
echo "  cd backend  && QUEUE_ID=<id> npm run dev:worker"
echo "  cd backend  && npm run dev:scheduler"
echo "  cd frontend && npm install && npm run dev   # Dashboard on :3000"
echo ""
echo "Demo login: owner@example.com / Password123!"
