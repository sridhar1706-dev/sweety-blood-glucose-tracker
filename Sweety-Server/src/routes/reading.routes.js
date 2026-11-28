const express = require('express');

const readingController = require('../controllers/reading.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const {
  createReadingSchema,
  listReadingsSchema,
  readingIdSchema,
} = require('../validation/reading.validation');

const router = express.Router();

router.use(authenticate);
router.post('/', validate(createReadingSchema), readingController.create);
router.get(
  '/',
  validate(listReadingsSchema, 'query'),
  readingController.list,
);
router.get(
  '/:id',
  validate(readingIdSchema, 'params'),
  readingController.getById,
);

module.exports = router;
