# Ignitia

## Overview

Mobile-first festival programme and registration app for Ignitia. The initial scaffold uses Java 21, Spring Boot, PostgreSQL and Next.js.

## Run with Docker

From the repository root, initialize the local settings once. Set a private database password before the first startup.

```sh
cp .env.example .env
docker compose up --build -d
docker compose ps
docker compose logs -f api
```

Open http://localhost/ for the website, /healthz for the web check and /api/health for database readiness. Exit the log stream with Ctrl+C. Stop the stack and retain its database with `docker compose down`. Restart it with `docker compose up -d`.

For local debugging, run `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d` to expose the database and API on loopback. For public HTTPS, point the domain at the host, allow ports 80 and 443, and set SITE_ADDRESS to the hostname and PUBLIC_BASE_URL to its HTTPS URL before starting Compose.

## Local development

## Environment

## Project structure

- `backend/` contains the Spring Boot API and its PostgreSQL context test.
- `frontend/` contains the Next.js App Router site.
- `docs/` contains the active architecture and design specifications.
- `AGENTS.md` defines project conventions and checkpoint boundaries.

## Demo script
