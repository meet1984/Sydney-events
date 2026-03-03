// utils/hash.js
// Generates a deterministic hash of event content fields.
// Used to detect if a scraped event has changed since last scrape.
// If hash differs from stored hash → status updated to 'updated'.

const crypto = require('crypto');

/**
 * Generate MD5 hash from key event fields.
 * Only include fields that represent meaningful content changes.
 * Exclude metadata like lastScrapedAt, status, importedAt.
 */
const generateEventHash = (eventData) => {
  const hashSource = [
    eventData.title || '',
    eventData.dateTimeRaw || '',
    eventData.venueName || '',
    eventData.address || '',
    eventData.description || '',
    eventData.category || '',
  ]
    .join('|')
    .toLowerCase()
    .trim();

  return crypto.createHash('md5').update(hashSource).digest('hex');
};

module.exports = { generateEventHash };
