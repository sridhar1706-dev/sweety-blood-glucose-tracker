const { pool } = require('../../config/database');
const AppError = require('../../utils/app-error');

const conversationNotFound = () =>
  new AppError(404, 'AI_CONVERSATION_NOT_FOUND', 'Conversation was not found');

const createConversation = async ({ userId, title, feature }) => {
  const result = await pool.query(
    `INSERT INTO ai_conversations (user_id, title, feature)
     VALUES ($1, $2, $3)
     RETURNING id, title, feature, created_at, updated_at`,
    [userId, title, feature],
  );

  return result.rows[0];
};

const assertConversationOwnership = async ({ userId, conversationId }) => {
  const result = await pool.query(
    'SELECT feature FROM ai_conversations WHERE id = $1 AND user_id = $2',
    [conversationId, userId],
  );

  if (result.rowCount === 0) throw conversationNotFound();
  return result.rows[0];
};

const listConversations = async ({ userId }) => {
  const result = await pool.query(
    `SELECT id, title, feature, created_at, updated_at
     FROM ai_conversations
     WHERE user_id = $1
     ORDER BY updated_at DESC
     LIMIT 100`,
    [userId],
  );

  return result.rows;
};

const getConversation = async ({ userId, conversationId, client = pool }) => {
  const conversationResult = await client.query(
    `SELECT id, title, feature, created_at, updated_at
     FROM ai_conversations
     WHERE id = $1 AND user_id = $2`,
    [conversationId, userId],
  );

  if (conversationResult.rowCount === 0) throw conversationNotFound();

  const messagesResult = await client.query(
    `SELECT id, role, content, provider, is_mock, safety_status, created_at
     FROM ai_messages
     WHERE conversation_id = $1
     ORDER BY created_at ASC, id ASC`,
    [conversationId],
  );

  return {
    ...conversationResult.rows[0],
    messages: messagesResult.rows,
  };
};

const addExchange = async ({
  userId,
  conversationId,
  userContent,
  assistantContent,
  provider,
  isMock,
  safetyStatus,
}) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const owner = await client.query(
      `SELECT 1 FROM ai_conversations
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [conversationId, userId],
    );

    if (owner.rowCount === 0) throw conversationNotFound();

    await client.query(
      `INSERT INTO ai_messages
         (conversation_id, role, content, safety_status)
       VALUES ($1, 'user', $2, $3)`,
      [conversationId, userContent, safetyStatus],
    );
    await client.query(
      `INSERT INTO ai_messages
         (conversation_id, role, content, provider, is_mock, safety_status)
       VALUES ($1, 'assistant', $2, $3, $4, $5)`,
      [conversationId, assistantContent, provider, isMock, safetyStatus],
    );
    await client.query(
      'UPDATE ai_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [conversationId],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

const deleteConversation = async ({ userId, conversationId }) => {
  const result = await pool.query(
    `DELETE FROM ai_conversations
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [conversationId, userId],
  );

  if (result.rowCount === 0) throw conversationNotFound();
};

module.exports = {
  addExchange,
  assertConversationOwnership,
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
};
