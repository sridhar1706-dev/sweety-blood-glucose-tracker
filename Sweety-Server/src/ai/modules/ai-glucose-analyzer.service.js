const { createAiOrchestrator } = require('../services/ai-orchestrator.service');
const { analyzeGlucose } = require('./glucose-analysis.service');

const createAiGlucoseAnalyzerService = ({
  orchestrator = createAiOrchestrator(),
  analytics = { analyzeGlucose },
} = {}) => ({
  async analyze(input) {
    const analysis = await analytics.analyzeGlucose(input);
    const interpretation = await orchestrator.execute({
      userId: input.userId,
      feature: 'glucose-analyzer',
      input: 'Explain the verified glucose analysis using only the supplied calculated data.',
      contextOverride: { kind: 'verified-glucose-analysis', analysis },
    });

    return { analysis, interpretation };
  },
});

module.exports = { createAiGlucoseAnalyzerService };
