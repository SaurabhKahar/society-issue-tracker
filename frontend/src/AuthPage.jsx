import { useState } from 'react';
import { authRequest } from './api';
import LoginBackground from './LoginBackground';

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    setError('');
    setNotice('');
    setLoading(true);
    setSlow(false);

    // After 4 seconds, explain why it is taking long
    const slowTimer = setTimeout(() => setSlow(true), 4000);

    try {
      const data = await authRequest(mode, username, password);
      if (data.token) {
        onLogin(data);
      } else {
        setNotice(data.detail);
        setMode('login');
        setPassword('');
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
          <input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
          />

          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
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
            New accounts are checked by the society admin before you can log in.
            Tip: include your flat in the username, for example B204-rahul.
          </p>
        )}
      </div>
    </div>
  );
}

export default AuthPage;