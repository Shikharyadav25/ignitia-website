### System

Browser to Caddy (ports 80/443). Caddy sends `/api/*` to Spring Boot (`api:8080`) and everything else to Next.js (`web:3000`). Spring talks to PostgreSQL on the private Compose network (named volume `pgdata`) and to Razorpay (create order, fetch payment). Razorpay calls back to `/api/webhooks/razorpay` with a signed webhook.

Next.js server components call Spring at `API_INTERNAL_URL` (`http://api:8080`). The browser calls same-origin `/api/*`, so there is no CORS. In local development without Docker, `next.config` rewrites `/api/*` to `http://localhost:8080`.

### Repo layout

- `AGENTS.md`, `README.md`, `.env.example`, `docker-compose.yml`
- `docs/` with ARCHITECTURE.md, DESIGN.md
- `deploy/Caddyfile`
- `backend/` with base package `app.ignitia.api` and sub-packages `config`, `common` (errors, util), `catalog` (edition, event, gallery), `registration`, `payment`, `health`
- `backend/src/main/resources/db/migration/` for Flyway
- `frontend/` with `app/`, `components/`, `lib/` (api.ts, format.ts, types.ts), `public/gallery/`
- `scripts/` with `smoke.sh` and `sign-webhook.sh`

### Environment variables

| Name | Used by | Notes |
| --- | --- | --- |
| POSTGRES\_DB, POSTGRES\_USER, POSTGRES\_PASSWORD | db, api | Compose passes them to both |
| RAZORPAY\_KEY\_ID | api | Test Mode key id; also returned to the browser in checkout config |
| RAZORPAY\_KEY\_SECRET | api | Server only |
| RAZORPAY\_WEBHOOK\_SECRET | api | Server only; set in the Razorpay dashboard webhook |
| API\_INTERNAL\_URL | web | `http://api:8080` in Compose |
| SITE\_ADDRESS | proxy | `:80` locally, the real domain in production (Caddy then issues HTTPS) |
| PUBLIC\_BASE\_URL | web, api | Used for metadata and absolute links |

### Data model (Flyway, snake\_case)

- `editions`: id, slug (unique), name, tagline, starts\_at, ends\_at, venue\_name, is\_current (only one true), is\_published.
- `events`: id, edition\_id, slug (unique per edition), title, category, summary, description, rules (text array), venue, starts\_at, ends\_at, fee\_paise (bigint, 0 means free), registration\_status (OPEN, CLOSED, COMING\_SOON), featured (bool), contact\_note.
- `gallery_assets`: id, edition\_id, src, thumb\_src, alt, caption, width, height, display\_order.
- `registrations`: id (uuid), event\_id, token (unique, 43-char base64url), idempotency\_key (unique), request\_hash, full\_name, email, phone, college, study\_year, roll\_no, expected\_amount\_paise, currency (INR), status (PENDING\_PAYMENT, CONFIRMED), confirmation\_ref (unique, nullable), created\_at, confirmed\_at. Partial unique index on (event\_id, lower(email)) for status in PENDING\_PAYMENT, CONFIRMED.
- `payment_attempts`: id, registration\_id, razorpay\_order\_id (unique), razorpay\_payment\_id (unique, nullable), status (CREATED, PAID, FAILED, DUPLICATE\_PAID), amount\_paise, created\_at, updated\_at.
- `processed_webhooks`: event\_id (primary key), processed\_at.

### API contract (all JSON, all under /api)

| Method and path | Purpose |
| --- | --- |
| GET /health | Runs `select 1`; returns status ok |
| GET /editions/current | Current edition |
| GET /events?category= | Events of the current edition, sorted by start time |
| GET /events/{slug} | One event with description and rules |
| GET /schedule | Events grouped by IST date, plus the list of venues |
| GET /gallery | Past editions, each with its assets in display order |
| POST /registrations | Create a registration (header Idempotency-Key required) and, for paid events, the first Razorpay order |
| GET /bookings/{token} | Public booking view with masked data |
| POST /checkout/verify | Verify the browser’s Razorpay response and confirm if captured |
| POST /checkout/retry | Reuse or create a payable order for a pending booking |
| POST /webhooks/razorpay | Signed webhook; the delayed confirmation path |

### Registration and payment rules

- The fee is always read from the database at signup and stored as `expected_amount_paise`. The client never sends an amount.
- Free events (fee 0) are confirmed immediately with a reference and no order.
- Paid events: save the registration, call Razorpay outside any DB transaction, then save the payment attempt with the order id before returning checkout config.
- Confirmation happens only in `PaymentConfirmationService.confirm(...)`, one transaction that locks the registration row, checks the order belongs to it, checks amount and currency equal the expected values, marks the attempt PAID, sets the registration CONFIRMED and generates the reference. If already CONFIRMED it returns the existing state. A second, different captured payment is recorded as DUPLICATE\_PAID and logged for manual refund.
- Confirmation reference: `IGN` + 6 characters from `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, retried on collision.
- Signature checks use HMAC-SHA256 with a constant-time comparison. Checkout: HMAC of `orderId|paymentId` with the key secret. Webhook: HMAC of the raw request bytes with the webhook secret, compared to header `X-Razorpay-Signature`.
- A failed event never overwrites PAID. Duplicate or out-of-order webhooks never issue a second reference.

### Error codes (the `code` field)

`VALIDATION_FAILED`, `NOT_FOUND`, `REGISTRATION_CLOSED`, `ALREADY_REGISTERED`, `IDEMPOTENCY_KEY_REUSED`, `INVALID_SIGNATURE`, `ORDER_MISMATCH`, `PAYMENT_MISMATCH`, `RETRY_NOT_ALLOWED`, `PAYMENT_PROVIDER_UNAVAILABLE`, `RATE_LIMITED`.

### Frontend routes

`/`, `/events`, `/events/[slug]`, `/schedule`, `/gallery`, `/events/[slug]/register`, `/booking/[token]`, plus `not-found`, `error`, `loading`, and `/healthz`.

### Public deployment and participant safety

- Verify keyboard-only navigation through event selection, registration, checkout return and booking status. Announce pending and confirmed states to assistive technology.
- Keep PostgreSQL on the private network. Require proof of booking ownership before returning a previous booking token or its checkout prefill. A matching email alone is insufficient. A matching idempotency key and request hash may replay the original submission.
- Stop booking polling on confirmation, page exit or a bounded timeout. After timeout offer a manual status check. Bound server retries and rate-limit payment-generating actions.
- At public deployment, check the host's bandwidth and spend controls, set usage alerts, and enable a hard cap where supported. Record who can stop traffic if usage spikes. Use registration contact details only for the disclosed booking purpose. Any future promotional messaging needs a separate opt-in.

[Safety reel](https://www.instagram.com/reel/Ddi5_OkoiDa/)
