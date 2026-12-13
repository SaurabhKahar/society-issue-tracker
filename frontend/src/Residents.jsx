import { useEffect, useState } from 'react';
import { getResidents, decideResident, resetResidentPassword } from './api';

const FILTERS = [
  ['pending', 'Pending'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
];

function Detail({ label, value, empty = 'Not provided' }) {
  return (
    <div className="detail-item">
      <span className="detail-label">{label}</span>
      <span>{value || <em className="muted">{empty}</em>}</span>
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
  const [temp, setTemp] = useState(null);
  const [copied, setCopied] = useState(false);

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

  async function handleReset(resident) {
    const name = resident.full_name || resident.username;
    const ok = window.confirm(
      `Reset the password for ${name}?\n\n` +
      'Their current password stops working immediately and they are signed out ' +
      'everywhere. You will get a temporary password to give them.'
    );
    if (!ok) return;

    setError('');
    setCopied(false);
    try {
      const result = await resetResidentPassword(token, resident.id);
      setTemp({ ...result, name, phone: resident.phone });
      setResidents(await getResidents(token, filter));
    } catch (err) {
      setError(err.message);
    }
  }

  async function copyTemp() {
    try {
      await navigator.clipboard.writeText(temp.temporary_password);
      setCopied(true);
    } catch {
      setCopied(false);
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

      {temp && (
        <div className="temp-box">
          <strong>Temporary password for {temp.name} ({temp.username})</strong>
          <div className="temp-code">{temp.temporary_password}</div>
          <p>
            This is shown <strong>only once</strong>. Before sharing it, confirm
            it is really the resident{temp.phone ? `, for example by calling ${temp.phone}` : ''}.
            They will be asked to choose a new password when they log in.
          </p>
          <div className="resident-actions">
            <button className="btn-outline" onClick={copyTemp}>
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button onClick={() => { setTemp(null); setCopied(false); }}>
              I have noted it
            </button>
          </div>
        </div>
      )}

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
              {r.must_change_password && (
                <span className="tag tag-warn">Temporary password pending</span>
              )}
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
              {r.status === 'approved' && (
                <button className="btn-outline" onClick={() => handleReset(r)}>
                  Reset password
                </button>
              )}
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
              <Detail
                label="Last password reset"
                empty="Never"
                value={
                  r.password_reset_at
                    ? `${new Date(r.password_reset_at).toLocaleString()} by ${r.password_reset_by || 'unknown'}`
                    : ''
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