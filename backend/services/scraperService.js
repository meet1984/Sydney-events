// services/scraperService.js
// Orchestrates all scrapers, handles change detection, and updates DB.
// Design: each scraper returns a normalized array of event objects.
// This service then diffs against DB to detect new/updated/inactive events.

const Event = require('../models/Event');
const { generateEventHash } = require('../utils/hash');

// Import individual scrapers
const whatsonScraper = require('../scrapers/whatsonScraper');
const eventbriteScraper = require('../scrapers/eventbriteScraper');

// Registry of all active scrapers
// Easy to add new scrapers/cities by pushing to this array
const SCRAPERS = [whatsonScraper, eventbriteScraper];

// Number of consecutive missed scrapes before marking event inactive
const INACTIVE_THRESHOLD = 3;

/**
 * Run all scrapers and process results.
 * Returns summary stats for logging.
 */
const runAllScrapers = async () => {
  console.log(`\n🕷️  Starting scraper run at ${new Date().toISOString()}`);
  const stats = { new: 0, updated: 0, inactive: 0, errors: 0 };

  for (const scraper of SCRAPERS) {
    try {
      console.log(`  → Running scraper: ${scraper.name}`);
      const scrapedEvents = await scraper.scrape();
      console.log(`    Found ${scrapedEvents.length} events`);

      await processScrapedEvents(scrapedEvents, scraper.sourceWebsite, stats);
    } catch (error) {
      console.error(`  ❌ Scraper ${scraper.name} failed:`, error.message);
      stats.errors++;
    }
  }

  // After processing new data, mark stale events as inactive
  await detectInactiveEvents(stats);

  console.log(
    `✅ Scraper run complete. New: ${stats.new}, Updated: ${stats.updated}, Inactive: ${stats.inactive}, Errors: ${stats.errors}\n`
  );
  return stats;
};

/**
 * Process a batch of scraped events from one source.
 * Upserts events and detects changes via content hash.
 */
const processScrapedEvents = async (scrapedEvents, sourceWebsite, stats) => {
  const now = new Date();

  for (const eventData of scrapedEvents) {
    try {
      const newHash = generateEventHash(eventData);

      // Try to find existing event by unique URL
      const existing = await Event.findOne({ originalUrl: eventData.originalUrl });

      if (!existing) {
        // Brand new event
        await Event.create({
          ...eventData,
          contentHash: newHash,
          status: 'new',
          lastScrapedAt: now,
          missedScrapesCount: 0,
        });
        stats.new++;
      } else {
        // Existing event - check for content changes
        const updatePayload = {
          lastScrapedAt: now,
          missedScrapesCount: 0, // Reset miss counter since we found it
        };

        if (existing.contentHash !== newHash) {
          // Content has changed - update fields and flag as updated
          // Don't overwrite 'imported' status to preserve workflow state
          if (existing.status !== 'imported') {
            updatePayload.status = 'updated';
          }
          updatePayload.contentHash = newHash;
          // Update content fields
          Object.assign(updatePayload, {
            title: eventData.title,
            dateTime: eventData.dateTime,
            dateTimeRaw: eventData.dateTimeRaw,
            venueName: eventData.venueName,
            address: eventData.address,
            description: eventData.description,
            category: eventData.category,
            tags: eventData.tags,
            imageUrl: eventData.imageUrl,
          });
          stats.updated++;
        }

        await Event.findByIdAndUpdate(existing._id, updatePayload);
      }
    } catch (err) {
      console.error(`    ⚠️  Failed to process event: ${eventData.title}`, err.message);
    }
  }
};

/**
 * Find events not seen in recent scrapes and mark them inactive.
 * Uses missedScrapesCount as a buffer to avoid false positives.
 */
const detectInactiveEvents = async (stats) => {
  // Find events whose lastScrapedAt is older than 2 hours (missed at least 1 run)
  const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);

  // Increment miss counter for stale events
  await Event.updateMany(
    {
      lastScrapedAt: { $lt: cutoff },
      status: { $nin: ['inactive', 'imported'] }, // Don't touch these statuses
    },
    { $inc: { missedScrapesCount: 1 } }
  );

  // Mark as inactive if threshold exceeded
  const result = await Event.updateMany(
    {
      missedScrapesCount: { $gte: INACTIVE_THRESHOLD },
      status: { $nin: ['inactive', 'imported'] },
    },
    { $set: { status: 'inactive' } }
  );

  stats.inactive += result.modifiedCount;
};

module.exports = { runAllScrapers };
