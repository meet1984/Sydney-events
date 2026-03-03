// src/pages/HomePage.js
import { useState, useEffect, useCallback } from 'react';
import EventCard from '../components/EventCard';
import EmailModal from '../components/EmailModal';
import Filters from '../components/Filters';
import { eventsAPI } from '../services/api';

const LIMIT = 12;

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ticketEvent, setTicketEvent] = useState(null);
  const [filters, setFilters] = useState({
    keyword: '', city: 'Sydney', dateFrom: '', dateTo: '', page: 1,
  });

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(
        Object.entries({ ...filters, limit: LIMIT }).filter(([, v]) => v !== '')
      );
      const { data } = await eventsAPI.getEvents(params);
      setEvents(data.data);
      setPagination(data.pagination);
    } catch {
      setError('Failed to load events. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const updateFilters = (patch) =>
    setFilters((prev) => ({ ...prev, ...patch, page: 1 }));

  const goToPage = (p) => {
    setFilters((prev) => ({ ...prev, page: p }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="home-page">
      {/* Hero */}
      <header className="hero">
        <div className="hero-inner">
          <div className="hero-tag">Sydney, Australia</div>
          <h1 className="hero-heading">
            Discover what's<br />
            <em>happening now</em>
          </h1>
          <p className="hero-sub">
            Automatically curated events from across the city — updated every hour.
          </p>
        </div>
        <div className="hero-bg-pattern" aria-hidden />
      </header>

      {/* Content */}
      <div className="page-content container">
        <Filters filters={filters} onFilterChange={updateFilters} />

        {/* Count */}
        {!loading && !error && (
          <p className="results-count">
            {pagination.total === 0
              ? 'No events found'
              : `${pagination.total} event${pagination.total !== 1 ? 's' : ''}`}
          </p>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div className="events-grid">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="event-card skeleton" aria-hidden />
            ))}
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="state-message">
            <p>{error}</p>
            <button onClick={fetchEvents} className="btn-primary-sm">Try again</button>
          </div>
        )}

        {/* Grid */}
        {!loading && !error && (
          <>
            {events.length === 0 ? (
              <div className="state-message">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".4">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <p>No events match your filters.</p>
                <button onClick={() => updateFilters({ keyword: '', city: 'Sydney', dateFrom: '', dateTo: '' })} className="btn-primary-sm">
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="events-grid">
                {events.map((event) => (
                  <EventCard key={event._id} event={event} onGetTickets={setTicketEvent} />
                ))}
              </div>
            )}

            {pagination.pages > 1 && (
              <nav className="pagination" aria-label="Pagination">
                <button
                  className="page-btn"
                  onClick={() => goToPage(filters.page - 1)}
                  disabled={filters.page <= 1}
                >
                  ← Prev
                </button>
                <span className="page-indicator">
                  {filters.page} / {pagination.pages}
                </span>
                <button
                  className="page-btn"
                  onClick={() => goToPage(filters.page + 1)}
                  disabled={filters.page >= pagination.pages}
                >
                  Next →
                </button>
              </nav>
            )}
          </>
        )}
      </div>

      {ticketEvent && (
        <EmailModal event={ticketEvent} onClose={() => setTicketEvent(null)} />
      )}
    </div>
  );
}
