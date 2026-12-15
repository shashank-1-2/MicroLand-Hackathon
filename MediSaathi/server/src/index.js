import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { createApp } from './app.js';
import { loadDrugIndex } from './services/drugIndex.js';
import { runJobs, startJobLoop } from './jobs/runJobs.js';

const drugIndex = await loadDrugIndex();
logger.info(drugIndex.stats(), 'drug index loaded');

const app = createApp({ drugIndex, runJobs });
const server = app.listen(env.PORT, () => logger.info(`API listening on :${env.PORT}`));
const stopJobs = startJobLoop();

function shutdown() {
  logger.info('shutting down');
  stopJobs();
  server.close(() => process.exit(0));
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
