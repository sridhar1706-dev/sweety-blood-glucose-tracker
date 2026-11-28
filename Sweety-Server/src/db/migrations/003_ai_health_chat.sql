ALTER TABLE ai_messages
  ADD COLUMN request_id UUID,
  ADD COLUMN prompt_version VARCHAR(50),
  ADD CONSTRAINT ai_messages_prompt_version_length CHECK (
    prompt_version IS NULL OR char_length(btrim(prompt_version)) BETWEEN 1 AND 50
  );

CREATE UNIQUE INDEX ai_messages_conversation_role_request_unique
  ON ai_messages (conversation_id, role, request_id)
  WHERE request_id IS NOT NULL;
