const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const { validateEnv } = require('./src/config/env');
const app = require('./src/app');
const { startKeepAlive } = require('./src/jobs/keepAlive');
const { startWhatsApp } = require('./src/services/whatsapp');
const { migrateContactStatuses } = require('./src/services/contactStatusMigration');

const port = Number(process.env.PORT || 4000);

async function start() {
  const env = validateEnv();
  process.env.NODE_ENV = env.NODE_ENV;
  mongoose.set('strictQuery', 'throw');
  await mongoose.connect(process.env.MONGODB_URI);
  await migrateContactStatuses();
  await startWhatsApp();
  const server = app.listen(port, () => {
    console.log(`Portfolio API listening on ${port}`);
    startKeepAlive().catch((error) =>     console.error('[keep-alive] scheduler failed:', error.code || error.name));
  });
  server.on('error', (error) => {
    console.error('HTTP server failed to start:', { name: error.name, code: error.code || 'HTTP_STARTUP_ERROR' });
    process.exitCode = 1;
  });
}

start().catch((error) => {
  console.error('Server startup failed:', { name: error.name, code: error.code || 'STARTUP_ERROR' });
  process.exitCode = 1;
});
