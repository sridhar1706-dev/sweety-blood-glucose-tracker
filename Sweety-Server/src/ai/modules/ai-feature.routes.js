const express = require('express');

const validate = require('../../middleware/validate');
const controller = require('./ai-feature.controller');
const {
  analyzerQuerySchema,
  educationQuestionSchema,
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
  router.post(
    '/nutrition',
    rateLimit,
    validate(educationQuestionSchema),
    controller.answerNutritionQuestion,
  );
  router.post(
    '/lifestyle',
    rateLimit,
    validate(educationQuestionSchema),
    controller.answerLifestyleQuestion,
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
