# AI Backend Foundation

## Scope and status

This release provides shared backend infrastructure for future Sweety AI features. The Phase 2 health-chat backend now uses this foundation, while other AI features and real OpenAI integration remain unimplemented. See [AI Health Chat Backend](AI_HEALTH_CHAT.md).

Sweety is not a medical device and has not been clinically validated. AI responses are informational and do not replace professional medical care. No HIPAA, GDPR, regulatory, or clinical-compliance claim is made.

The default provider is deterministic and simulated. It makes no external network calls and requires no API key or paid subscription.

## Architecture

```text
authenticated request
  -> AI-only rate limiter
  -> Zod validation
  -> thin AI controller
  -> orchestration service
       -> conversation ownership check
       -> durable daily usage reservation
       -> deterministic safety precedence
       -> user-scoped context retrieval
       -> selected provider with timeout
       -> provider-output safety check
       -> optional conversation persistence
       -> normalized response and metadata-only logging
```

The provider contract is implemented by `MockAiProvider` and the non-calling `OpenAiProvider` placeholder. Feature services depend on the provider contract, so a reviewed OpenAI adapter can later be added without changing routes or frontend response shapes.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_ENABLED` | `true` | Enables AI foundation requests |
| `AI_PROVIDER` | `mock` | Selects `mock` or the unavailable `openai` placeholder |
| `AI_MODEL` | empty | Reserved server-side model identifier |
| `AI_API_KEY` | empty | Reserved server-side provider credential |
| `AI_REQUEST_TIMEOUT_MS` | `5000` | Provider timeout |
| `AI_MAX_INPUT_LENGTH` | `2000` | Maximum request input characters |
| `AI_RATE_LIMIT_WINDOW_MS` | `60000` | AI-only in-memory rate window |
| `AI_RATE_LIMIT_MAX_REQUESTS` | `10` | Requests per user in that window |
| `AI_MAX_CONTEXT_RECORDS` | `20` | Maximum readings supplied as context |
| `AI_MAX_DAILY_REQUESTS_PER_USER` | `100` | Durable daily request quota |

The server validates types and ranges at startup. Missing `AI_API_KEY` does not prevent startup. Selecting `openai` returns a safe `503`; no external call is implemented. Secrets are never returned or logged.

## API

All endpoints except AI health require the existing Bearer JWT.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/ai/health` | Public, non-sensitive AI service status |
| `GET` | `/api/ai/capabilities` | Authenticated provider, limits, planned features, and safety status |
| `POST` | `/api/ai/respond` | Verify orchestration with a deterministic mock response |
| `POST` | `/api/ai/conversations` | Create a user-owned conversation |
| `GET` | `/api/ai/conversations` | List the authenticated user's conversations |
| `GET` | `/api/ai/conversations/:id` | Retrieve one owned conversation and its messages |
| `DELETE` | `/api/ai/conversations/:id` | Delete an owned conversation and cascade its messages |

Health-chat endpoints live under `/api/ai/chat` and are documented separately in [AI_HEALTH_CHAT.md](AI_HEALTH_CHAT.md).

Example conversation:

```json
{
  "title": "Questions about my routine",
  "feature": "health-chat"
}
```

Example foundation request:

```json
{
  "feature": "health-chat",
  "input": "Give me a simulated summary of the available readings.",
  "conversationId": "1",
  "dateFrom": "2026-11-01",
  "dateTo": "2026-11-28"
}
```

Persistence is opt-in: omit `conversationId` and the input/response is not stored. Supported foundation feature identifiers are `health-chat`, `glucose-analyzer`, `report-summary`, `nutrition-guide`, `lifestyle-coach`, and `safety-escalation`. Their status is foundation-only; full feature behavior is not implemented.

## Security and privacy

- Authentication uses the existing revocable JWT session system.
- User IDs come only from authenticated server state, never request bodies.
- Context, conversation reads, writes, and deletes include ownership conditions.
- SQL is parameterized and context is record-limited.
- Prompts cannot run SQL, shell commands, code, or tools; providers receive passive data only.
- Request bodies, health context, conversations, API keys, and user IDs are excluded from AI logs.
- Only safe request metadata is logged.
- AI-specific limits do not block authentication, readings, reports, or other APIs.
- Daily quota reservations use a PostgreSQL advisory transaction lock to prevent concurrent bypass.

The per-window limiter is in memory and applies per application instance. Public multi-instance deployment requires a shared rate-limit store such as Redis. Daily limits are PostgreSQL-backed and shared across instances.

## Safety architecture and limitations

Deterministic input rules run before context retrieval or provider calls. Explicit immediate-danger language uses a fixed escalation template. Requests for diagnosis, prescriptions, or medication changes use a fixed restriction template. Provider output is checked for medication-change instructions and unsupported diagnostic certainty; unsafe output is replaced with a fixed fallback.

These rules and templates are marked `draft-unreviewed-v1`. They are keyword-based engineering safeguards, not medical triage, and can miss risk, misunderstand context, or generate false positives. Before public deployment, qualified healthcare, safety, legal, privacy, and product professionals must review:

- Risk categories and escalation criteria
- Emergency, self-harm, and medication-related wording
- Localization and emergency-service guidance
- Glucose-related clinical logic, which is intentionally absent here
- Provider prompts, output evaluation, monitoring, incident response, and human escalation
- Accessibility, informed consent, age restrictions, and vulnerable-user handling

No clinical thresholds, medication protocols, or diagnostic rules are implemented.

## Data retention and deletion

Deleting a conversation cascades its messages. Deleting a user cascades conversations, messages, and usage events. The foundation does not automatically store requests without an explicit conversation ID.

Before public deployment, define and implement approved retention periods, scheduled deletion for usage metadata and abandoned conversations, user export/deletion workflows, backup deletion expectations, audit access, and privacy notices. Conversation content may contain sensitive health information and should be minimized.

## Future OpenAI integration

The placeholder must be replaced by a server-only adapter using the official API. Before enabling it:

1. Complete clinical, privacy, security, and vendor reviews.
2. Keep credentials in managed server secrets.
3. Define reviewed system prompts and structured responses.
4. Preserve safety precedence, timeouts, usage controls, and normalized errors.
5. Add contract, red-team, prompt-injection, privacy, and failure-mode tests.
6. Confirm data-processing, retention, regional, and monitoring requirements.

## Running locally

Keep `AI_PROVIDER=mock`, configure the normal database and JWT variables, then run:

```bash
npm run db:migrate
npm start
```

Run all tests against a migrated test database:

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sweety_test npm run db:migrate
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sweety_test npm test
```

No OpenAI key or external AI credit is required.
