import { useEffect, useState } from 'react';
import { getResidents, decideResident } from './api';

const FILTERS = [
  ['pending', 'Pending'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
];

function Residents({ token }) {
  const [filter, setFilter] = useState('pending');
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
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

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && residents.length === 0 && (
        <p className="muted">No {filter} residents.</p>
      )}

      {residents.map((r) => (
        <div key={r.id} className="resident-row">
          <div>
            <strong>{r.username}</strong>
            <div className="muted">
              Signed up {new Date(r.joined).toLocaleDateString()}
              {r.decided_by
                ? ` · Decided by ${r.decided_by}`
                : r.status === 'approved' && ' · Existing resident'}
            </div>
          </div>
          <div className="resident-actions">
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
      ))}
    </section>
  );
}

export default Residents;