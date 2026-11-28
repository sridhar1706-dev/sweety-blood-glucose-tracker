const app = require('./app');
const env = require('./config/env');

const server = app.listen(env.port, () => {
  console.log(`Sweety API listening on port ${env.port}`);
});

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down`);
  server.close((error) => {
    if (error) {
      console.error('Failed to close HTTP server', error);
      process.exitCode = 1;
    }
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

module.exports = server;
