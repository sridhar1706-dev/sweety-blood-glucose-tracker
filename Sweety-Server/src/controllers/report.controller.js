const reportService = require('../services/report.service');

const daily = async (req, res, next) => {
  try {
    const report = await reportService.getDailyReport({
      userId: req.auth.user.id,
      date: req.validatedQuery.date,
    });

    res.status(200).json({ data: report });
  } catch (error) {
    next(error);
  }
};

const monthToDate = async (req, res, next) => {
  try {
    const report = await reportService.getMonthToDateReport({
      userId: req.auth.user.id,
      date: req.validatedQuery.date,
    });

    res.status(200).json({ data: report });
  } catch (error) {
    next(error);
  }
};

const monthly = async (req, res, next) => {
  try {
    const report = await reportService.getMonthlyReport({
      userId: req.auth.user.id,
      date: req.validatedQuery.date,
    });

    res.status(200).json({ data: report });
  } catch (error) {
    next(error);
  }
};

module.exports = { daily, monthly, monthToDate };
