import React, { useMemo, useState } from 'react';
import { Download, Search, X } from 'lucide-react';

const PAGE_SIZE = 12;

export function AuditExplorerWorkspace({ state }) {
  const audit = state?.audit_log || [];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [actorFilter, setActorFilter] = useState('ALL');
  const [incidentFilter, setIncidentFilter] = useState('ALL');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);

  const actors = useMemo(() => ['ALL', ...Array.from(new Set(audit.map((a) => a.actor)))], [audit]);
  const categories = useMemo(() => ['ALL', ...Array.from(new Set(audit.map((a) => a.category || 'OPERATIONS')))], [audit]);
  const incidents = useMemo(() => ['ALL', ...Array.from(new Set(audit.map((a) => a.incident_code).filter(Boolean)))], [audit]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = audit.filter((a) => {
      if (category !== 'ALL' && (a.category || 'OPERATIONS') !== category) return false;
      if (actorFilter !== 'ALL' && a.actor !== actorFilter) return false;
      if (incidentFilter !== 'ALL' && a.incident_code !== incidentFilter) return false;
      if (q) {
        const hay = `${a.action} ${a.actor} ${a.target_id} ${a.details} ${a.reason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortDir === 'desc' ? list : [...list].reverse();
  }, [audit, query, category, actorFilter, incidentFilter, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `goldengrid-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Audit Explorer</h1>
          <p className="ops-ws-sub">
            Persistent SQLite event ledger. Select any row to inspect previous/new states, source and rationale.
          </p>
        </div>
        <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={handleExportJson} disabled={filtered.length === 0}>
          <Download size={14} /> Export JSON ({filtered.length})
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="ops-surface" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '2 1 220px' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--ops-text-muted)' }} />
          <input
            type="text"
            aria-label="Search audit events"
            placeholder="Search actor, event, target or details..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            style={{ width: '100%', padding: '8px 10px 8px 30px', borderRadius: 6, border: '1px solid var(--ops-divider-strong)', fontSize: '0.86rem' }}
          />
        </div>

        <select aria-label="Filter by category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(0); }} style={selStyle}>
          {categories.map((c) => <option key={c} value={c}>Category: {c}</option>)}
        </select>

        <select aria-label="Filter by actor" value={actorFilter} onChange={(e) => { setActorFilter(e.target.value); setPage(0); }} style={selStyle}>
          {actors.map((a) => <option key={a} value={a}>Actor: {a}</option>)}
        </select>

        <select aria-label="Filter by incident" value={incidentFilter} onChange={(e) => { setIncidentFilter(e.target.value); setPage(0); }} style={selStyle}>
          {incidents.map((inc) => <option key={inc} value={inc}>Incident: {inc}</option>)}
        </select>

        <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}>
          Sort: {sortDir === 'desc' ? 'Newest' : 'Oldest'}
        </button>
      </div>

      {/* Audit Table */}
      <div className="ops-surface" style={{ overflowX: 'auto' }}>
        <table className="ops-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Actor</th>
              <th>Event</th>
              <th>Related Entity</th>
              <th>Outcome</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: 'var(--ops-text-secondary)', padding: 24 }}>
                  No audit events match the active filters.
                </td>
              </tr>
            ) : (
              pageItems.map((row) => (
                <tr key={row.id} onClick={() => setSelected(row)} style={{ cursor: 'pointer' }}>
                  <td className="gg-mono" style={{ whiteSpace: 'nowrap' }}>{new Date(row.timestamp).toLocaleTimeString()}</td>
                  <td>{row.actor} <span style={{ color: 'var(--ops-text-muted)', fontSize: '0.78rem' }}>({row.role})</span></td>
                  <td><strong>{row.action.replace(/_/g, ' ')}</strong></td>
                  <td className="gg-mono">{row.target_id}</td>
                  <td>{row.details}{row.reason ? ` — Reason: ${row.reason}` : ''}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--ops-divider)', fontSize: '0.82rem' }}>
          <span>Page {page + 1} of {totalPages} ({filtered.length} records)</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Prev</button>
            <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {/* Audit Detail Drawer */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Audit Event Details"
          style={{ position: 'fixed', inset: 0, background: 'rgba(24,45,54,0.35)', display: 'flex', justifyContent: 'flex-end', zIndex: 180 }}
          onClick={() => setSelected(null)}
        >
          <div className="ops-surface" style={{ width: 'min(420px, 94vw)', height: '100%', padding: 22, borderRadius: 0, overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--ops-divider)', paddingBottom: 12, marginBottom: 16 }}>
              <div>
                <div className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--ops-text-muted)' }}>{selected.id}</div>
                <h2 className="ops-section-h">{selected.action.replace(/_/g, ' ')}</h2>
              </div>
              <button type="button" aria-label="Close detail drawer" onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <dl style={{ display: 'grid', gap: 10, margin: 0, fontSize: '0.86rem' }}>
              {[
                ['Timestamp', new Date(selected.timestamp).toISOString()],
                ['Category', selected.category || 'OPERATIONS'],
                ['Actor / Role', `${selected.actor} (${selected.role})`],
                ['Related Entity', selected.target_id],
                ['Related Incident', selected.incident_code || 'None'],
                ['Previous State', selected.previous_state || '—'],
                ['New State', selected.new_state || '—'],
                ['Source', selected.source || 'GoldenGrid Server'],
                ['Details', selected.details],
                ['Reason', selected.reason || '—'],
              ].map(([k, v]) => (
                <div key={k} style={{ borderBottom: '1px solid var(--ops-divider)', paddingBottom: 8 }}>
                  <dt className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--ops-text-muted)' }}>{k}</dt>
                  <dd style={{ margin: '2px 0 0', fontWeight: 500, wordBreak: 'break-word' }}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}

const selStyle = {
  padding: '8px 10px',
  borderRadius: 6,
  border: '1px solid var(--ops-divider-strong)',
  background: '#FFFFFF',
  fontSize: '0.84rem',
};
