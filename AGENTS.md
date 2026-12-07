# Ignitia website: agent instructions

Mobile-first website for the Ignitia festival: browse events, schedule, gallery of past editions, register, pay through Razorpay Checkout (Test Mode), and view a booking confirmation. Built for a hackathon with a hard deadline: prefer simple, correct, boring solutions.

## Stack
- Backend in /backend: Java 21, Spring Boot 3.x, Maven wrapper, Spring Web, Spring Data JPA, Bean Validation, Flyway, PostgreSQL 16, Razorpay Java SDK (com.razorpay:razorpay-java).
- Frontend in /frontend: Next.js (current stable) App Router, TypeScript strict, Tailwind CSS, next/font, lucide-react (sparingly).
- Deploy: docker-compose.yml at repo root, Caddy config in /deploy.
- Read docs/ARCHITECTURE.md and docs/DESIGN.md before starting any task.

## Rules
- Work only on the checkpoint requested. No unrelated refactors or new dependencies without saying why.
- Never invent festival facts (dates, fees, venues, names, sponsors, contacts). Seed data uses obvious placeholders such as TBA.
- Money is integer paise (long). Currency is INR. Never use floating point for money.
- Store time as timestamptz (Instant). Display in Asia/Kolkata (IST) on the frontend.
- Secrets come only from environment variables. Never commit .env. Keep .env.example current.
- Never log secrets, signatures, full payment payloads, or participant PII. Log ids only.
- Only PaymentConfirmationService may set a registration to CONFIRMED.
- Backend layering: controller, service, repository. Controllers return DTO records, never entities. spring.jpa.open-in-view=false.
- API errors use RFC 7807 problem+json from one @RestControllerAdvice with fields type, title, status, detail, code, and errors[] for field problems.
- All /api/* paths belong to Spring. Next.js must never define routes under /api. Its health route is /healthz.
- Backend tests: JUnit 5, Spring Boot Test, MockMvc, Testcontainers PostgreSQL. Every payment code path needs tests. Tests never call Razorpay; use the fake gateway.
- Frontend: Server Components by default; Client Components only for forms, checkout, lightbox and polling. Fetch through lib/api.ts. Use design tokens from docs/DESIGN.md; no hardcoded colors or fonts.

## Definition of done for every checkpoint
- Backend: ./mvnw verify passes. Frontend: npm run lint and npm run build pass. Stack: docker compose up --build works.
- The verification commands in the prompt were run and their results reported.
- Final message lists files changed, assumptions made, and anything skipped. If a requirement is ambiguous, pick the simplest option and state it; ask only if blocked.
