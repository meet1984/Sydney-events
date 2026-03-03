// src/components/Filters.js
import { useState } from 'react';

const STATUSES = [
  { value: '', label: 'All statuses' },
  { value: 'new', label: 'New' },
  { value: 'updated', label: 'Updated' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'imported', label: 'Imported' },
];

export default function Filters({ filters, onFilterChange, showStatusFilter = false }) {
  const [localKeyword, setLocalKeyword] = useState(filters.keyword ?? '');

  const commit = (key, value) => onFilterChange({ [key]: value });

  const handleSearch = () => commit('keyword', localKeyword);

  const handleReset = () => {
    setLocalKeyword('');
    onFilterChange({ keyword: '', city: '', dateFrom: '', dateTo: '', status: '' });
  };

  const hasActive = filters.keyword || filters.city || filters.dateFrom || filters.dateTo || filters.status;

  return (
    <div className="filters">
      {/* Search */}
      <div className="filter-search">
        <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          type="search"
          placeholder="Search events, venues…"
          value={localKeyword}
          onChange={(e) => setLocalKeyword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          className="filter-input search-input"
          aria-label="Search events"
        />
        <button onClick={handleSearch} className="search-btn">Search</button>
      </div>

      {/* Date range */}
      <div className="filter-dates">
        <input
          type="date"
          value={filters.dateFrom ?? ''}
          onChange={(e) => commit('dateFrom', e.target.value)}
          className="filter-input date-input"
          aria-label="From date"
        />
        <span className="date-sep" aria-hidden>—</span>
        <input
          type="date"
          value={filters.dateTo ?? ''}
          onChange={(e) => commit('dateTo', e.target.value)}
          className="filter-input date-input"
          aria-label="To date"
        />
      </div>

      {/* Status */}
      {showStatusFilter && (
        <select
          value={filters.status ?? ''}
          onChange={(e) => commit('status', e.target.value)}
          className="filter-input filter-select"
          aria-label="Filter by status"
        >
          {STATUSES.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      )}

      {/* Clear */}
      {hasActive && (
        <button onClick={handleReset} className="filter-clear" aria-label="Clear all filters">
          Clear
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      )}
    </div>
  );
}
