const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isValidIsoDate = (value) => {
  if (!ISO_DATE_PATTERN.test(value)) return false;

  const year = Number(value.slice(0, 4));
  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    year >= 1000 &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const toIsoDate = (date) => date.toISOString().slice(0, 10);

const getPreviousMonthPeriod = (value) => {
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));

  return {
    startDate: toIsoDate(new Date(Date.UTC(year, month - 2, 1))),
    endDate: toIsoDate(new Date(Date.UTC(year, month - 1, 0))),
  };
};

module.exports = { getPreviousMonthPeriod, isValidIsoDate };
