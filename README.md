# Ignitia

Festival programme, schedule, gallery and registration website for Ignitia at PSIT, Kanpur.

## Local Docker

Copy `.env.example` to `.env`, set a local database password, then run `docker compose up --build -d`. The guide runs at [localhost](http://localhost/). The backend readiness endpoint is `/api/health`. Shut down with `docker compose down` to retain PostgreSQL data.

To try bookings with synthetic events, set `FLYWAY_LOCATIONS=classpath:db/migration,classpath:db/demo` in the backend environment and use a separate PostgreSQL database. Do this before the first startup of that database. Keep the default migration locations in production.

## Deployment

- Render provisions the Docker API and private PostgreSQL database from `render.yaml`. The free database is suitable for evaluation and expires after 30 days. Use persistent hosting before collecting real registrations. [Render free service limits](https://render.com/docs/free)
- Import this repository into Vercel with `frontend` as the root and select Next.js. Set `API_INTERNAL_URL` in Vercel to the public Render service origin before building. Set the production branch to `main`.
- Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` to the backend environment for Test Mode payments. In Razorpay Test Mode enable automatic capture and send `payment.captured` to `https://<render-host>/api/webhooks/razorpay`. Use a separate webhook secret.
- Publish organizer-approved content through a reviewed Flyway migration. The currently published programme is a demo. It uses illustrative dates, venues and fees, and demo bookings store sample attendee records. Replace it through a new migration when the organisers approve the programme. The gallery links to PSIT’s existing archive.

## Verification

Run `./mvnw verify` in `backend` with Docker running. Run `npm ci`, `npm run lint` and `npm run build` in `frontend`.

The backend and its database migrations live in `backend/`. The Next.js app lives in `frontend/`. Docker Compose runs both behind the Caddy configuration in `deploy/`.
