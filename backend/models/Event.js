// models/Event.js
// Core event schema. Designed to support multi-city expansion (city field).
// Status lifecycle: new → updated/inactive → imported

const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema(
  {
    // Core event details
    title: {
      type: String,
      required: true,
      trim: true,
      index: true, // For text search performance
    },
    dateTime: {
      type: Date,
      required: false, // Some events may have TBD dates
      index: true,
    },
    dateTimeRaw: {
      type: String, // Store original string for display fallback
    },
    venueName: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      default: 'Sydney',
      index: true, // Enables multi-city filtering later
    },
    description: {
      type: String,
    },
    category: {
      type: String,
      trim: true,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    imageUrl: {
      type: String,
    },

    // Source tracking
    sourceWebsite: {
      type: String,
      required: true, // e.g. "whatson.cityofsydney.nsw.gov.au"
    },
    originalUrl: {
      type: String,
      required: true,
      unique: true, // Prevents duplicate events from same source
    },

    // Scraper metadata
    lastScrapedAt: {
      type: Date,
      default: Date.now,
    },

    // Status lifecycle
    status: {
      type: String,
      enum: ['new', 'updated', 'inactive', 'imported'],
      default: 'new',
      index: true,
    },

    // Content hash for change detection
    // MD5/hash of key fields - if changes, status → 'updated'
    contentHash: {
      type: String,
    },

    // Import tracking (set when status → 'imported')
    importedAt: {
      type: Date,
    },
    importedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    importNotes: {
      type: String,
    },

    // Track consecutive scrape misses before marking inactive
    missedScrapesCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true, // Adds createdAt, updatedAt automatically
  }
);

// Text index for full-text keyword search on title, venue, description
EventSchema.index({ title: 'text', venueName: 'text', description: 'text' });

module.exports = mongoose.model('Event', EventSchema);
