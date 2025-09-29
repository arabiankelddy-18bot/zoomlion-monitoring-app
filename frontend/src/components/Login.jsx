import React, { useState } from 'react';
import { apiPost } from '../utils/api';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setErr(null);
    try {
      const res = await apiPost('/login', { email, password });
      onLogin(res.user, res.token);
    } catch (err) {
      setErr(err.message);
    }
  }

  return (
    <form className="login" onSubmit={submit}>
      <input value={email} onChange={e => setEmail(e.target.value)} placeholder="email" />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="password" />
      <button className="btn">Login</button>
      {err && <div className="error">{err}</div>}
    </form>
  );
}
