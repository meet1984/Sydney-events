// routes/events.js
// All event-related routes. Thin - business logic in controllers.

const router = require('express').Router();
const {
  getEvents,
  getEventById,
  importEvent,
  captureEmail,
  triggerScrape,
} = require('../controllers/eventController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

// Public routes
router.get('/', getEvents);
router.get('/:id', getEventById);
router.post('/:id/email-capture', captureEmail);

// Protected routes (require login)
router.post('/:id/import', isAuthenticated, importEvent);

// Admin-only routes
router.post('/admin/trigger-scrape', isAdmin, triggerScrape);

module.exports = router;
