const { createAiGlucoseAnalyzerService } = require('./ai-glucose-analyzer.service');

const analyzerService = createAiGlucoseAnalyzerService();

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

module.exports = { analyzeGlucose };
