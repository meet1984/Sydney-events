// utils/cronJobs.js
// Schedules the scraper to run automatically.
// Uses node-cron with environment-configurable schedule.
// Default: every hour on the hour.

const cron = require('node-cron');
const { runAllScrapers } = require('../services/scraperService');

const CRON_SCHEDULE = process.env.SCRAPER_CRON || '0 * * * *'; // Every hour

const initCronJobs = () => {
  console.log(`⏰ Scheduling scraper with cron: "${CRON_SCHEDULE}"`);

  // Validate cron expression before scheduling
  if (!cron.validate(CRON_SCHEDULE)) {
    console.error('❌ Invalid SCRAPER_CRON expression. Using default: 0 * * * *');
    cron.schedule('0 * * * *', runAllScrapers);
  } else {
    cron.schedule(CRON_SCHEDULE, runAllScrapers);
  }

  // Run once immediately on startup (after 5s delay to let DB connect)
  setTimeout(() => {
    console.log('🚀 Running initial scraper on startup...');
    runAllScrapers();
  }, 5000);
};

module.exports = { initCronJobs };
