const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const env = require('./config/env');
const apiRouter = require('./routes');
const notFound = require('./middleware/not-found');
const errorHandler = require('./middleware/error-handler');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigins,
    credentials: true,
  }),
);
app.use(express.json({ limit: '100kb' }));

app.use('/api', apiRouter);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
