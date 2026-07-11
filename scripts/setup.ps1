$ErrorActionPreference = 'Stop'

$rootDir = Split-Path -Parent $PSScriptRoot
Set-Location $rootDir

Write-Host '==> Setting up environment files'
if (-not (Test-Path 'backend/.env')) { Copy-Item 'backend/.env.example' 'backend/.env' }
if (-not (Test-Path 'frontend/.env')) { Copy-Item 'frontend/.env.example' 'frontend/.env' }
if (-not (Test-Path 'docker/.env')) { Copy-Item 'docker/.env.example' 'docker/.env' }

Write-Host '==> Starting Postgres and Redis'
docker compose -f docker/docker-compose.yml up -d postgres redis
if ($LASTEXITCODE -ne 0) { throw 'Failed to start Postgres and Redis.' }

Write-Host '==> Waiting for Postgres to be healthy...'
while ($true) {
  & docker compose -f docker/docker-compose.yml exec -T postgres pg_isready -U djs_user -d djs_db *> $null
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 1
}

Write-Host '==> Installing backend dependencies'
Set-Location (Join-Path $rootDir 'backend')
npm install
if ($LASTEXITCODE -ne 0) { throw 'npm install failed.' }

Write-Host '==> Generating Prisma client'
npx prisma generate
if ($LASTEXITCODE -ne 0) { throw 'Prisma client generation failed.' }

Write-Host '==> Running migrations'
npx prisma migrate deploy
if ($LASTEXITCODE -ne 0) { throw 'Database migration failed.' }

Write-Host '==> Seeding demo data'
npx prisma db seed

Write-Host ''
Write-Host 'Setup complete! Next steps:'
Write-Host '  cd backend  && npm run dev             # API server on :4000'
Write-Host '  cd backend  && $env:QUEUE_ID=<id> npm run dev:worker'
Write-Host '  cd backend  && npm run dev:scheduler'
Write-Host '  cd frontend && npm install && npm run dev   # Dashboard on :3000'
Write-Host ''
Write-Host 'Demo login: owner@example.com / Password123!'