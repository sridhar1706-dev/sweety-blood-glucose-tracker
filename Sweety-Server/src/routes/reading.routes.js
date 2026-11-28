const express = require('express');

const readingController = require('../controllers/reading.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const {
  createReadingSchema,
  listReadingsSchema,
  readingIdSchema,
  updateReadingSchema,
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
router.put(
  '/:id',
  validate(readingIdSchema, 'params'),
  validate(updateReadingSchema),
  readingController.update,
);
router.delete(
  '/:id',
  validate(readingIdSchema, 'params'),
  readingController.remove,
);

module.exports = router;
