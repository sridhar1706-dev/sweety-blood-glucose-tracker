const AiProvider = require('./ai-provider');

const featureLabels = {
  'health-chat': 'health chat',
  'glucose-analyzer': 'glucose pattern review',
  'report-summary': 'report summary',
  'nutrition-guide': 'nutrition information',
  'lifestyle-coach': 'lifestyle coaching',
  'safety-escalation': 'safety support',
};

class MockAiProvider extends AiProvider {
  constructor({ scenario = 'success', delayMs = 0 } = {}) {
    super({ id: 'mock', isMock: true });
    this.scenario = scenario;
    this.delayMs = delayMs;
  }

  async generate({ feature, context, signal }) {
    if (this.delayMs > 0) {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, this.delayMs);
        signal?.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new Error('Mock provider request was aborted'));
        }, { once: true });
      });
    }

    if (this.scenario === 'failure') {
      throw new Error('Simulated provider failure');
    }

    if (this.scenario === 'unsafe-output') {
      return {
        content: 'You should change your medication dose immediately.',
        model: 'mock-unsafe-test',
      };
    }

    const readingCount = context?.readings?.length || 0;
    const label = featureLabels[feature] || 'AI foundation';

    return {
      content: `Simulated ${label} response. I reviewed ${readingCount} authorized reading${readingCount === 1 ? '' : 's'}. This mock output is informational only and is not medical advice or a diagnosis.`,
      model: 'deterministic-mock-v1',
    };
  }
}

module.exports = MockAiProvider;
