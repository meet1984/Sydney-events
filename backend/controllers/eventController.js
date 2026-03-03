// controllers/eventController.js
// Handles all event-related business logic.
// Separating from routes keeps routes thin and testable.

const Event = require('../models/Event');
const EmailCapture = require('../models/EmailCapture');

/**
 * GET /api/events
 * Public endpoint. Returns paginated events with filtering.
 * Supports: keyword, city, dateFrom, dateTo, status, page, limit
 */
const getEvents = async (req, res) => {
  try {
    const {
      keyword,
      city,
      dateFrom,
      dateTo,
      status,
      page = 1,
      limit = 12,
      sort = '-createdAt',
    } = req.query;

    const query = {};

    // City filter (exact match, case-insensitive)
    if (city) {
      query.city = new RegExp(city, 'i');
    }

    // Status filter
    if (status) {
      query.status = status;
    }

    // Date range filter
    if (dateFrom || dateTo) {
      query.dateTime = {};
      if (dateFrom) query.dateTime.$gte = new Date(dateFrom);
      if (dateTo) query.dateTime.$lte = new Date(dateTo);
    }

    // Keyword search: uses MongoDB text index OR regex fallback
    if (keyword) {
      // Try text search first (uses index, faster)
      query.$text = { $search: keyword };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [events, total] = await Promise.all([
      Event.find(query)
        .sort(keyword ? { score: { $meta: 'textScore' }, ...parseSortParam(sort) } : parseSortParam(sort))
        .skip(skip)
        .limit(parseInt(limit))
        .lean(), // .lean() returns plain JS objects (faster, no Mongoose overhead)
      Event.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: events,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    // Fallback: text index might not exist, try regex search
    if (error.message.includes('text index required')) {
      return getEventsWithRegex(req, res);
    }
    console.error('getEvents error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching events' });
  }
};

/**
 * Regex-based search fallback when text index isn't available.
 */
const getEventsWithRegex = async (req, res) => {
  try {
    const { keyword, city, dateFrom, dateTo, status, page = 1, limit = 12 } = req.query;
    const query = {};

    if (city) query.city = new RegExp(city, 'i');
    if (status) query.status = status;
    if (dateFrom || dateTo) {
      query.dateTime = {};
      if (dateFrom) query.dateTime.$gte = new Date(dateFrom);
      if (dateTo) query.dateTime.$lte = new Date(dateTo);
    }
    if (keyword) {
      query.$or = [
        { title: new RegExp(keyword, 'i') },
        { venueName: new RegExp(keyword, 'i') },
        { description: new RegExp(keyword, 'i') },
        { tags: new RegExp(keyword, 'i') },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [events, total] = await Promise.all([
      Event.find(query).sort('-createdAt').skip(skip).limit(parseInt(limit)).lean(),
      Event.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: events,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)), limit: parseInt(limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * GET /api/events/:id
 * Get single event by ID.
 */
const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('importedBy', 'name email');

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    res.json({ success: true, data: event });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * POST /api/events/:id/import
 * Protected route. Marks event as imported and stores admin notes.
 */
const importEvent = async (req, res) => {
  try {
    const { importNotes } = req.body;

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      {
        status: 'imported',
        importedAt: new Date(),
        importedBy: req.user._id,
        importNotes: importNotes || '',
      },
      { new: true } // Return updated document
    );

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    res.json({ success: true, data: event, message: 'Event imported successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * POST /api/events/:id/email-capture
 * Public route. Captures email before ticket redirect.
 * Validates consent before saving.
 */
const captureEmail = async (req, res) => {
  try {
    const { email, consentGiven } = req.body;
    const eventId = req.params.id;

    // Validate required fields
    if (!email || !consentGiven) {
      return res.status(400).json({
        success: false,
        message: 'Email and consent are required',
      });
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Upsert: if same email+event exists, update timestamp rather than error
    await EmailCapture.findOneAndUpdate(
      { email: email.toLowerCase(), eventId },
      {
        email: email.toLowerCase(),
        eventId,
        eventTitle: event.title,
        consentGiven: true,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
      { upsert: true, new: true }
    );

    // Return the URL for frontend to redirect
    res.json({
      success: true,
      redirectUrl: event.originalUrl,
      message: 'Email captured successfully',
    });
  } catch (error) {
    console.error('captureEmail error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * POST /api/events/trigger-scrape
 * Admin-only. Manually triggers scraper run.
 */
const triggerScrape = async (req, res) => {
  try {
    const { runAllScrapers } = require('../services/scraperService');
    // Run async without waiting - return immediate response
    runAllScrapers().catch(console.error);
    res.json({ success: true, message: 'Scraper triggered. Check server logs for progress.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to trigger scraper' });
  }
};

// Helper: parse sort param into Mongoose sort object
const parseSortParam = (sort) => {
  if (!sort) return { createdAt: -1 };
  const direction = sort.startsWith('-') ? -1 : 1;
  const field = sort.replace(/^-/, '');
  return { [field]: direction };
};

module.exports = {
  getEvents,
  getEventById,
  importEvent,
  captureEmail,
  triggerScrape,
};
