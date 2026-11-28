const AiProvider = require('./ai-provider');
const AppError = require('../../utils/app-error');

class OpenAiProvider extends AiProvider {
  constructor({ apiKey, model }) {
    super({ id: 'openai', isMock: false });
    this.configured = Boolean(apiKey && model);
  }

  async generate() {
    throw new AppError(
      503,
      'AI_PROVIDER_UNAVAILABLE',
      this.configured
        ? 'The configured AI provider is not implemented in this release'
        : 'The configured AI provider is unavailable',
    );
  }
}

module.exports = OpenAiProvider;
