// src/services/api.js
// Centralized API service layer. All HTTP calls go through here.
// Keeps components clean and makes it easy to swap API endpoints.

import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance with defaults
const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // Send session cookies with every request
  headers: { 'Content-Type': 'application/json' },
});

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authAPI = {
  // Get currently logged-in user
  getMe: () => api.get('/auth/me'),

  // Redirect to Google OAuth (opens Google consent screen)
  loginWithGoogle: () => {
    window.location.href = `${API_BASE}/auth/google`;
  },

  // Logout and invalidate session
  logout: () => api.get('/auth/logout'),
};

// ─── Events ───────────────────────────────────────────────────────────────────

export const eventsAPI = {
  /**
   * Fetch events with optional filters.
   * @param {Object} params - { keyword, city, dateFrom, dateTo, status, page, limit }
   */
  getEvents: (params = {}) => api.get('/events', { params }),

  /**
   * Fetch single event by ID.
   */
  getEvent: (id) => api.get(`/events/${id}`),

  /**
   * Import an event (authenticated users only).
   * @param {string} id - Event ID
   * @param {string} importNotes - Optional admin notes
   */
  importEvent: (id, importNotes = '') =>
    api.post(`/events/${id}/import`, { importNotes }),

  /**
   * Capture email before ticket redirect.
   * @param {string} id - Event ID
   * @param {string} email - User email
   * @param {boolean} consentGiven - GDPR consent
   */
  captureEmail: (id, email, consentGiven) =>
    api.post(`/events/${id}/email-capture`, { email, consentGiven }),

  /**
   * Manually trigger scraper (admin only).
   */
  triggerScrape: () => api.post('/events/admin/trigger-scrape'),
};

export default api;
