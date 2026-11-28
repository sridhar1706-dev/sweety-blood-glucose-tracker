const express = require('express');

const reportController = require('../controllers/report.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const { reportDateSchema } = require('../validation/report.validation');

const router = express.Router();

router.use(authenticate);
router.get(
  '/daily',
  validate(reportDateSchema, 'query'),
  reportController.daily,
);
router.get(
  '/month-to-date',
  validate(reportDateSchema, 'query'),
  reportController.monthToDate,
);
router.get(
  '/monthly',
  validate(reportDateSchema, 'query'),
  reportController.monthly,
);

module.exports = router;
