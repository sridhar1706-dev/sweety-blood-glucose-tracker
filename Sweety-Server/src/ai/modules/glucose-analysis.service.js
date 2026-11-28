const env = require('../../config/env');
const { pool } = require('../../config/database');
const AppError = require('../../utils/app-error');

const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];
const toIsoDate = (date) => date.toISOString().slice(0, 10);
const addDays = (value, days) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return toIsoDate(date);
};
const daysInclusive = (startDate, endDate) =>
  Math.round(
    (new Date(`${endDate}T00:00:00.000Z`) - new Date(`${startDate}T00:00:00.000Z`))
      / 86400000,
  ) + 1;

const resolvePeriod = ({ period, date, dateFrom, dateTo }) => {
  const reference = date || toIsoDate(new Date());
  let startDate;
  let endDate;

  if (period === 'daily') {
    startDate = reference;
    endDate = reference;
  } else if (period === 'weekly') {
    startDate = addDays(reference, -6);
    endDate = reference;
  } else if (period === 'monthly') {
    startDate = `${reference.slice(0, 7)}-01`;
    endDate = reference;
  } else if (period === 'recent') {
    startDate = addDays(reference, -13);
    endDate = reference;
  } else {
    startDate = dateFrom;
    endDate = dateTo;
  }

  const dayCount = daysInclusive(startDate, endDate);
  if (dayCount < 1 || dayCount > env.ai.maxAnalysisRangeDays) {
    throw new AppError(
      400,
      'AI_ANALYSIS_RANGE_INVALID',
      `Analysis range must contain between 1 and ${env.ai.maxAnalysisRangeDays} days`,
    );
  }

  return { startDate, endDate, dayCount };
};

const summarize = (readings) => {
  if (readings.length === 0) {
    return { count: 0, average: null, highest: null, lowest: null };
  }
  const values = readings.map(({ glucose_value: value }) => value);
  return {
    count: values.length,
    average: Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10,
    highest: Math.max(...values),
    lowest: Math.min(...values),
  };
};

const groupReadings = (readings, key) => {
  const groups = new Map();
  for (const reading of readings) {
    const value = reading[key];
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(reading);
  }
  return groups;
};

const calculateAnalysis = ({ readings, period, range }) => {
  const summary = summarize(readings);
  const dailyGroups = groupReadings(readings, 'reading_date');
  const slotGroups = groupReadings(readings, 'time_slot');
  const daily = [...dailyGroups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, values]) => ({ date, ...summarize(values) }));
  const timeSlots = TIME_SLOTS.map((timeSlot) => ({
    timeSlot,
    ...summarize(slotGroups.get(timeSlot) || []),
  }));
  const firstDailyAverage = daily[0]?.average ?? null;
  const lastDailyAverage = daily.at(-1)?.average ?? null;
  const averageChange = daily.length >= 2
    ? Math.round((lastDailyAverage - firstDailyAverage) * 10) / 10
    : null;
  const trackedDays = daily.length;
  const possibleReadings = range.dayCount * TIME_SLOTS.length;

  return {
    period,
    range,
    summary,
    daily,
    timeSlots,
    tracking: {
      trackedDays,
      totalDays: range.dayCount,
      possibleReadings,
      completenessPercent: possibleReadings === 0
        ? 0
        : Math.round((summary.count / possibleReadings) * 1000) / 10,
      availability: summary.count === 0
        ? 'none'
        : summary.count < 4
          ? 'limited'
          : 'available',
    },
    trend: {
      comparableDays: daily.length,
      firstDailyAverage,
      lastDailyAverage,
      averageChange,
      direction: averageChange === null
        ? 'insufficient-data'
        : averageChange > 0
          ? 'higher-later'
          : averageChange < 0
            ? 'lower-later'
            : 'unchanged',
    },
  };
};

const getReadings = async ({ userId, startDate, endDate }) => {
  const result = await pool.query(
    `SELECT reading_date, time_slot, glucose_value
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date ASC,
       CASE time_slot
         WHEN 'Morning (fasting)' THEN 1
         WHEN 'After breakfast' THEN 2
         WHEN 'After lunch' THEN 3
         WHEN 'After dinner' THEN 4
       END ASC`,
    [userId, startDate, endDate],
  );
  return result.rows;
};

const analyzeGlucose = async ({ userId, period, date, dateFrom, dateTo }) => {
  const range = resolvePeriod({ period, date, dateFrom, dateTo });
  const previousEnd = addDays(range.startDate, -1);
  const previousStart = addDays(previousEnd, -(range.dayCount - 1));
  const [readings, previousReadings] = await Promise.all([
    getReadings({ userId, startDate: range.startDate, endDate: range.endDate }),
    getReadings({ userId, startDate: previousStart, endDate: previousEnd }),
  ]);
  const analysis = calculateAnalysis({ readings, period, range });
  const previousSummary = summarize(previousReadings);

  return {
    ...analysis,
    comparison: {
      previousRange: { startDate: previousStart, endDate: previousEnd },
      previousSummary,
      averageDifference: analysis.summary.average !== null && previousSummary.average !== null
        ? Math.round((analysis.summary.average - previousSummary.average) * 10) / 10
        : null,
    },
    limitations: [
      'Statistics describe only recorded readings in the selected period.',
      'Missing readings are treated as missing data, not as a health outcome.',
      'Observed changes do not establish a medical cause or diagnosis.',
    ],
  };
};

module.exports = {
  analyzeGlucose,
  calculateAnalysis,
  resolvePeriod,
  TIME_SLOTS,
};
