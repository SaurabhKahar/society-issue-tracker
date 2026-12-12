import { useEffect, useState } from 'react';
import { getHistory } from './api';

const LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  withdrawn: 'Withdrawn',
};

function History({ issue, token }) {
  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getHistory(token, issue.id)
      .then(setChanges)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token, issue.id, issue.status]);

  return (
    <div className="history">
      {loading && <p className="muted">Loading history...</p>}
      {error && <p className="error">{error}</p>}

      <div className="history-item">
        <span className="history-time">{new Date(issue.created_at).toLocaleString()}</span>
        <span>Reported by <strong>{issue.reported_by}</strong></span>
      </div>

      {changes.map((c) => (
        <div key={c.id} className="history-item">
          <span className="history-time">{new Date(c.created_at).toLocaleString()}</span>
          <span>
            <strong>{c.changed_by}</strong> changed status:{' '}
            {LABELS[c.old_status]} → {LABELS[c.new_status]}
          </span>
        </div>
      ))}

      {!loading && changes.length === 0 && (
        <p className="muted">No status changes yet.</p>
      )}
    </div>
  );
}

export default History;