const express = require('express');
const authRouter = require('./auth.routes');
const readingRouter = require('./reading.routes');

const router = express.Router();

router.use('/auth', authRouter);
router.use('/readings', readingRouter);

module.exports = router;
