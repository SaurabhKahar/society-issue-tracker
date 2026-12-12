import { useEffect, useState } from 'react';
import { getSocietyIssues, toggleMeToo } from './api';

function SocietyIssues({ token }) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getSocietyIssues(token)
      .then(setIssues)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleClick(id) {
    setError('');
    try {
      await toggleMeToo(token, id);
      setIssues(await getSocietyIssues(token));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="panel">
      <h2>Issues in your society</h2>
      <p className="muted">
        Facing the same problem? Click <strong>Me too</strong> so the admin knows how many people are affected.
      </p>
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && issues.length === 0 && (
        <p className="muted">No active issues from other residents.</p>
      )}
      {issues.map((issue) => (
        <div key={issue.id} className="issue">
          <div className="issue-top">
            <strong>{issue.title}</strong>
            <span className={`badge ${issue.status}`}>
              {issue.status === 'in_progress' ? 'In Progress' : 'Open'}
            </span>
          </div>
          <div className="issue-meta">
            <span className="tag">{issue.category}</span>
            {issue.location && <span className="tag">📍 {issue.location}</span>}
            <span>👍 {issue.me_too_count} affected</span>
            <button
              className={issue.i_said_me_too ? 'btn-done' : 'btn-outline'}
              onClick={() => handleClick(issue.id)}
            >
              {issue.i_said_me_too ? '✓ Me too' : 'Me too'}
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

export default SocietyIssues;