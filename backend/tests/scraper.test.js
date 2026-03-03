// tests/scraper.test.js
// Tests for the scraper service and change detection logic.

const { generateEventHash } = require('../utils/hash');
const whatsonScraper = require('../scrapers/whatsonScraper');
const eventbriteScraper = require('../scrapers/eventbriteScraper');

// ─── Hash Utility Tests ───────────────────────────────────────────────────────

describe('generateEventHash', () => {
  const baseEvent = {
    title: 'Test Event',
    dateTimeRaw: 'Friday 23 May 2025',
    venueName: 'Test Venue',
    address: '123 Test St, Sydney',
    description: 'A test description',
    category: 'Test',
  };

  test('generates consistent hash for same content', () => {
    const hash1 = generateEventHash(baseEvent);
    const hash2 = generateEventHash(baseEvent);
    expect(hash1).toBe(hash2);
  });

  test('generates different hash when title changes', () => {
    const modified = { ...baseEvent, title: 'Different Event' };
    expect(generateEventHash(baseEvent)).not.toBe(generateEventHash(modified));
  });

  test('generates different hash when date changes', () => {
    const modified = { ...baseEvent, dateTimeRaw: 'Saturday 24 May 2025' };
    expect(generateEventHash(baseEvent)).not.toBe(generateEventHash(modified));
  });

  test('is case insensitive (normalizes before hashing)', () => {
    const lower = { ...baseEvent, title: 'test event' };
    expect(generateEventHash(baseEvent)).toBe(generateEventHash(lower));
  });

  test('handles missing optional fields gracefully', () => {
    const minimal = { title: 'Minimal Event' };
    expect(() => generateEventHash(minimal)).not.toThrow();
  });
});

// ─── Scraper Tests ────────────────────────────────────────────────────────────

describe('whatsonScraper', () => {
  test('has required metadata', () => {
    expect(whatsonScraper.name).toBeDefined();
    expect(whatsonScraper.sourceWebsite).toBeDefined();
    expect(typeof whatsonScraper.scrape).toBe('function');
  });

  test('scrape() returns array of events', async () => {
    const events = await whatsonScraper.scrape();
    expect(Array.isArray(events)).toBe(true);
    expect(events.length).toBeGreaterThan(0);
  }, 30000); // 30s timeout for network requests

  test('events have required fields', async () => {
    const events = await whatsonScraper.scrape();
    const event = events[0];
    expect(event).toHaveProperty('title');
    expect(event).toHaveProperty('sourceWebsite');
    expect(event).toHaveProperty('originalUrl');
    expect(event).toHaveProperty('city', 'Sydney');
  });
});

describe('eventbriteScraper', () => {
  test('has required metadata', () => {
    expect(eventbriteScraper.name).toBeDefined();
    expect(eventbriteScraper.sourceWebsite).toBeDefined();
    expect(typeof eventbriteScraper.scrape).toBe('function');
  });

  test('scrape() returns array of events', async () => {
    const events = await eventbriteScraper.scrape();
    expect(Array.isArray(events)).toBe(true);
    expect(events.length).toBeGreaterThan(0);
  }, 30000);
});

// ─── API Integration Tests ────────────────────────────────────────────────────
// Run these with: npm test -- --testPathPattern=api.test.js

// tests/api.test.js (separate file in practice)
const request = require('supertest');
const app = require('../server');

describe('GET /api/health', () => {
  test('returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('healthy');
  });
});

describe('GET /api/events', () => {
  test('returns paginated events', async () => {
    const res = await request(app).get('/api/events');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });

  test('accepts keyword filter', async () => {
    const res = await request(app).get('/api/events?keyword=sydney');
    expect(res.statusCode).toBe(200);
  });

  test('accepts city filter', async () => {
    const res = await request(app).get('/api/events?city=Sydney');
    expect(res.statusCode).toBe(200);
  });

  test('accepts status filter', async () => {
    const res = await request(app).get('/api/events?status=new');
    expect(res.statusCode).toBe(200);
  });

  test('accepts date range filter', async () => {
    const res = await request(app).get('/api/events?dateFrom=2025-01-01&dateTo=2025-12-31');
    expect(res.statusCode).toBe(200);
  });
});

describe('POST /api/events/:id/email-capture', () => {
  test('rejects missing email', async () => {
    const res = await request(app)
      .post('/api/events/507f1f77bcf86cd799439011/email-capture')
      .send({ consentGiven: true });
    expect(res.statusCode).toBe(400);
  });

  test('rejects missing consent', async () => {
    const res = await request(app)
      .post('/api/events/507f1f77bcf86cd799439011/email-capture')
      .send({ email: 'test@example.com', consentGiven: false });
    expect(res.statusCode).toBe(400);
  });

  test('rejects invalid email format', async () => {
    const res = await request(app)
      .post('/api/events/507f1f77bcf86cd799439011/email-capture')
      .send({ email: 'not-an-email', consentGiven: true });
    expect(res.statusCode).toBe(400);
  });
});

describe('Protected routes', () => {
  test('POST /api/events/:id/import requires auth', async () => {
    const res = await request(app)
      .post('/api/events/507f1f77bcf86cd799439011/import')
      .send({ importNotes: 'test' });
    expect(res.statusCode).toBe(401);
  });
});
