// models/EmailCapture.js
// Stores emails collected before redirecting users to ticket purchase.
// Includes GDPR-style consent tracking.

const mongoose = require('mongoose');

const EmailCaptureSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    eventTitle: {
      type: String, // Denormalized for easy reporting without joins
    },
    consentGiven: {
      type: Boolean,
      required: true,
      // Must be true to save - validated in controller
    },
    consentText: {
      type: String,
      // Store exact consent text shown to user for legal compliance
      default:
        'I agree to receive event updates and marketing emails from Sydney Events.',
    },
    ipAddress: {
      type: String, // For audit purposes
    },
    userAgent: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index: one email per event (prevent spam submissions)
EmailCaptureSchema.index({ email: 1, eventId: 1 }, { unique: true });

module.exports = mongoose.model('EmailCapture', EmailCaptureSchema);
