import React, { useEffect, useState } from 'react';
import Login from './components/Login';
import DriverForm from './components/DriverForm';
import OperatorDashboard from './components/OperatorDashboard';
import ManagerDashboard from './components/ManagerDashboard';
import { apiGet } from './utils/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [bays, setBays] = useState([]);

  useEffect(() => {
    // load washing bays
    apiGet('/washing-bays').then(r => {
      if (r && r.washingBays) setBays(r.washingBays);
    });
    // restore token
    const tok = localStorage.getItem('zl_token');
    const userStr = localStorage.getItem('zl_user');
    if (tok && userStr) setUser(JSON.parse(userStr));
  }, []);

  function handleLogin(u, token) {
    localStorage.setItem('zl_token', token);
    localStorage.setItem('zl_user', JSON.stringify(u));
    setUser(u);
  }

  function handleLogout() {
    localStorage.removeItem('zl_token');
    localStorage.removeItem('zl_user');
    setUser(null);
  }

  return (
    <div className="container">
      <header className="header">
        <h1>Zoomlion Vehicle Monitor</h1>
        <div className="header-right">
          <DriverForm bays={bays} />
          {user ? (
            <div>
              <span className="user-badge">{user.name} ({user.role})</span>
              <button onClick={handleLogout} className="btn small">Logout</button>
            </div>
          ) : (
            <Login onLogin={handleLogin} />
          )}
        </div>
      </header>

      <main>
        {!user && (
          <section>
            <h2>Public Driver Form</h2>
            <p>Use the form at the top-right to submit a trip (mobile friendly).</p>
          </section>
        )}

        {user?.role === 'operator' && (
          <OperatorDashboard user={user} />
        )}

        {user?.role === 'manager' && (
          <ManagerDashboard user={user} />
        )}

        {!user && (
          <section className="note">
            <p>Manager login: <b>manager@zoomlion.com</b> / <b>password123</b></p>
            <p>Operator login: <b>operator@temabay.com</b> / <b>password123</b></p>
          </section>
        )}
      </main>

      <footer className="footer">
        <small>Built for Zoomlion — responsive web dashboard</small>
      </footer>
    </div>
  );
}
