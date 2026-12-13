import { useState } from 'react';
import { changePassword } from './api';

function ChangePassword({ token, forced = false, onDone, onLogout }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (next !== confirm) {
      setError('The new password and the confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      const data = await changePassword(token, current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setShow(false);
      if (!forced) setSuccess('Password changed. Your other logins were signed out.');
      onDone(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const form = (
    <form onSubmit={handleSubmit}>
      <label className="field-label">
        {forced ? 'Temporary password (from the admin)' : 'Current password'}
      </label>
      <input
        type={show ? 'text' : 'password'}
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        required
      />

      <label className="field-label">New password</label>
      <input
        type={show ? 'text' : 'password'}
        value={next}
        onChange={(e) => setNext(e.target.value)}
        required
      />

      <label className="field-label">Confirm new password</label>
      <input
        type={show ? 'text' : 'password'}
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        required
      />

      <label className="check-row">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Show passwords
      </label>

      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}

      <button type="submit" disabled={saving}>
        {saving ? 'Saving...' : 'Change password'}
      </button>
    </form>
  );

  if (forced) {
    return (
      <div className="card">
        <h1>Choose a new password</h1>
        <p className="muted">
          You signed in with a temporary password. Please choose your own password
          to continue. Use at least 8 characters, and avoid common passwords.
        </p>
        {form}
        <p>
          <a href="#" onClick={(e) => { e.preventDefault(); onLogout(); }}>
            Log out
          </a>
        </p>
      </div>
    );
  }

  return (
    <section className="panel">
      <h2>Change password</h2>
      <p className="muted">
        After you change it, you stay signed in here and your other devices are signed out.
      </p>
      {form}
    </section>
  );
}

export default ChangePassword;