# Sweety AI companion

Sweety's AI companion is a mock-first educational layer around the existing authenticated glucose tracker. It is **not clinically validated**, is not a medical device, and does not diagnose, prescribe, triage, or replace professional care. The current `mock` provider makes no external AI calls and requires no API key.

## Architecture and data flow

```text
authenticated request
  -> Zod validation
  -> per-user AI rate limit
  -> feature service
  -> deterministic input safety classification
  -> optional user-owned context / deterministic report calculation
  -> shared AI orchestrator and provider abstraction
  -> deterministic output inspection
  -> normalized response + durable usage event
```

The analyzer and report-summary services calculate all important numbers in backend code or existing PostgreSQL report queries. The provider receives verified results only to explain them. Nutrition uses no personal context. Lifestyle retrieves a minimal recent tracking summary only when the question explicitly refers to the user's own readings or tracking.

Phase 1 components reused include the provider interface/factory, orchestrator, user-scoped context, usage accounting, rate limiter, safety service, normalized errors, and conversation tables. Phase 2 components reused include persistent chat conversations, paginated messages, relevance-aware context, prompt bounds, ownership checks, and idempotent message retries.

## Authenticated APIs

All endpoints below require `Authorization: Bearer <token>`. The API never accepts a user ID from the client.

| Method and path | Purpose |
| --- | --- |
| `GET /api/ai/capabilities` | Provider, feature, limit, and safety metadata |
| `GET /api/ai/analyzer` | Deterministic statistics plus an AI explanation |
| `GET /api/ai/report-summary` | Existing report plus an AI explanation |
| `POST /api/ai/nutrition` | General nutrition education |
| `POST /api/ai/lifestyle` | General lifestyle and habit education |
| `POST /api/ai/chat/conversations` | Create a health-chat conversation |
| `GET /api/ai/chat/conversations` | List owned conversations |
| `GET /api/ai/chat/conversations/:id/messages` | List owned messages |
| `POST /api/ai/chat/conversations/:id/messages` | Send a chat message |
| `PATCH /api/ai/chat/conversations/:id` | Rename an owned conversation |
| `DELETE /api/ai/chat/conversations/:id` | Delete it and its messages |

`GET /api/ai/health` is public and reports availability without exposing secrets.

### Analyzer examples

```http
GET /api/ai/analyzer?period=recent
GET /api/ai/analyzer?period=daily&date=2026-11-28
GET /api/ai/analyzer?period=weekly&date=2026-11-28
GET /api/ai/analyzer?period=monthly&date=2026-11-28
GET /api/ai/analyzer?period=range&dateFrom=2026-11-01&dateTo=2026-11-28
```

Supported periods are `recent` (14 days), `daily`, `weekly` (7 days), `monthly` (month start through the reference date), and `range`. Dates cannot be in the future and ranges cannot exceed `AI_MAX_ANALYSIS_RANGE_DAYS`.

The response separates `analysis` from `interpretation`. `analysis` contains the range, count/average/high/low, daily points, time-slot summaries, completeness, trend, previous-period comparison, and limitations. Missing readings stay missing and are never synthesized.

### Report summary

```http
GET /api/ai/report-summary?type=daily&date=2026-11-28
GET /api/ai/report-summary?type=month-to-date&date=2026-11-28
GET /api/ai/report-summary?type=monthly&date=2026-11-28
```

The `report` property is produced by the same service as `/api/reports/*`; `interpretation` explains those values. `monthly` means the complete previous calendar month. Empty reports retain `null` statistics and an explanation that data is unavailable.

### Nutrition and lifestyle

```http
POST /api/ai/nutrition
Content-Type: application/json

{"question":"What makes a generally balanced meal?"}
```

```http
POST /api/ai/lifestyle
Content-Type: application/json

{"question":"How can I build a consistent sleep routine?"}
```

Questions are trimmed, required, and limited by `AI_MAX_INPUT_LENGTH`. Responses include a normalized `response` object and context disclosure. `isMock: true` means the output is simulated. Nutrition does not claim a verified nutrition database or provide personal meal prescriptions. Lifestyle guidance is gradual and nonjudgmental; it does not prescribe individualized exercise or treatment.

## Safety and security

- Authentication and database-backed JWT revocation protect all personal endpoints.
- SQL is parameterized and every context/report query is restricted by the authenticated user ID.
- Conversation retrieval, rename, send, and deletion include ownership checks.
- Deterministic rules take precedence for immediate-danger language, medication changes, prompt injection, starvation/extreme diets, food-as-cure requests, and dangerous exercise.
- Safety-precedence requests do not retrieve personal glucose context or call the provider.
- Provider output is inspected and unsafe medication directions are replaced by a fixed fallback.
- Inputs, context records, history, prompt length, date ranges, provider duration, request rate, and daily use are bounded.
- AI logs contain event metadata, not prompts, responses, tokens, passwords, or API keys.
- The AI has no SQL, shell, code-execution, browsing, or arbitrary-tool capability.

The deterministic safety templates are engineering safeguards, not clinically reviewed triage protocols. Keyword classification has false-positive and false-negative risk. A qualified clinical reviewer must approve wording and escalation behavior before public launch.

## Limits and cost controls

`AI_RATE_LIMIT_MAX_REQUESTS` applies per authenticated user within `AI_RATE_LIMIT_WINDOW_MS` to provider-like requests across chat, analyzer, report summary, nutrition, and lifestyle. The limiter is process-local; a shared store is required before horizontally scaling the backend. `AI_MAX_DAILY_REQUESTS_PER_USER` is enforced durably with PostgreSQL usage events. Blocked, failed, and timed-out requests are recorded with outcomes. Mock calls have no external AI cost.

## Privacy and retention

- Only the minimum relevant glucose summary is passed to a feature.
- Nutrition uses no stored glucose data.
- Chat messages and conversations are stored until the user deletes the conversation or the user account is deleted.
- Conversation deletion cascades to its messages; account deletion cascades to conversations, messages, and usage events.
- Usage events retain feature/provider/outcome/timestamp metadata and contain no prompt or response content.
- No external provider receives data while `AI_PROVIDER=mock`.

Before public use, define a retention schedule, deletion/export process, privacy notice, lawful basis/consent approach, incident response, and vendor/data-processing terms. These controls do not establish compliance with HIPAA, GDPR, or any other regulation.

## Frontend integration

The React client adds protected routes for Health chat, AI analyzer, Nutrition guide, and Lifestyle coach. Reports retain their deterministic statistics and add an explicit “Explain this verified report” action. Shared UI components display safety language, loading/errors, provider metadata, and a prominent **Simulated AI** badge. Charts use only backend-returned data.

## Configuration

| Variable | Meaning |
| --- | --- |
| `AI_ENABLED` | Enables AI routes |
| `AI_PROVIDER` | `mock` today; `openai` remains a non-calling placeholder |
| `AI_MODEL` | Reserved backend-only provider model name |
| `AI_API_KEY` | Reserved backend-only secret; leave empty for mock |
| `AI_REQUEST_TIMEOUT_MS` | Provider timeout |
| `AI_MAX_INPUT_LENGTH` | Maximum user question/message length |
| `AI_RATE_LIMIT_WINDOW_MS` | Process-local rate-limit window |
| `AI_RATE_LIMIT_MAX_REQUESTS` | Requests per user per window |
| `AI_MAX_CONTEXT_RECORDS` | Maximum context readings |
| `AI_MAX_DAILY_REQUESTS_PER_USER` | Durable daily quota |
| `AI_CHAT_MAX_HISTORY_MESSAGES` | Bounded chat history |
| `AI_CHAT_MAX_PROMPT_LENGTH` | Bounded assembled prompt |
| `AI_CHAT_CONTEXT_DAYS` | Chat context lookback |
| `AI_MAX_ANALYSIS_RANGE_DAYS` | Analyzer custom-range maximum |

Do not put provider secrets in `Sweety-Client/.env` or any `VITE_*` variable. Browser variables are public.

## Future OpenAI integration

The current OpenAI class is deliberately non-calling. A future implementation belongs behind the existing `AiProvider.generate()` contract and must preserve timeouts, normalized errors, safety checks, data minimization, and mock tests. Before enabling it, complete vendor privacy/security review, define allowed models and retention, add structured cost metrics, perform prompt/response red-team testing, and obtain clinical/legal approval. No frontend rewrite should be necessary.

## Manual verification

1. Start PostgreSQL, apply migrations, seed, and run the backend.
2. Run the client with `VITE_API_BASE_URL=http://localhost:3000/api`.
3. Sign in with a test account and record known readings.
4. Open each AI navigation item and verify the **Simulated AI** and safety disclosures.
5. Analyze daily, weekly, monthly, recent, custom-range, and empty periods; compare returned numbers with Reports/readings.
6. Generate all three report explanations and confirm the original report remains unchanged.
7. Ask safe nutrition/lifestyle questions, then test a starvation or dangerous-exercise request and confirm a fixed restricted response.
8. Create, rename, revisit, message, and delete a chat conversation.
9. Sign in as a second user and verify the first user's readings and conversations never appear.
10. Test an expired/revoked token, malformed dates, empty inputs, and oversized inputs.

Automated verification uses only the deterministic mock provider:

```bash
cd Sweety-Server && npm test
cd ../Sweety-Client && npm run typecheck && npm run lint && npm test && npm run build
```

## Known limitations

- No real OpenAI calls are implemented.
- Mock wording is deterministic and is not genuine clinical analysis.
- Safety rules and templates are not clinically validated.
- In-process short-window rate limiting is not sufficient for multiple backend instances.
- No user-facing data export, formal retention automation, content moderation operations console, or production observability stack exists.
- Analyzer statistics reflect only recorded values and cannot establish cause.

