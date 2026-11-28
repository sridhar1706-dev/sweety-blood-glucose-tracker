CREATE TABLE ai_conversations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(120) NOT NULL,
  feature VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ai_conversations_title_length CHECK (
    char_length(btrim(title)) BETWEEN 1 AND 120
  ),
  CONSTRAINT ai_conversations_feature_not_empty CHECK (
    char_length(btrim(feature)) BETWEEN 1 AND 50
  )
);

CREATE TABLE ai_messages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  conversation_id BIGINT NOT NULL
    REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL,
  content TEXT NOT NULL,
  provider VARCHAR(30),
  is_mock BOOLEAN NOT NULL DEFAULT false,
  safety_status VARCHAR(30) NOT NULL DEFAULT 'safe',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ai_messages_role_supported CHECK (role IN ('user', 'assistant')),
  CONSTRAINT ai_messages_content_length CHECK (
    char_length(content) BETWEEN 1 AND 20000
  ),
  CONSTRAINT ai_messages_safety_status_supported CHECK (
    safety_status IN ('safe', 'restricted', 'escalated', 'fallback')
  )
);

CREATE TABLE ai_usage_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feature VARCHAR(50) NOT NULL,
  provider VARCHAR(30) NOT NULL,
  outcome VARCHAR(30) NOT NULL DEFAULT 'started',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ai_usage_feature_not_empty CHECK (char_length(btrim(feature)) > 0),
  CONSTRAINT ai_usage_provider_not_empty CHECK (char_length(btrim(provider)) > 0),
  CONSTRAINT ai_usage_outcome_supported CHECK (
    outcome IN ('started', 'completed', 'blocked', 'failed', 'timed_out')
  )
);

CREATE INDEX ai_conversations_user_updated_idx
  ON ai_conversations (user_id, updated_at DESC);
CREATE INDEX ai_messages_conversation_created_idx
  ON ai_messages (conversation_id, created_at ASC);
CREATE INDEX ai_usage_user_created_idx
  ON ai_usage_events (user_id, created_at DESC);

CREATE TRIGGER ai_conversations_set_updated_at
BEFORE UPDATE ON ai_conversations
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
