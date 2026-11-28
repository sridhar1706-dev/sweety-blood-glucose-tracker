# Public deployment readiness checklist

This repository is prepared for deployment configuration, but it is **not approved or clinically validated for public health use**. No deployment is performed by this project task.

## Application and infrastructure

- [ ] Use a supported Node.js release and managed PostgreSQL with backups and point-in-time recovery.
- [ ] Run `npm ci`, `npm run db:migrate`, backend tests, frontend typecheck/lint/tests, and the production frontend build in CI.
- [ ] Serve the frontend over HTTPS and terminate TLS securely for the API; redirect HTTP to HTTPS.
- [ ] Configure a real public `VITE_API_BASE_URL` at frontend build time.
- [ ] Set `CORS_ORIGIN` to exact HTTPS frontend origins; do not use a wildcard with credentials.
- [ ] Use `DB_SSL=true` when the database requires verified TLS and test certificate behavior.
- [ ] Store `DATABASE_URL`, `JWT_SECRET`, and any future provider key in a secret manager—not source, images, logs, or frontend variables.
- [ ] Generate a unique high-entropy JWT secret and establish rotation/revocation procedures.
- [ ] Run migrations once through a controlled release job; test rollback/recovery on a staging copy.
- [ ] Monitor `/api/health` and `/api/ai/health` without exposing internal topology.
- [ ] Configure process supervision, graceful termination, request/body limits, proxy trust rules, and secure headers for the actual hosting topology.
- [ ] Add centralized structured logs, metrics, alerts, audit policy, and log redaction/retention.

## AI controls

- [ ] Keep `AI_PROVIDER=mock` until a real provider implementation and all reviews are complete.
- [ ] Replace the process-local short-window limiter with a shared atomic limiter before running multiple API instances.
- [ ] Validate daily quotas, timeout behavior, abuse scenarios, and expected capacity under load.
- [ ] Add cost budgets/alerts before enabling any paid provider.
- [ ] Red-team prompt injection, cross-user context access, unsafe outputs, retry/idempotency, and denial-of-service cases.
- [ ] Verify no provider secret or internal prompt is present in browser bundles or client error output.
- [ ] Complete provider security, privacy, retention, training-use, residency, and data-processing review.

## Medical, legal, and privacy gates

- [ ] Have a qualified clinician review every safety category, fixed template, disclaimer, escalation path, and educational response policy.
- [ ] Define what the product is and is not intended to do; assess medical-device and consumer-health regulatory obligations with counsel.
- [ ] Do not claim diagnosis, treatment, clinical validation, regulatory approval, HIPAA compliance, GDPR compliance, or universal safety without independent evidence.
- [ ] Publish reviewed terms, privacy notice, AI disclosure, limitations, emergency notice, and contact/escalation process.
- [ ] Establish lawful basis/consent, age policy, accessibility review, user data export/deletion, account deletion, retention schedules, and subprocessors.
- [ ] Complete a threat model, privacy impact assessment, penetration test, incident-response exercise, and breach-notification plan.
- [ ] Define human support and safety-incident review ownership.

## Authentication and abuse prevention

- [ ] Add production login/registration throttling, credential-stuffing controls, email verification, password reset, and session/device management.
- [ ] Review bearer-token browser storage risk and evaluate a hardened cookie/session design with CSRF protection for the deployment model.
- [ ] Confirm authorization tests in staging with two independent accounts.
- [ ] Set secure proxy/CDN/WAF rules without treating them as replacements for application authorization.

## Release evidence

- [ ] Record exact commit, migration version, environment inventory, build artifacts, dependency/security scan, test results, and reviewer approvals.
- [ ] Verify desktop/mobile layouts, keyboard access, screen-reader labels, slow/error/empty states, and no horizontal overflow on real devices.
- [ ] Run smoke tests for registration, login, logout/revocation, CRUD, reports, all five AI experiences, deletion, and user isolation.
- [ ] Prepare rollback, database recovery, provider-disable (`AI_ENABLED=false`), and incident communications procedures.

