import { useEffect, useState } from 'react';
import { getAnnouncements, createAnnouncement, endAnnouncement } from './api';

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function Announcements({ token, isStaff, view }) {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getAnnouncements(token)
      .then(setItems)
      .catch((err) => setError(err.message));
  }, [token, view]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      await createAnnouncement(token, {
        title,
        message,
        valid_until: validUntil ? new Date(validUntil).toISOString() : null,
      });
      setTitle('');
      setMessage('');
      setValidUntil('');
      setShowForm(false);
      setItems(await getAnnouncements(token));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleEnd(id) {
    if (!window.confirm('End this announcement? It will move to Past announcements.')) return;
    setError('');
    try {
      await endAnnouncement(token, id);
      setItems(await getAnnouncements(token));
    } catch (err) {
      setError(err.message);
    }
  }

  const active = items.filter((a) => a.status === 'active');
  const past = items.filter((a) => a.status !== 'active');

  if (view === 'past') {
    return (
      <section className="panel">
        <h2>Past announcements</h2>
        {error && <p className="error">{error}</p>}
        {past.length === 0 && <p className="muted">No past announcements.</p>}
        {past.map((a) => (
          <div key={a.id} className="announcement past">
            <strong>📢 {a.title}</strong>
            <span className="badge withdrawn">
              {a.status === 'ended' ? 'Ended' : 'Expired'}
            </span>
            <p>{a.message}</p>
            <small>
              Posted by {a.created_by} on {formatDate(a.created_at)}
              {a.status === 'ended' && a.ended_at && ` · Ended on ${formatDate(a.ended_at)}`}
              {a.status === 'expired' && a.valid_until && ` · Expired on ${formatDate(a.valid_until)}`}
            </small>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section className="announcements">
      {error && <p className="error">{error}</p>}

      {active.map((a) => (
        <div key={a.id} className="announcement">
          <div className="announcement-top">
            <strong>📢 {a.title}</strong>
            {isStaff && (
              <button className="btn-danger" onClick={() => handleEnd(a.id)}>
                End
              </button>
            )}
          </div>
          <p>{a.message}</p>
          <small>
            Posted by {a.created_by} on {formatDate(a.created_at)}
            {a.valid_until && ` · Valid until ${formatDate(a.valid_until)}`}
          </small>
        </div>
      ))}

      {isStaff && (
        <>
          {!showForm && (
            <button className="btn-outline announce-btn" onClick={() => setShowForm(true)}>
              + New announcement
            </button>
          )}
          {showForm && (
            <form className="panel" onSubmit={handleSubmit}>
              <h2>New announcement</h2>
              <input
                placeholder="Title (e.g. Water supply off)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <textarea
                placeholder="Details for residents"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
              <label className="muted">Valid until (optional)</label>
              <input
                type="datetime-local"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
              <button type="submit">Post announcement</button>{' '}
              <button type="button" className="btn-link" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}

export default Announcements;