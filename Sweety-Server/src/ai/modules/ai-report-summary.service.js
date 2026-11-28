const reportService = require('../../services/report.service');
const AppError = require('../../utils/app-error');
const { createAiOrchestrator } = require('../services/ai-orchestrator.service');

const reportLoaders = {
  daily: reportService.getDailyReport,
  'month-to-date': reportService.getMonthToDateReport,
  monthly: reportService.getMonthlyReport,
};

const createAiReportSummaryService = ({
  orchestrator = createAiOrchestrator(),
  loaders = reportLoaders,
} = {}) => ({
  async summarize({ userId, type, date }) {
    const loadReport = loaders[type];
    if (!loadReport) {
      throw new AppError(400, 'INVALID_REPORT_TYPE', 'Report type is invalid');
    }

    const report = await loadReport({ userId, date });
    const interpretation = await orchestrator.execute({
      userId,
      feature: 'report-summary',
      input: 'Explain this verified report in plain language without changing or recalculating its values.',
      contextOverride: { kind: 'verified-report', reportType: type, report },
    });

    return { reportType: type, report, interpretation };
  },
});

module.exports = { createAiReportSummaryService };
