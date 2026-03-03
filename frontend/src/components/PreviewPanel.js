// src/components/PreviewPanel.js
import { useState } from 'react';
import { format } from 'date-fns';
import { eventsAPI } from '../services/api';

const STATUS_COLORS = {
  new: '#22c55e', updated: '#3b82f6', inactive: '#9ca3af', imported: '#f59e0b',
};

function formatDate(dateTime, raw) {
  if (dateTime) {
    try { return format(new Date(dateTime), 'EEEE, MMMM d yyyy · h:mm a'); } catch { /* fall through */ }
  }
  return raw || 'Date TBA';
}

export default function PreviewPanel({ event, onClose, onImported }) {
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!event) return null;

  const handleImport = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await eventsAPI.importEvent(event._id, notes);
      if (data.success) onImported(data.data);
    } catch (err) {
      setError(err.response?.data?.message ?? 'Import failed.');
    } finally {
      setLoading(false);
    }
  };

  const isImported = event.status === 'imported';

  return (
    <aside className="preview-panel" aria-label="Event details">
      <div className="preview-topbar">
        <span className="preview-label">Event details</span>
        <button className="preview-close" onClick={onClose} aria-label="Close panel">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <div className="preview-body">
        {event.imageUrl && (
          <img
            src={event.imageUrl}
            alt={event.title}
            className="preview-img"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        )}

        <div className="preview-status-row">
          <span
            className="preview-status-dot"
            style={{ color: STATUS_COLORS[event.status] }}
          >
            ● {event.status}
          </span>
          {event.category && <span className="preview-category">{event.category}</span>}
        </div>

        <h2 className="preview-title">{event.title}</h2>

        <dl className="preview-defs">
          {[
            ['Date', formatDate(event.dateTime, event.dateTimeRaw)],
            event.venueName && ['Venue', event.venueName],
            event.address && ['Address', event.address],
            ['Source', event.sourceWebsite],
            event.lastScrapedAt && ['Scraped', format(new Date(event.lastScrapedAt), 'MMM d, HH:mm')],
          ].filter(Boolean).map(([label, value]) => (
            <div key={label} className="def-row">
              <dt className="def-term">{label}</dt>
              <dd className="def-desc">{value}</dd>
            </div>
          ))}
        </dl>

        {event.description && (
          <div className="preview-desc">
            <p>{event.description}</p>
          </div>
        )}

        {event.tags?.length > 0 && (
          <ul className="preview-tags" aria-label="Tags">
            {event.tags.map((t) => <li key={t} className="tag-item">#{t}</li>)}
          </ul>
        )}

        <div className="preview-actions">
          {isImported ? (
            <div className="import-done">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Imported
              {event.importedAt && (
                <span className="import-time">{format(new Date(event.importedAt), 'MMM d, HH:mm')}</span>
              )}
            </div>
          ) : (
            <div className="import-form">
              <label htmlFor="import-notes" className="field-label">Import notes</label>
              <textarea
                id="import-notes"
                placeholder="Optional notes…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="field-input import-notes-input"
                rows={3}
              />
              {error && <p className="field-error" role="alert">{error}</p>}
              <button
                className="btn-import"
                onClick={handleImport}
                disabled={loading}
              >
                {loading ? 'Importing…' : 'Import event'}
              </button>
            </div>
          )}

          <a
            href={event.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-external"
          >
            View original
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
          </a>
        </div>
      </div>
    </aside>
  );
}
