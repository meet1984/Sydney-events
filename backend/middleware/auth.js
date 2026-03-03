// middleware/auth.js
// Route protection middleware.
// isAuthenticated: blocks unauthenticated users.
// isAdmin: blocks non-admin users.

const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ success: false, message: 'Authentication required' });
};

const isAdmin = (req, res, next) => {
  if (req.isAuthenticated() && req.user.role === 'admin') {
    return next();
  }
  res.status(403).json({ success: false, message: 'Admin access required' });
};

module.exports = { isAuthenticated, isAdmin };
