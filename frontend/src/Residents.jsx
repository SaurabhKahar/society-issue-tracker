import { useEffect, useState } from 'react';
import { getResidents, decideResident } from './api';

const FILTERS = [
  ['pending', 'Pending'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
];

function Detail({ label, value }) {
  return (
    <div className="detail-item">
      <span className="detail-label">{label}</span>
      <span>{value || <em className="muted">Not provided</em>}</span>
    </div>
  );
}

function Residents({ token }) {
  const [filter, setFilter] = useState('pending');
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    setLoading(true);
    setOpenId(null);
    getResidents(token, filter)
      .then(setResidents)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token, filter]);

  async function handleDecision(id, action) {
    setError('');
    try {
      await decideResident(token, id, action);
      setResidents(await getResidents(token, filter));
    } catch (err) {
      setError(err.message);
    }
  }

  const visible = residents.filter((r) =>
    `${r.username} ${r.full_name} ${r.flat_number}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <section className="panel">
      <h2>Residents</h2>

      <div className="filter-buttons">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            className={filter === value ? 'chip active' : 'chip'}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <input
        placeholder="Search by name, username or flat..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && residents.length === 0 && (
        <p className="muted">No {filter} residents.</p>
      )}
      {!loading && residents.length > 0 && visible.length === 0 && (
        <p className="muted">No residents match your search.</p>
      )}

      {visible.map((r) => (
        <div key={r.id} className="resident-card">
          <div className="resident-row">
            <div>
              <strong>{r.full_name || r.username}</strong>
              {r.flat_number && <span className="tag">Flat {r.flat_number}</span>}
              {r.resident_type && <span className="tag">{r.resident_type}</span>}
              <div className="muted">
                Login: {r.username} · Signed up {new Date(r.joined).toLocaleDateString()}
                {r.decided_by
                  ? ` · Decided by ${r.decided_by}`
                  : r.status === 'approved' && ' · Existing resident'}
              </div>
            </div>
            <div className="resident-actions">
              <button
                className="btn-link"
                onClick={() => setOpenId(openId === r.id ? null : r.id)}
              >
                {openId === r.id ? 'Hide details' : 'View details'}
              </button>
              {r.status !== 'approved' && (
                <button className="btn-approve" onClick={() => handleDecision(r.id, 'approve')}>
                  Approve
                </button>
              )}
              {r.status !== 'rejected' && (
                <button className="btn-danger" onClick={() => handleDecision(r.id, 'reject')}>
                  Reject
                </button>
              )}
            </div>
          </div>

          {openId === r.id && (
            <div className="detail-grid">
              <Detail label="Full name" value={r.full_name} />
              <Detail label="Username" value={r.username} />
              <Detail label="Flat number" value={r.flat_number} />
              <Detail label="Phone" value={r.phone} />
              <Detail label="Owner or Tenant" value={r.resident_type} />
              <Detail label="Email" value={r.email} />
              <Detail label="Signed up" value={new Date(r.joined).toLocaleString()} />
              <Detail
                label="Decision"
                value={
                  r.decided_at
                    ? `${r.status} by ${r.decided_by} on ${new Date(r.decided_at).toLocaleString()}`
                    : r.status
                }
              />
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

export default Residents;