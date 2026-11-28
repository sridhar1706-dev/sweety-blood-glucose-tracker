# AI Health Chat Backend

## Status and scope

Phase 2 provides an authenticated, multi-user health-chat backend on top of the Phase 1 AI foundation. It supports conversations, paginated messages, mock responses, bounded history, relevance-aware glucose context, deterministic safety precedence, safe retries, and deletion.

The provider remains deterministic and simulated. No external AI API is called and no API key or paid credit is required. Sweety is not a medical device and has not been clinically validated. Chat output is informational and does not replace professional medical care.

## Architecture

```text
authenticated chat request
  -> AI-only per-user rate limit
  -> Zod validation
  -> thin chat controller
  -> chat service
       -> ownership and health-chat feature check
       -> idempotent retry lookup
       -> deterministic safety precheck
       -> bounded recent conversation history
       -> relevance-aware, user-owned glucose context
       -> versioned structured prompt
       -> Phase 1 AI orchestrator
            -> durable daily quota
            -> safety precedence
            -> provider timeout and normalized errors
            -> provider-output safety inspection
            -> atomic user/assistant message transaction
```

Chat uses the existing provider, orchestration, context, safety, usage, logging, authentication, and error-handling components. Controllers contain no prompt or database logic.

## API endpoints

Every chat endpoint requires `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/ai/chat/conversations` | Create a health-chat conversation |
| `GET` | `/api/ai/chat/conversations?page=1&limit=20` | List owned conversations with message counts |
| `GET` | `/api/ai/chat/conversations/:conversationId?page=1&limit=20` | Get owned conversation and paginated messages |
| `GET` | `/api/ai/chat/conversations/:conversationId/messages?page=1&limit=20` | Get paginated messages |
| `POST` | `/api/ai/chat/conversations/:conversationId/messages` | Send a message and generate a response |
| `PATCH` | `/api/ai/chat/conversations/:conversationId` | Rename an owned conversation |
| `DELETE` | `/api/ai/chat/conversations/:conversationId` | Delete an owned conversation and messages |

Pagination defaults to 20 and accepts 1–50 records per page.

### Create a conversation

The title is optional and defaults to `New health chat`.

```json
{
  "title": "Questions about my routine"
}
```

```json
{
  "data": {
    "conversation": {
      "id": "12",
      "title": "Questions about my routine",
      "feature": "health-chat",
      "created_at": "2026-11-28T12:00:00.000Z",
      "updated_at": "2026-11-28T12:00:00.000Z"
    }
  }
}
```

### Send a message

`clientMessageId` is optional but strongly recommended. Generate one UUID per user submission and reuse it only when retrying that same submission.

```json
{
  "message": "What do my recent glucose readings show?",
  "clientMessageId": "6fba3a66-9795-4e40-9ad0-d90b393ca823"
}
```

The response contains the persisted exchange, provider and safety status, limited context metadata, prompt version, and replay status. It never returns the system instructions or raw context snapshot.

```json
{
  "data": {
    "exchange": {
      "conversationId": "12",
      "content": "Simulated health chat response...",
      "feature": "health-chat",
      "provider": "mock",
      "isMock": true,
      "safety": {
        "status": "safe",
        "category": "output-check-passed"
      },
      "context": {
        "used": true,
        "available": true,
        "source": "authorized-stored-readings",
        "readingCount": 4,
        "dateRange": {
          "dateFrom": "2026-10-30",
          "dateTo": "2026-11-28"
        }
      },
      "metadata": {
        "promptVersion": "health-chat-v1",
        "persisted": true,
        "replayed": false
      }
    }
  }
}
```

## Conversation and message lifecycle

- Conversations always use the server-controlled `health-chat` feature and authenticated user ID.
- List responses contain metadata and message counts, never message bodies.
- Message history is paginated and returned chronologically.
- Sending a message writes the user and assistant messages in one transaction only after a safe provider response is available.
- If the provider fails or times out, the API returns `502` or `504`, usage is recorded as failed, and neither message is stored. This avoids incomplete exchanges appearing as successful chat history.
- A successful exchange updates the conversation timestamp.
- Deleting a conversation cascades its messages.
- A UUID retry key is stored on both messages. Repeating it returns the stored exchange without creating duplicates or invoking the provider again in the normal retry path. A database uniqueness index also closes concurrent retry races.

## Context retrieval

Personal glucose context is retrieved only when the question contains a clear personal-data intent such as asking about “my readings” or recorded history. General questions such as “What is hydration?” do not query or send personal readings.

Relevant context is:

- Restricted to the authenticated user
- Restricted to the configured recent-day window
- Limited by `AI_MAX_CONTEXT_RECORDS`
- Summarized into count, average, highest, lowest, and at most eight recent records
- Marked as stored data rather than instructions

No client-supplied user ID, glucose history, or context snapshot is accepted. Empty history is represented explicitly. A context retrieval failure produces an unavailable-context marker and chat continues without personal data. Context failures and content are not logged.

## Prompt construction

The centralized prompt version is `health-chat-v1`. It uses role-separated messages, fixed safety instructions, a bounded number of recent messages, a total prompt-character limit, and a structured context object. User messages, stored history, and health context are explicitly treated as untrusted data.

The prompt is never returned by an API. The provider contract receives normalized instructions, messages, and context, allowing a future reviewed provider adapter without rewriting chat business logic.

## Safety behavior

Phase 1 safety remains authoritative. Deterministic checks run before personal context retrieval and provider invocation. Urgent language, medication-change requests, diagnosis/prescription requests, and prompt-injection attempts receive fixed safety responses. Provider output is checked again before persistence.

Safety rules and templates remain `draft-unreviewed-v1`. They require qualified clinical, safety, privacy, legal, accessibility, and localization review before public launch. They are engineering safeguards, not validated triage. No clinical glucose thresholds or treatment rules are implemented.

## Limits and configuration

Existing AI per-window and durable daily limits apply only to generated chat messages. Conversation list, retrieval, rename, and deletion remain available when generation limits are reached.

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_CHAT_MAX_HISTORY_MESSAGES` | `12` | Maximum recent messages considered for a response |
| `AI_CHAT_MAX_PROMPT_LENGTH` | `12000` | Total prompt construction character budget |
| `AI_CHAT_CONTEXT_DAYS` | `30` | Maximum recent glucose context window |

The in-memory rate limiter is per application instance. Multi-instance public deployment requires a shared limiter. The PostgreSQL daily quota is shared across instances.

## Error behavior

Chat uses the existing error envelope. Important codes include:

- `AUTHENTICATION_REQUIRED` / `INVALID_TOKEN` — `401`
- `VALIDATION_ERROR` — `400`
- `AI_CONVERSATION_NOT_FOUND` — `404`, including cross-user access
- `AI_RATE_LIMIT_EXCEEDED` / `AI_DAILY_LIMIT_EXCEEDED` — `429`
- `AI_PROVIDER_ERROR` — `502`
- `AI_PROVIDER_TIMEOUT` — `504`

Internal prompts, provider details beyond the safe provider identifier, database errors, secrets, and stack traces are not exposed.

## Manual verification

1. Run all migrations and start the backend with `AI_PROVIDER=mock`.
2. Register and log in through the existing authentication endpoints.
3. Add `Authorization: Bearer <token>` to all chat requests.
4. Create a conversation and save its ID.
5. Send a message with a new UUID as `clientMessageId`.
6. Repeat the same UUID and confirm `metadata.replayed` is `true` and only two messages exist.
7. Retrieve paginated conversations and messages.
8. Rename and delete the conversation.
9. Repeat ownership checks with a second user and expect `404`.

Run automated tests against a migrated test database with `npm test`. No API key or paid provider is used.

## Known limitations

- Mock responses are deterministic simulations, not genuine medical analysis.
- The OpenAI adapter remains intentionally unavailable.
- Context relevance uses conservative keyword-based intent detection.
- Prompt budgeting uses characters rather than provider-specific tokens.
- No streaming, attachments, rich content, conversation export, or automated retention worker is implemented.
- Safety content is not clinically reviewed or validated.
