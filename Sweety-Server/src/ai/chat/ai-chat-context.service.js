const env = require('../../config/env');
const contextService = require('../services/ai-context.service');

const personalContextPatterns = [
  /\b(my|mine)\b.{0,40}\b(glucose|blood sugar|reading|readings|history|report|average|highest|lowest|trend)\b/i,
  /\b(glucose|blood sugar|reading|readings|history|report)\b.{0,40}\b(my|mine)\b/i,
  /\b(recorded|stored|recent)\b.{0,30}\b(reading|readings|glucose|blood sugar)\b/i,
];

const isoDateDaysAgo = (days) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

const summarizeReadings = (readings) => {
  if (readings.length === 0) {
    return {
      readingCount: 0,
      average: null,
      highest: null,
      lowest: null,
      recentReadings: [],
    };
  }

  const values = readings.map(({ glucose_value: value }) => value);
  const total = values.reduce((sum, value) => sum + value, 0);

  return {
    readingCount: readings.length,
    average: Math.round((total / readings.length) * 10) / 10,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    recentReadings: readings.slice(0, 8),
  };
};

const createAiChatContextService = ({ context = contextService } = {}) => ({
  isPersonalContextRelevant(input) {
    return personalContextPatterns.some((pattern) => pattern.test(input));
  },

  async build({ userId, input }) {
    if (!this.isPersonalContextRelevant(input)) {
      return {
        used: false,
        available: true,
        source: 'none',
        reason: 'personal-glucose-context-not-relevant',
      };
    }

    const dateTo = new Date().toISOString().slice(0, 10);
    const dateFrom = isoDateDaysAgo(env.ai.chatContextDays - 1);

    try {
      const authorized = await context.getUserContext({ userId, dateFrom, dateTo });
      return {
        used: true,
        available: true,
        source: 'authorized-stored-readings',
        dateRange: { dateFrom, dateTo },
        truncated: authorized.truncated,
        ...summarizeReadings(authorized.readings),
      };
    } catch (_error) {
      return {
        used: false,
        available: false,
        source: 'unavailable',
        reason: 'context-retrieval-failed',
      };
    }
  },
});

module.exports = { createAiChatContextService };
