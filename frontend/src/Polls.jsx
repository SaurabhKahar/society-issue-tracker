import { useEffect, useState } from 'react';
import { getPolls, createPoll, votePoll, endPoll } from './api';

const STATUS_TEXT = {
  active: 'Open for voting',
  closed: 'Voting time is over',
  ended: 'Ended by admin',
};

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function Results({ poll }) {
  const total = poll.total_votes || 0;
  return (
    <div>
      {poll.options.map((option) => {
        const pct = total ? Math.round((option.votes / total) * 100) : 0;
        const mine = poll.my_vote === option.id;
        return (
          <div key={option.id} className="poll-row">
            <div className="poll-row-top">
              <span>
                {option.text}
                {mine && <strong className="your-vote"> ✓ your vote</strong>}
              </span>
              <span>{option.votes} · {pct}%</span>
            </div>
            <div className="poll-bar">
              <div className={mine ? 'mine' : ''} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
      <small className="muted">
        {total} vote{total === 1 ? '' : 's'}
      </small>
    </div>
  );
}

function PollCard({ poll, token, isStaff, onChange }) {
  const [choice, setChoice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const canVote = !isStaff && poll.status === 'active' && poll.my_vote === null;

  async function handleVote(event) {
    event.preventDefault();
    if (!choice) {
      setError('Please choose an option.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      onChange(await votePoll(token, poll.id, choice));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleEnd() {
    if (!window.confirm('End this poll? Nobody can vote after this. The results stay visible.')) {
      return;
    }
    setError('');
    try {
      onChange(await endPoll(token, poll.id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className={poll.status === 'active' ? 'poll' : 'poll past'}>
      <div className="poll-head">
        <strong>{poll.question}</strong>
        <span className={poll.status === 'active' ? 'badge resolved' : 'badge withdrawn'}>
          {STATUS_TEXT[poll.status]}
        </span>
      </div>
      <small className="muted">
        Posted by {poll.created_by} on {formatDate(poll.created_at)}
        {poll.closes_at && poll.status === 'active' && ` · Closes ${formatDate(poll.closes_at)}`}
        {poll.status === 'closed' && ` · Closed ${formatDate(poll.closes_at)}`}
        {poll.status === 'ended' && poll.ended_at && ` · Ended ${formatDate(poll.ended_at)}`}
      </small>

      <div className="poll-body">
        {canVote ? (
          <form onSubmit={handleVote}>
            {poll.options.map((option) => (
              <label
                key={option.id}
                className={choice === option.id ? 'poll-option chosen' : 'poll-option'}
              >
                <input
                  type="radio"
                  name={`poll-${poll.id}`}
                  checked={choice === option.id}
                  onChange={() => setChoice(option.id)}
                />
                {option.text}
              </label>
            ))}
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Vote'}
            </button>
            <p className="muted">You can vote once and cannot change it.</p>
          </form>
        ) : poll.show_results ? (
          <Results poll={poll} />
        ) : (
          <p className="muted">Results are shown after voting.</p>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {isStaff && poll.status === 'active' && (
        <button className="btn-danger" onClick={handleEnd}>End poll</button>
      )}
    </div>
  );
}

function Polls({ token, isStaff }) {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [closesAt, setClosesAt] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getPolls(token)
      .then(setPolls)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  function replacePoll(updated) {
    setPolls((list) => list.map((p) => (p.id === updated.id ? updated : p)));
  }

  function setOption(index, value) {
    setOptions(options.map((o, i) => (i === index ? value : o)));
  }

  async function handleCreate(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await createPoll(token, {
        question,
        options: options.filter((o) => o.trim()),
        closes_at: closesAt ? new Date(closesAt).toISOString() : null,
      });
      setQuestion('');
      setOptions(['', '']);
      setClosesAt('');
      setShowForm(false);
      setPolls(await getPolls(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const active = polls.filter((p) => p.status === 'active');
  const past = polls.filter((p) => p.status !== 'active');

  return (
    <section className="panel">
      <h2>Polls</h2>
      <p className="muted">
        Each resident votes once. The app never shows who voted for what.
      </p>

      {error && <p className="error">{error}</p>}

      {isStaff && !showForm && (
        <button className="btn-outline announce-btn" onClick={() => setShowForm(true)}>
          + New poll
        </button>
      )}

      {isStaff && showForm && (
        <form className="poll" onSubmit={handleCreate}>
          <label className="field-label">Question</label>
          <input
            value={question}
            maxLength={250}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Should we repaint the building this year?"
            required
          />

          <label className="field-label">Options (2 to 6)</label>
          {options.map((option, index) => (
            <div key={index} className="option-row">
              <input
                value={option}
                maxLength={150}
                onChange={(e) => setOption(index, e.target.value)}
                placeholder={`Option ${index + 1}`}
              />
              {options.length > 2 && (
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => setOptions(options.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          {options.length < 6 && (
            <button type="button" className="btn-link" onClick={() => setOptions([...options, ''])}>
              + Add option
            </button>
          )}

          <label className="field-label">Closes at (optional)</label>
          <input
            type="datetime-local"
            value={closesAt}
            onChange={(e) => setClosesAt(e.target.value)}
          />

          <button type="submit" disabled={saving}>
            {saving ? 'Posting...' : 'Post poll'}
          </button>{' '}
          <button type="button" className="btn-link" onClick={() => setShowForm(false)}>
            Cancel
          </button>
        </form>
      )}

      {loading && <p className="muted">Loading polls...</p>}
      {!loading && polls.length === 0 && <p className="muted">No polls yet.</p>}

      {active.map((poll) => (
        <PollCard key={poll.id} poll={poll} token={token} isStaff={isStaff} onChange={replacePoll} />
      ))}

      {past.length > 0 && <h3 className="poll-section">Past polls</h3>}
      {past.map((poll) => (
        <PollCard key={poll.id} poll={poll} token={token} isStaff={isStaff} onChange={replacePoll} />
      ))}
    </section>
  );
}

export default Polls;