const app = require('./app');
const { config, assertRequiredConfig } = require('./config/env');
const { initDatabase, getActiveEngine, closeDatabase } = require('./config/db');

async function startServer() {
  assertRequiredConfig();

  try {
    await initDatabase();
    if (getActiveEngine() === 'mysql') {
      console.log(`MySQL connected -> ${config.db.host}:${config.db.port}/${config.db.name}`);
    } else {
      console.log('Local persistent SQLite database ready (all 13 tables & seed data loaded).');
    }
  } catch (err) {
    console.warn(`[WARN] Database initialization issue (${err.message}).`);
  }

  const server = app.listen(config.port, () => {
    console.log(
      `FOODIE HUB API running in [${config.env}] mode (${getActiveEngine()}) on http://localhost:${config.port}`
    );
  });

  const shutdown = (signal) => {
    console.log(`\nReceived ${signal}. Gracefully shutting down...`);
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
