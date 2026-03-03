// src/components/EmailModal.js
import { useState, useEffect, useRef } from 'react';
import { eventsAPI } from '../services/api';

export default function EmailModal({ event, onClose }) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  // Trap focus & auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus();
    // Prevent body scroll while modal is open
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email) return setError('Email address required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    if (!consent) return setError('Please accept to continue.');

    setLoading(true);
    try {
      const { data } = await eventsAPI.captureEmail(event._id, email, consent);
      if (data.success) {
        window.open(data.redirectUrl || event.originalUrl, '_blank', 'noopener,noreferrer');
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="modal-box">
        <div className="modal-header">
          <div>
            <p className="modal-eyebrow">Redirecting to tickets</p>
            <h2 id="modal-title" className="modal-title">{event.title}</h2>
            {event.venueName && <p className="modal-venue">{event.venueName}</p>}
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          <div className="field">
            <label htmlFor="capture-email" className="field-label">Email address</label>
            <input
              ref={inputRef}
              id="capture-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-input"
              autoComplete="email"
            />
          </div>

          <label className="consent-label">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="consent-checkbox"
            />
            <span>
              I agree to receive event updates from Sydney Events.
              Unsubscribe anytime.
            </span>
          </label>

          {error && (
            <p className="field-error" role="alert">{error}</p>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-confirm" disabled={loading}>
              {loading ? (
                <><span className="btn-spinner" />Working…</>
              ) : (
                <>Continue to tickets<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></>
              )}
            </button>
          </div>
        </form>

        <p className="modal-note">You'll be taken to {event.sourceWebsite}</p>
      </div>
    </div>
  );
}
