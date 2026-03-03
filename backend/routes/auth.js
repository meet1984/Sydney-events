// routes/auth.js
// Google OAuth flow + session management routes.

const router = require('express').Router();
const passport = require('passport');
const { getCurrentUser, logout } = require('../controllers/authController');
const { isAuthenticated } = require('../middleware/auth');

// Step 1: Redirect user to Google OAuth consent screen
router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'], // Request profile + email from Google
  })
);

// Step 2: Google redirects back here after user approves
router.get(
  '/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=oauth_failed`,
  }),
  (req, res) => {
    // Success: redirect to dashboard
    res.redirect(`${process.env.FRONTEND_URL}/dashboard`);
  }
);

// Get current user (used by frontend AuthContext on load)
router.get('/me', getCurrentUser);

// Logout
router.get('/logout', isAuthenticated, logout);

module.exports = router;
