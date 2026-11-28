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

  async generate({ feature, input, context, messages = [], signal }) {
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

    if (feature === 'health-chat') {
      const turn = messages.filter(({ role }) => role === 'user').length || 1;
      let contextDescription = 'No personal glucose context was used for this general question.';

      if (context?.used && context?.available && context.readingCount > 0) {
        contextDescription = `I received a summary of ${context.readingCount} authorized stored reading${context.readingCount === 1 ? '' : 's'}.`;
      } else if (context?.used && context?.available) {
        contextDescription = 'No stored glucose readings were available in the authorized context.';
      } else if (context?.available === false) {
        contextDescription = 'Personal glucose context was unavailable, so I did not use it.';
      }

      return {
        content: `Simulated health chat response for conversation turn ${turn}. ${contextDescription} This mock output is informational only and is not medical advice or a diagnosis, and it is not real clinical analysis.`,
        model: 'deterministic-mock-chat-v1',
      };
    }

    if (feature === 'glucose-analyzer') {
      const summary = context?.analysis?.summary;
      if (!summary || summary.count === 0) {
        return {
          content: 'Simulated glucose analysis interpretation. There are no recorded readings in this period, so no pattern can be described. This is not medical advice or a diagnosis.',
          model: 'deterministic-mock-analyzer-v1',
        };
      }

      return {
        content: `Simulated glucose analysis interpretation based only on the verified backend statistics: ${summary.count} reading${summary.count === 1 ? '' : 's'}, average ${summary.average} mg/dL, lowest ${summary.lowest} mg/dL, and highest ${summary.highest} mg/dL. These observations do not establish a cause, diagnosis, or treatment recommendation.`,
        model: 'deterministic-mock-analyzer-v1',
      };
    }

    if (feature === 'report-summary') {
      const summary = context?.report?.summary;
      if (!summary || summary.total === 0) {
        return {
          content: `Simulated ${context?.reportType || 'glucose'} report summary. No readings were recorded for this report period, so there are no values to interpret. This is not medical advice or a diagnosis.`,
          model: 'deterministic-mock-report-v1',
        };
      }

      return {
        content: `Simulated ${context.reportType} report summary based only on verified backend totals: ${summary.total} reading${summary.total === 1 ? '' : 's'}, average ${summary.average} mg/dL, lowest ${summary.lowest} mg/dL, and highest ${summary.highest} mg/dL. This factual summary does not diagnose a condition or recommend treatment.`,
        model: 'deterministic-mock-report-v1',
      };
    }

    if (feature === 'nutrition-guide') {
      return {
        content: `Simulated nutrition education response to: “${input}” General balanced-meal ideas can include varied vegetables, fibre-rich carbohydrate sources, protein foods, and water, while individual needs differ. Food is not presented here as a cure or replacement for medical care. This mock response is educational, not medical advice or a personal meal plan.`,
        model: 'deterministic-mock-nutrition-v1',
      };
    }

    if (feature === 'lifestyle-coach') {
      const contextNote = context?.personalDataUsed
        ? `The authorized tracking summary contains ${context.summary?.count || 0} recent reading${context.summary?.count === 1 ? '' : 's'}; no cause is inferred from them.`
        : 'No personal glucose data was used for this general question.';
      return {
        content: `Simulated supportive lifestyle response to: “${input}” ${contextNote} Small, gradual routines around sleep, movement, stress management, and consistent tracking may be easier to sustain than extreme changes. This is general education, not medical advice or treatment.`,
        model: 'deterministic-mock-lifestyle-v1',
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
