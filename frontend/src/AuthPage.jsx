import { useState } from 'react';
import { authRequest } from './api';
import LoginBackground from './LoginBackground';

const EMPTY_DETAILS = {
  full_name: '',
  flat_number: '',
  phone: '',
  resident_type: '',
  email: '',
};

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [details, setDetails] = useState(EMPTY_DETAILS);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);

  function setDetail(field, value) {
    setDetails({ ...details, [field]: value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    setError('');
    setNotice('');
    setLoading(true);
    setSlow(false);

    const slowTimer = setTimeout(() => setSlow(true), 4000);

    try {
      const data = await authRequest(mode, username, password, details);
      if (data.token) {
        onLogin(data);
      } else {
        setNotice(data.detail);
        setMode('login');
        setPassword('');
        setDetails(EMPTY_DETAILS);
        setShowPassword(false);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      clearTimeout(slowTimer);
      setLoading(false);
      setSlow(false);
    }
  }

  const buttonText = mode === 'login' ? 'Log in' : 'Sign up';
  const loadingText = mode === 'login' ? 'Logging in...' : 'Creating account...';

  return (
    <div className="login-page">
      <LoginBackground />

      <div className="card">
        <h1>Society Issue Tracker</h1>
        <h2>{mode === 'login' ? 'Log in' : 'Create an account'}</h2>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <>
              <input
                placeholder="Full name"
                value={details.full_name}
                onChange={(e) => setDetail('full_name', e.target.value)}
                disabled={loading}
                required
              />
              <input
                placeholder="Flat number (e.g. B-204)"
                value={details.flat_number}
                onChange={(e) => setDetail('flat_number', e.target.value)}
                disabled={loading}
                required
              />
              <input
                type="tel"
                inputMode="numeric"
                placeholder="Phone number (10 digits)"
                value={details.phone}
                onChange={(e) => setDetail('phone', e.target.value)}
                disabled={loading}
                required
              />
              <select
                value={details.resident_type}
                onChange={(e) => setDetail('resident_type', e.target.value)}
                disabled={loading}
                required
              >
                <option value="" disabled>Owner or Tenant?</option>
                <option value="owner">Owner</option>
                <option value="tenant">Tenant</option>
              </select>
              <input
                type="email"
                placeholder="Email address"
                value={details.email}
                onChange={(e) => setDetail('email', e.target.value)}
                disabled={loading}
                required
              />
              <p className="muted login-hint">
                Choose a login username below: at least 4 characters, letters,
                numbers, . _ - only, no spaces.
              </p>
            </>
          )}

          <input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            required
          />

          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
            <button
              type="button"
              className="toggle-password"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {notice && <p className="success">{notice}</p>}
          {error && <p className="error">{error}</p>}

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading && <span className="spinner" />}
            {loading ? loadingText : buttonText}
          </button>

          {slow && (
            <p className="slow-note">
              ⏳ The server was resting and is waking up. This can take up to a
              minute the first time. Please wait, don't refresh.
            </p>
          )}
        </form>

        <p>
          {mode === 'login' ? 'New here? ' : 'Already have an account? '}
          <a href="#" onClick={(e) => {
            e.preventDefault();
            if (loading) return;
            setError('');
            setNotice('');
            setShowPassword(false);
            setMode(mode === 'login' ? 'signup' : 'login');
          }}>
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </a>
        </p>
        {mode === 'signup' && (
          <p className="muted">
            Your details are used only by the society admin to verify residents.
            The admin approves new accounts before you can log in.
          </p>
        )}
      </div>
    </div>
  );
}

export default AuthPage;