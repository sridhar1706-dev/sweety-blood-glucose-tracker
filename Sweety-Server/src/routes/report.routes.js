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

module.exports = router;
