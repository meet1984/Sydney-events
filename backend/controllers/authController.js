// controllers/authController.js
// Handles auth-related endpoints: current user info, logout.

const User = require('../models/User');

/**
 * GET /api/auth/me
 * Returns current authenticated user's profile.
 */
const getCurrentUser = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, user: null });
    }

    // Update lastLogin timestamp
    await User.findByIdAndUpdate(req.user._id, { lastLogin: new Date() });

    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        avatar: req.user.avatar,
        role: req.user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * GET /api/auth/logout
 * Destroys session and logs out user.
 */
const logout = (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Logout failed' });
    }
    req.session.destroy();
    res.json({ success: true, message: 'Logged out successfully' });
  });
};

module.exports = { getCurrentUser, logout };
