const express = require('express');

const readingController = require('../controllers/reading.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const { createReadingSchema } = require('../validation/reading.validation');

const router = express.Router();

router.use(authenticate);
router.post('/', validate(createReadingSchema), readingController.create);

module.exports = router;
