import { useState } from 'react';
import AuthPage from './AuthPage';
import Dashboard from './Dashboard';
import ChangePassword from './ChangePassword';

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  function handleLogin(userData) {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }

  function handleLogout() {
    localStorage.removeItem('user');
    setUser(null);
  }

  if (!user) {
    return <AuthPage onLogin={handleLogin} />;
  }

  if (user.must_change_password) {
    return (
      <ChangePassword
        token={user.token}
        forced
        onDone={handleLogin}
        onLogout={handleLogout}
      />
    );
  }

  return <Dashboard user={user} onLogout={handleLogout} onUserUpdate={handleLogin} />;
}

export default App;