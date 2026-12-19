import { useEffect, useState } from 'react';
import { getContacts, createContact, updateContact } from './api';

const CATEGORIES = [
  ['emergency', '🚨 Emergency'],
  ['security', '🛡️ Security'],
  ['lift', '🛗 Lift service'],
  ['plumber', '🚰 Plumber'],
  ['electrician', '💡 Electrician'],
  ['cleaning', '🧹 Cleaning'],
  ['other', '📞 Other'],
];

const EMPTY = { name: '', category: 'other', phone: '', note: '' };

function Directory({ token, isStaff }) {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getContacts(token)
      .then(setContacts)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  function setField(field, value) {
    setForm({ ...form, [field]: value });
  }

  function startAdd() {
    setEditId(null);
    setForm(EMPTY);
    setShowForm(true);
  }

  function startEdit(contact) {
    setEditId(contact.id);
    setForm({
      name: contact.name,
      category: contact.category,
      phone: contact.phone,
      note: contact.note,
    });
    setShowForm(true);
  }

  function cancel() {
    setShowForm(false);
    setEditId(null);
    setForm(EMPTY);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editId) {
        await updateContact(token, editId, form);
      } else {
        await createContact(token, form);
      }
      cancel();
      setContacts(await getContacts(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(contact) {
    setError('');
    try {
      await updateContact(token, contact.id, { is_active: !contact.is_active });
      setContacts(await getContacts(token));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="panel">
      <h2>Emergency and vendor directory</h2>
      <p className="muted">
        {isStaff
          ? 'Hidden contacts are not shown to residents, and nothing is deleted.'
          : 'Tap a number to call from your phone.'}
      </p>

      {error && <p className="error">{error}</p>}

      {isStaff && !showForm && (
        <button className="btn-outline announce-btn" onClick={startAdd}>
          + Add contact
        </button>
      )}

      {isStaff && showForm && (
        <form className="poll" onSubmit={handleSubmit}>
          <label className="field-label">Name</label>
          <input
            value={form.name}
            maxLength={100}
            onChange={(e) => setField('name', e.target.value)}
            placeholder="e.g. Ramesh (plumber)"
            required
          />

          <label className="field-label">Category</label>
          <select value={form.category} onChange={(e) => setField('category', e.target.value)}>
            {CATEGORIES.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>

          <label className="field-label">Phone</label>
          <input
            type="tel"
            value={form.phone}
            maxLength={20}
            onChange={(e) => setField('phone', e.target.value)}
            placeholder="e.g. 9876543210 or 112"
            required
          />

          <label className="field-label">Note (optional)</label>
          <input
            value={form.note}
            maxLength={200}
            onChange={(e) => setField('note', e.target.value)}
            placeholder="e.g. Available 9 am to 6 pm"
          />

          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : editId ? 'Save changes' : 'Add contact'}
          </button>{' '}
          <button type="button" className="btn-link" onClick={cancel}>
            Cancel
          </button>
        </form>
      )}

      {loading && <p className="muted">Loading...</p>}
      {!loading && contacts.length === 0 && <p className="muted">No contacts yet.</p>}

      {CATEGORIES.map(([value, label]) => {
        const items = contacts.filter((c) => c.category === value);
        if (items.length === 0) return null;
        return (
          <div key={value} className="dir-group">
            <h3>{label}</h3>
            {items.map((c) => (
              <div key={c.id} className={c.is_active ? 'contact' : 'contact hidden'}>
                <div>
                  <strong>{c.name}</strong>
                  {!c.is_active && <span className="tag tag-warn">Hidden from residents</span>}
                  {c.note && <div className="muted">{c.note}</div>}
                </div>
                <div className="contact-actions">
                  <a className="call-link" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}>
                    📞 {c.phone}
                  </a>
                  {isStaff && (
                    <>
                      <button className="btn-link" onClick={() => startEdit(c)}>Edit</button>
                      <button className="btn-link" onClick={() => toggleActive(c)}>
                        {c.is_active ? 'Hide' : 'Show'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}

export default Directory;