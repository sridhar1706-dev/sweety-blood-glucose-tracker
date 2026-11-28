const allowedMetadata = new Set([
  'event',
  'feature',
  'provider',
  'requestId',
  'safetyStatus',
  'outcome',
  'durationMs',
]);

const write = (level, metadata) => {
  const safeMetadata = Object.fromEntries(
    Object.entries(metadata).filter(([key]) => allowedMetadata.has(key)),
  );

  // AI input, conversation content, context, credentials and user identifiers are excluded.
  console[level](JSON.stringify({ scope: 'ai', ...safeMetadata }));
};

module.exports = {
  info: (metadata) => write('info', metadata),
  error: (metadata) => write('error', metadata),
};
