const app = require('./app');
const env = require('./config/env');
const {
  checkDatabaseConnection,
  closeDatabase,
} = require('./config/database');

let server;

const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down`);

  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }

  await closeDatabase();
};

const startServer = async () => {
  await checkDatabaseConnection();
  console.log('PostgreSQL connection established');

  server = app.listen(env.port, () => {
    console.log(`Sweety API listening on port ${env.port}`);
  });

  return server;
};

if (require.main === module) {
  startServer().catch(async (error) => {
    console.error('Failed to start Sweety API', error);
    await closeDatabase();
    process.exitCode = 1;
  });

  process.on('SIGINT', () => {
    shutdown('SIGINT').catch((error) => {
      console.error('Failed to shut down cleanly', error);
      process.exitCode = 1;
    });
  });

  process.on('SIGTERM', () => {
    shutdown('SIGTERM').catch((error) => {
      console.error('Failed to shut down cleanly', error);
      process.exitCode = 1;
    });
  });
}

module.exports = { startServer, shutdown };
