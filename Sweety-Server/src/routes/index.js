const express = require('express');
const authRouter = require('./auth.routes');
const readingRouter = require('./reading.routes');
const reportRouter = require('./report.routes');
const healthController = require('../controllers/health.controller');
const aiRouter = require('../ai/routes/ai.routes');

const router = express.Router();

router.get('/health', healthController.get);
router.use('/ai', aiRouter);
router.use('/auth', authRouter);
router.use('/readings', readingRouter);
router.use('/reports', reportRouter);

module.exports = router;
