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

const createChatConversation = ({ userId, title = 'New health chat' }) =>
  createConversation({ userId, title, feature: 'health-chat' });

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

const listChatConversations = async ({ userId, page, limit }) => {
  const offset = (page - 1) * limit;
  const [countResult, conversationsResult] = await Promise.all([
    pool.query(
      `SELECT count(*) FROM ai_conversations
       WHERE user_id = $1 AND feature = 'health-chat'`,
      [userId],
    ),
    pool.query(
      `SELECT
         conversations.id,
         conversations.title,
         conversations.created_at,
         conversations.updated_at,
         count(messages.id)::integer AS message_count
       FROM ai_conversations AS conversations
       LEFT JOIN ai_messages AS messages
         ON messages.conversation_id = conversations.id
       WHERE conversations.user_id = $1
         AND conversations.feature = 'health-chat'
       GROUP BY conversations.id
       ORDER BY conversations.updated_at DESC, conversations.id DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset],
    ),
  ]);
  const total = Number(countResult.rows[0].count);

  return {
    conversations: conversationsResult.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const listChatMessages = async ({ userId, conversationId, page, limit }) => {
  await assertConversationOwnership({ userId, conversationId });
  const offset = (page - 1) * limit;
  const [countResult, messagesResult] = await Promise.all([
    pool.query(
      'SELECT count(*) FROM ai_messages WHERE conversation_id = $1',
      [conversationId],
    ),
    pool.query(
      `SELECT
         id, role, content, provider, is_mock, safety_status,
         request_id, prompt_version, created_at
       FROM ai_messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC, id ASC
       LIMIT $2 OFFSET $3`,
      [conversationId, limit, offset],
    ),
  ]);
  const total = Number(countResult.rows[0].count);

  return {
    messages: messagesResult.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getChatConversation = async ({ userId, conversationId, page, limit }) => {
  const conversationResult = await pool.query(
    `SELECT id, title, created_at, updated_at
     FROM ai_conversations
     WHERE id = $1 AND user_id = $2 AND feature = 'health-chat'`,
    [conversationId, userId],
  );

  if (conversationResult.rowCount === 0) throw conversationNotFound();
  const messageResult = await listChatMessages({
    userId,
    conversationId,
    page,
    limit,
  });

  return { ...conversationResult.rows[0], ...messageResult };
};

const getRecentMessages = async ({ userId, conversationId, limit }) => {
  const result = await pool.query(
    `SELECT messages.role, messages.content
     FROM ai_messages AS messages
     JOIN ai_conversations AS conversations
       ON conversations.id = messages.conversation_id
     WHERE messages.conversation_id = $1
       AND conversations.user_id = $2
       AND conversations.feature = 'health-chat'
     ORDER BY messages.created_at DESC, messages.id DESC
     LIMIT $3`,
    [conversationId, userId, limit],
  );

  return result.rows.reverse();
};

const getExchangeByRequestId = async ({ userId, conversationId, requestId }) => {
  if (!requestId) return null;
  const result = await pool.query(
    `SELECT
       messages.id, messages.role, messages.content, messages.provider,
       messages.is_mock, messages.safety_status, messages.request_id,
       messages.prompt_version, messages.created_at
     FROM ai_messages AS messages
     JOIN ai_conversations AS conversations
       ON conversations.id = messages.conversation_id
     WHERE messages.conversation_id = $1
       AND conversations.user_id = $2
       AND messages.request_id = $3
     ORDER BY CASE messages.role WHEN 'user' THEN 1 ELSE 2 END`,
    [conversationId, userId, requestId],
  );

  if (result.rowCount !== 2) return null;
  return { userMessage: result.rows[0], assistantMessage: result.rows[1] };
};

const renameChatConversation = async ({ userId, conversationId, title }) => {
  const result = await pool.query(
    `UPDATE ai_conversations SET title = $3
     WHERE id = $1 AND user_id = $2 AND feature = 'health-chat'
     RETURNING id, title, created_at, updated_at`,
    [conversationId, userId, title],
  );

  if (result.rowCount === 0) throw conversationNotFound();
  return result.rows[0];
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
  requestId = null,
  promptVersion = null,
}) => {
  const client = await pool.connect();
  let committed = false;

  try {
    await client.query('BEGIN');
    const owner = await client.query(
      `SELECT 1 FROM ai_conversations
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [conversationId, userId],
    );

    if (owner.rowCount === 0) throw conversationNotFound();

    const userMessage = await client.query(
      `INSERT INTO ai_messages
         (conversation_id, role, content, safety_status, request_id)
       VALUES ($1, 'user', $2, $3, $4)
       RETURNING
         id, role, content, provider, is_mock, safety_status,
         request_id, prompt_version, created_at`,
      [conversationId, userContent, safetyStatus, requestId],
    );
    const assistantMessage = await client.query(
      `INSERT INTO ai_messages
         (conversation_id, role, content, provider, is_mock, safety_status,
          request_id, prompt_version)
       VALUES ($1, 'assistant', $2, $3, $4, $5, $6, $7)
       RETURNING
         id, role, content, provider, is_mock, safety_status,
         request_id, prompt_version, created_at`,
      [
        conversationId,
        assistantContent,
        provider,
        isMock,
        safetyStatus,
        requestId,
        promptVersion,
      ],
    );
    await client.query(
      'UPDATE ai_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [conversationId],
    );
    await client.query('COMMIT');
    committed = true;
    return {
      userMessage: userMessage.rows[0],
      assistantMessage: assistantMessage.rows[0],
      replayed: false,
    };
  } catch (error) {
    if (!committed) await client.query('ROLLBACK');

    if (
      requestId &&
      error.code === '23505' &&
      error.constraint === 'ai_messages_conversation_role_request_unique'
    ) {
      const existing = await getExchangeByRequestId({
        userId,
        conversationId,
        requestId,
      });
      if (existing) return { ...existing, replayed: true };
    }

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
  createChatConversation,
  createConversation,
  deleteConversation,
  getChatConversation,
  getConversation,
  getExchangeByRequestId,
  getRecentMessages,
  listChatConversations,
  listChatMessages,
  listConversations,
  renameChatConversation,
};
