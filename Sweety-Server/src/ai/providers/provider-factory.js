const env = require('../../config/env');
const MockAiProvider = require('./mock-ai-provider');
const OpenAiProvider = require('./openai-provider');

const createAiProvider = (configuration = env.ai) => {
  if (configuration.provider === 'mock') {
    return new MockAiProvider();
  }

  return new OpenAiProvider({
    apiKey: configuration.apiKey,
    model: configuration.model,
  });
};

module.exports = { createAiProvider };
