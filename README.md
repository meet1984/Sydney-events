# 🌏 Sydney Events Platform

A full-stack MERN application that automatically scrapes, stores, and displays Sydney events with Google OAuth authentication and an admin dashboard.

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        DATA FLOW DIAGRAM                         │
└─────────────────────────────────────────────────────────────────┘

  PUBLIC SOURCES                  BACKEND                 DATABASE
  ─────────────     ─────────────────────────────────     ────────
  whatson.city   →  Scraper (Cheerio/Axios)           →   MongoDB
  eventbrite    →   ↓                                     Atlas
  (+ more)          Change Detection (MD5 hash)        ←  ↑
                    ↓                                         │
                    Status Manager                            │
                    (new/updated/inactive)              →     │
                    ↓                                         │
                    node-cron (every hour)              ──────┘

  FRONTEND              ←→               REST API
  ──────────────────────────────────────────────────
  React App             ←    GET /api/events       ← MongoDB query
  ↓                     →    POST /email-capture   → EmailCapture model
  Public Event Listing  ←→   Google OAuth          ←→ Passport.js + Session
  Dashboard             →    POST /import          → Event.status = 'imported'
  Email Modal           →    POST /email-capture   → EmailCapture model

  SCRAPER PIPELINE:
  Cron triggers → Scraper runs → Hash comparison → Status update → DB
  new scrape = new hash ≠ old hash → status: 'updated'
  event not scraped for 3 cycles → status: 'inactive'
  admin clicks Import → status: 'imported', importedBy, importedAt saved
```

---

## 📁 Folder Structure

```
sydney-events/
├── backend/
│   ├── server.js              # Express app entry point
│   ├── package.json
│   ├── .env.example
│   ├── config/
│   │   ├── db.js              # MongoDB connection
│   │   └── passport.js        # Google OAuth strategy
│   ├── models/
│   │   ├── Event.js           # Core event schema
│   │   ├── User.js            # OAuth user schema
│   │   └── EmailCapture.js    # Ticket email capture
│   ├── controllers/
│   │   ├── eventController.js # Event CRUD + import logic
│   │   └── authController.js  # Auth endpoints
│   ├── routes/
│   │   ├── events.js          # /api/events routes
│   │   └── auth.js            # /api/auth routes
│   ├── scrapers/
│   │   ├── whatsonScraper.js  # City of Sydney scraper
│   │   └── eventbriteScraper.js # Eventbrite scraper
│   ├── services/
│   │   └── scraperService.js  # Orchestration + change detection
│   ├── middleware/
│   │   └── auth.js            # isAuthenticated, isAdmin guards
│   ├── utils/
│   │   ├── cronJobs.js        # node-cron scheduler
│   │   └── hash.js            # MD5 content hash for diffing
│   └── tests/
│       └── scraper.test.js    # Jest tests
│
└── frontend/
    ├── package.json
    ├── .env.example
    ├── public/
    │   └── index.html
    └── src/
        ├── App.js             # Root with routing
        ├── index.js           # React entry
        ├── context/
        │   └── AuthContext.js # Global auth state
        ├── services/
        │   └── api.js         # Axios API layer
        ├── components/
        │   ├── Navbar.js      # Top navigation
        │   ├── EventCard.js   # Public event card
        │   ├── EmailModal.js  # Email capture modal
        │   ├── Filters.js     # Search/filter bar
        │   ├── PreviewPanel.js # Dashboard side panel
        │   └── ProtectedRoute.js # Auth guard
        ├── pages/
        │   ├── HomePage.js    # Public event listing
        │   ├── DashboardPage.js # Admin dashboard
        │   └── LoginPage.js   # Google OAuth login
        └── styles/
            └── main.css       # Complete design system
```

---

## 🚀 Local Development Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier works)
- Google Cloud Console account (for OAuth)

### 1. Clone & Install

```bash
# Backend
cd sydney-events/backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Backend Environment

```bash
cp .env.example .env
```

Edit `.env`:
```
MONGODB_URI=mongodb+srv://...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
SESSION_SECRET=any-long-random-string
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

### 3. Configure Frontend Environment

```bash
cd frontend
cp .env.example .env
```

Edit `.env`:
```
REACT_APP_API_URL=http://localhost:5000/api
```

### 4. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project → "APIs & Servsice" → "Credentials"
3. Create OAuth 2.0 Client ID (Web Application)
4. Add Authorized redirect URI: `http://localhost:5000/api/auth/google/callback`
5. Copy Client ID and Secret to backend `.env`

### 5. Start Development Servers

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm start
```

App runs at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api
- Health check: http://localhost:5000/api/health

---

## ☁️ Deployment Guide

### Database → MongoDB Atlas

1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a free M0 cluster
3. Create database user (save credentials)
4. Whitelist IP: `0.0.0.0/0` (allow all - Render uses dynamic IPs)
5. Get connection string: `Connect → Drivers → Node.js`
6. Add to Render environment variables as `MONGODB_URI`

### Backend → Render

1. Sign up at [render.com](https://render.com)
2. New → Web Service → Connect GitHub repo
3. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Node Version**: 18

4. Add Environment Variables (Settings → Environment):
   ```
   MONGODB_URI=<atlas connection string>
   GOOGLE_CLIENT_ID=<from Google Console>
   GOOGLE_CLIENT_SECRET=<from Google Console>
   GOOGLE_CALLBACK_URL=https://your-app.onrender.com/api/auth/google/callback
   SESSION_SECRET=<random 32+ char string>
   FRONTEND_URL=https://your-app.vercel.app
   NODE_ENV=production
   ```

5. Note your Render URL: `https://sydney-events-api.onrender.com`

6. Update Google Cloud Console:
   - Add `https://your-app.onrender.com/api/auth/google/callback` to OAuth redirect URIs

### Frontend → Vercel

1. Sign up at [vercel.com](https://vercel.com)
2. Import GitHub repo
3. Configure:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Create React App
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`

4. Add Environment Variable:
   ```
   REACT_APP_API_URL=https://sydney-events-api.onrender.com/api
   ```

5. Deploy → note your URL: `https://sydney-events.vercel.app`

6. Update backend's `FRONTEND_URL` to your Vercel URL

### Post-Deployment Checklist

- [ ] Health check responds: `GET https://your-api.onrender.com/api/health`
- [ ] Events load on frontend home page
- [ ] Google OAuth login redirects correctly
- [ ] Dashboard accessible after login
- [ ] Import button works
- [ ] Scraper runs (check Render logs after ~5 seconds)

---

## 🧪 Testing

### Run Backend Tests

```bash
cd backend
npm test
```

Tests cover:
- Hash utility (consistent hashing, change detection)
- Scraper modules (output format, required fields)
- API endpoints (GET /events filtering, email capture validation)
- Auth middleware (401 for protected routes)

### Manual Testing Checklist

**Scraper Pipeline:**
```bash
# Trigger manual scrape
curl -X POST http://localhost:5000/api/events/admin/trigger-scrape \
  -H "Cookie: your-session-cookie"

# Verify events were stored
curl http://localhost:5000/api/events | jq '.pagination.total'
```

**Filter Testing:**
```bash
# Keyword search
curl "http://localhost:5000/api/events?keyword=opera"

# Date range
curl "http://localhost:5000/api/events?dateFrom=2025-05-01&dateTo=2025-06-30"

# Status filter
curl "http://localhost:5000/api/events?status=new"

# Combined
curl "http://localhost:5000/api/events?keyword=festival&city=Sydney&status=new"
```

**Change Detection Test:**
1. Manually modify an event in MongoDB Atlas
2. Wait for next scraper run OR trigger manually
3. Verify event status changes to `updated`

**OAuth Flow Test:**
1. Open http://localhost:3000/login
2. Click "Continue with Google"
3. Complete Google auth
4. Verify redirect to /dashboard
5. Verify user name/avatar appears in navbar

**Import Flow Test:**
1. Login to dashboard
2. Click any event row
3. Preview panel opens on right
4. Add import notes
5. Click "Import Event"
6. Verify status badge changes to `imported`
7. Verify row updates in table

**Email Capture Test:**
1. Home page → click "Get Tickets" on any event
2. Modal appears
3. Enter email, check consent
4. Click Continue → redirects to source URL
5. Check MongoDB `emailcaptures` collection for entry

---

## 🔐 Making a User an Admin

Connect to MongoDB and run:

```javascript
db.users.updateOne(
  { email: "your-email@gmail.com" },
  { $set: { role: "admin" } }
)
```

Admins get:
- "Trigger Scrape" button in dashboard
- (Can be extended with more admin-only features)

---

## 📈 Scaling to Multi-City

The architecture is city-agnostic from day one:

1. Add a new scraper in `backend/scrapers/`
2. Register it in `backend/services/scraperService.js` SCRAPERS array
3. Set `city` field in the scraper's normalizeEvent function
4. Frontend city filter already supports multiple cities

---

## 🛡️ Security Features

- Helmet.js for HTTP security headers
- Rate limiting (100 req/15min per IP)
- Session-based auth with HttpOnly cookies
- Secure cookies in production (HTTPS only)
- MongoDB sessions (survive restarts)
- Input validation on all endpoints
- CORS restricted to frontend domain only
- Email regex validation before DB write
- Consent required before email storage
