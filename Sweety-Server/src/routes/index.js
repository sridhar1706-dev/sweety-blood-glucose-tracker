const express = require('express');
const authRouter = require('./auth.routes');
const readingRouter = require('./reading.routes');
const reportRouter = require('./report.routes');
const healthController = require('../controllers/health.controller');

const router = express.Router();

router.get('/health', healthController.get);
router.use('/auth', authRouter);
router.use('/readings', readingRouter);
router.use('/reports', reportRouter);

module.exports = router;
