const { createAiGlucoseAnalyzerService } = require('./ai-glucose-analyzer.service');
const { createAiReportSummaryService } = require('./ai-report-summary.service');
const { createAiEducationService } = require('./ai-education.service');

const analyzerService = createAiGlucoseAnalyzerService();
const reportSummaryService = createAiReportSummaryService();
const educationService = createAiEducationService();

const analyzeGlucose = async (req, res, next) => {
  try {
    const result = await analyzerService.analyze({
      userId: req.auth.user.id,
      ...req.validatedQuery,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

const summarizeReport = async (req, res, next) => {
  try {
    const result = await reportSummaryService.summarize({
      userId: req.auth.user.id,
      ...req.validatedQuery,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

const answerEducationQuestion = (feature) => async (req, res, next) => {
  try {
    const result = await educationService.answer({
      userId: req.auth.user.id,
      feature,
      question: req.validatedBody.question,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeGlucose,
  answerLifestyleQuestion: answerEducationQuestion('lifestyle-coach'),
  answerNutritionQuestion: answerEducationQuestion('nutrition-guide'),
  summarizeReport,
};
