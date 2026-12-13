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

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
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
    }
  }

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
          />

          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
          <button type="submit">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
        </form>

        <p>
          {mode === 'login' ? 'New here? ' : 'Already have an account? '}
          <a href="#" onClick={(e) => {
            e.preventDefault();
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