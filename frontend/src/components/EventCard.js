// src/components/EventCard.js
import { format } from 'date-fns';

const STATUS_CONFIG = {
  new:      { label: 'New',      className: 'status-new' },
  updated:  { label: 'Updated',  className: 'status-updated' },
  inactive: { label: 'Inactive', className: 'status-inactive' },
  imported: { label: 'Featured', className: 'status-imported' },
};

function formatDate(dateTime, dateTimeRaw) {
  if (dateTime) {
    try { return format(new Date(dateTime), 'EEE d MMM · h:mm a'); } catch { /* fall through */ }
  }
  return dateTimeRaw || 'Date TBA';
}

export default function EventCard({ event, onGetTickets }) {
  const status = STATUS_CONFIG[event.status] ?? STATUS_CONFIG.new;
  const fallbackImg = `https://picsum.photos/seed/${event._id}/600/300`;

  return (
    <article className="event-card">
      <div className="card-media">
        <img
          src={event.imageUrl || fallbackImg}
          alt={event.title}
          loading="lazy"
          onError={(e) => { e.target.src = fallbackImg; }}
        />
        <span className={`status-chip ${status.className}`}>{status.label}</span>
        {event.category && <span className="category-chip">{event.category}</span>}
      </div>

      <div className="card-body">
        <h3 className="card-title">{event.title}</h3>

        <dl className="card-meta">
          <div className="meta-row">
            <dt className="sr-only">Date</dt>
            <dd className="meta-date">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              {formatDate(event.dateTime, event.dateTimeRaw)}
            </dd>
          </div>

          {event.venueName && (
            <div className="meta-row">
              <dt className="sr-only">Venue</dt>
              <dd className="meta-venue">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                {event.venueName}
              </dd>
            </div>
          )}
        </dl>

        {event.description && (
          <p className="card-description">
            {event.description.length > 110
              ? event.description.slice(0, 110) + '…'
              : event.description}
          </p>
        )}

        {event.tags?.length > 0 && (
          <ul className="card-tags" aria-label="Tags">
            {event.tags.slice(0, 3).map((tag) => (
              <li key={tag} className="tag-item">#{tag}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="card-footer">
        <span className="card-source">{event.sourceWebsite}</span>
        {event.status !== 'inactive' && (
          <button
            className="btn-tickets"
            onClick={() => onGetTickets(event)}
            aria-label={`Get tickets for ${event.title}`}
          >
            Get tickets
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
            </svg>
          </button>
        )}
      </div>
    </article>
  );
}
