const express = require('express');

const validate = require('../../middleware/validate');
const controller = require('./ai-feature.controller');
const {
  analyzerQuerySchema,
  reportSummaryQuerySchema,
} = require('./ai-feature.validation');

const createAiFeatureRouter = ({ rateLimit }) => {
  const router = express.Router();

  router.get(
    '/analyzer',
    rateLimit,
    validate(analyzerQuerySchema, 'query'),
    controller.analyzeGlucose,
  );
  router.get(
    '/report-summary',
    rateLimit,
    validate(reportSummaryQuerySchema, 'query'),
    controller.summarizeReport,
  );

  return router;
};

module.exports = { createAiFeatureRouter };
