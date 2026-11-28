const { createAiOrchestrator } = require('../services/ai-orchestrator.service');
const safetyService = require('../services/ai-safety.service');
const { analyzeGlucose } = require('./glucose-analysis.service');

const personalTrackingPattern = /\b(my|mine)\b.{0,60}\b(readings?|tracking|routine|consistency|patterns?)\b/i;

const createAiEducationService = ({
  orchestrator = createAiOrchestrator(),
  safety = safetyService,
  analytics = { analyzeGlucose },
} = {}) => ({
  async answer({ userId, feature, question }) {
    let context = {
      kind: 'general-education',
      personalDataUsed: false,
    };

    // Safety classification deliberately precedes optional personal-data retrieval.
    const classification = safety.classifyInput(question);
    if (
      feature === 'lifestyle-coach'
      && !classification.precedence
      && personalTrackingPattern.test(question)
    ) {
      const analysis = await analytics.analyzeGlucose({ userId, period: 'recent' });
      context = {
        kind: 'verified-lifestyle-tracking-context',
        personalDataUsed: true,
        summary: analysis.summary,
        tracking: analysis.tracking,
        period: analysis.period,
      };
    }

    const response = await orchestrator.execute({
      userId,
      feature,
      input: question,
      contextOverride: context,
    });

    return {
      response,
      context: {
        personalDataUsed: context.personalDataUsed,
        readingCount: context.summary?.count ?? 0,
      },
    };
  },
});

module.exports = { createAiEducationService };
