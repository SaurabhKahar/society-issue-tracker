import { useEffect, useState } from 'react';
import { getProfile, updateProfile } from './api';

const EMPTY = {
  full_name: '',
  flat_number: '',
  phone: '',
  resident_type: '',
  email: '',
};

function MyProfile({ token, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [username, setUsername] = useState('');
  const [flatLocked, setFlatLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    getProfile(token)
      .then((p) => {
        setUsername(p.username);
        setFlatLocked(Boolean(p.flat_number));
        setForm({
          full_name: p.full_name,
          flat_number: p.flat_number,
          phone: p.phone,
          resident_type: p.resident_type,
          email: p.email,
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  function setField(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const body = { ...form };
      if (flatLocked) delete body.flat_number;
      const saved = await updateProfile(token, body);
      setForm({
        full_name: saved.full_name,
        flat_number: saved.flat_number,
        phone: saved.phone,
        resident_type: saved.resident_type,
        email: saved.email,
      });
      setFlatLocked(Boolean(saved.flat_number));
      setSuccess('Profile saved.');
      setTimeout(() => setSuccess(''), 3000);
      if (onSaved) onSaved(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="panel">
        <p className="muted">Loading your profile...</p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2>My profile</h2>
      <p className="muted">
        Only the society admin can see these details. Your login username is{' '}
        <strong>{username}</strong> and it cannot be changed here.
      </p>

      <form onSubmit={handleSubmit}>
        <label className="field-label">Full name</label>
        <input
          value={form.full_name}
          onChange={(e) => setField('full_name', e.target.value)}
          required
        />

        <label className="field-label">Flat number</label>
        <input
          value={form.flat_number}
          onChange={(e) => setField('flat_number', e.target.value)}
          disabled={flatLocked}
          placeholder="e.g. B-204"
          required
        />
        {flatLocked && (
          <p className="muted field-note">
            Only the admin can change the flat number.
          </p>
        )}

        <label className="field-label">Phone number</label>
        <input
          type="tel"
          inputMode="numeric"
          value={form.phone}
          onChange={(e) => setField('phone', e.target.value)}
          placeholder="10 digits"
          required
        />

        <label className="field-label">Owner or Tenant</label>
        <select
          value={form.resident_type}
          onChange={(e) => setField('resident_type', e.target.value)}
          required
        >
          <option value="" disabled>Choose one</option>
          <option value="owner">Owner</option>
          <option value="tenant">Tenant</option>
        </select>

        <label className="field-label">Email</label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => setField('email', e.target.value)}
          required
        />

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>
    </section>
  );
}

export default MyProfile;