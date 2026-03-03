// src/pages/DashboardPage.js
import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import Filters from '../components/Filters';
import PreviewPanel from '../components/PreviewPanel';
import { eventsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUS_META = {
  new:      { color: '#22c55e', label: 'New' },
  updated:  { color: '#3b82f6', label: 'Updated' },
  inactive: { color: '#9ca3af', label: 'Inactive' },
  imported: { color: '#f59e0b', label: 'Imported' },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [scrapeMsg, setScrapeMsg] = useState('');
  const [filters, setFilters] = useState({
    keyword: '', city: '', dateFrom: '', dateTo: '', status: '', page: 1,
  });

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(
        Object.entries({ ...filters, limit: 20 }).filter(([, v]) => v !== '')
      );
      const { data } = await eventsAPI.getEvents(params);
      setEvents(data.data);
      setPagination(data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const updateFilters = (patch) =>
    setFilters((prev) => ({ ...prev, ...patch, page: 1 }));

  const handleImported = (updated) => {
    setEvents((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
    setSelected(updated);
  };

  const triggerScrape = async () => {
    try {
      await eventsAPI.triggerScrape();
      setScrapeMsg('Scraper started — check logs');
    } catch {
      setScrapeMsg('Admin access required');
    }
    setTimeout(() => setScrapeMsg(''), 4000);
  };

  // Stat counts from current page results
  const statusCounts = Object.fromEntries(
    Object.keys(STATUS_META).map((s) => [s, events.filter((e) => e.status === s).length])
  );

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="dash-header container">
        <div>
          <h1 className="dash-title">Dashboard</h1>
          <p className="dash-sub">
            {pagination.total} events tracked · Hello, {user?.name?.split(' ')[0]}
          </p>
        </div>
        <div className="dash-header-actions">
          {scrapeMsg && <span className="scrape-toast">{scrapeMsg}</span>}
          {user?.role === 'admin' && (
            <button className="btn-scrape" onClick={triggerScrape}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
              </svg>
              Run scraper
            </button>
          )}
        </div>
      </div>

      {/* Status chips */}
      <div className="dash-stats container">
        {Object.entries(STATUS_META).map(([key, meta]) => (
          <button
            key={key}
            className={`stat-chip ${filters.status === key ? 'stat-chip-active' : ''}`}
            onClick={() => updateFilters({ status: filters.status === key ? '' : key })}
            style={{ '--chip-color': meta.color }}
          >
            <span className="chip-dot" />
            <span className="chip-label">{meta.label}</span>
            <span className="chip-count">{statusCounts[key]}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="container">
        <Filters filters={filters} onFilterChange={updateFilters} showStatusFilter />
      </div>

      {/* Body */}
      <div className={`dash-body container ${selected ? 'dash-body--split' : ''}`}>
        {/* Table */}
        <div className="table-wrap">
          {loading ? (
            <div className="loading-screen"><div className="spinner" /></div>
          ) : events.length === 0 ? (
            <div className="state-message">
              <p>No events match your filters.</p>
            </div>
          ) : (
            <>
              <table className="events-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date</th>
                    <th>Venue</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => {
                    const meta = STATUS_META[event.status] ?? STATUS_META.new;
                    const isSelected = selected?._id === event._id;
                    return (
                      <tr
                        key={event._id}
                        className={`trow ${isSelected ? 'trow--selected' : ''}`}
                        onClick={() => setSelected(event)}
                      >
                        <td className="tcell-title">
                          <span className="tcell-name">{event.title}</span>
                          {event.category && (
                            <span className="tcell-cat">{event.category}</span>
                          )}
                        </td>
                        <td className="tcell-date">
                          {event.dateTime
                            ? format(new Date(event.dateTime), 'dd MMM yyyy')
                            : event.dateTimeRaw?.slice(0, 16) || '—'}
                        </td>
                        <td className="tcell-venue">{event.venueName || '—'}</td>
                        <td className="tcell-status">
                          <span className="status-dot" style={{ color: meta.color }}>
                            ● {event.status}
                          </span>
                        </td>
                        <td className="tcell-action" onClick={(e) => e.stopPropagation()}>
                          {event.status === 'imported' ? (
                            <span className="check-icon">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polyline points="20 6 9 17 4 12"/>
                              </svg>
                            </span>
                          ) : (
                            <button
                              className="trow-import-btn"
                              onClick={() => setSelected(event)}
                            >
                              Import
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {pagination.pages > 1 && (
                <nav className="pagination" aria-label="Table pagination">
                  <button
                    className="page-btn"
                    onClick={() => updateFilters({ page: filters.page - 1 })}
                    disabled={filters.page <= 1}
                  >← Prev</button>
                  <span className="page-indicator">{filters.page}/{pagination.pages}</span>
                  <button
                    className="page-btn"
                    onClick={() => updateFilters({ page: filters.page + 1 })}
                    disabled={filters.page >= pagination.pages}
                  >Next →</button>
                </nav>
              )}
            </>
          )}
        </div>

        {/* Preview panel */}
        {selected && (
          <PreviewPanel
            event={selected}
            onClose={() => setSelected(null)}
            onImported={handleImported}
          />
        )}
      </div>
    </div>
  );
}
