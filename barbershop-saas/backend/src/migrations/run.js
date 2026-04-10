require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { runMigrations } = require('./index');
const { testConnection } = require('../config/database');
const logger = require('../utils/logger');

(async () => {
  logger.info('Starting database migrations...');
  const connected = await testConnection();
  if (!connected) {
    logger.error('Cannot connect to database. Check your .env configuration.');
    process.exit(1);
  }
  await runMigrations();
  logger.info('Migration process finished.');
  process.exit(0);
})().catch(err => {
  logger.error('Migration failed:', err);
  process.exit(1);
});
