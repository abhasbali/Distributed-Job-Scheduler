#!/usr/bin/env bash
# Blocks until Postgres accepts connections; used by CI and docker-compose
# to sequence migrations after the database container is actually ready.
set -e
host="${1:-localhost}"
port="${2:-5432}"
until pg_isready -h "$host" -p "$port" >/dev/null 2>&1; do
  echo "Waiting for Postgres at $host:$port..."
  sleep 1
done
echo "Postgres is ready."
