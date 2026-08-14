import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { login, user, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@robotspace.in');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return (
      <section className="card narrow">
        <h2>Signed in as {user.name}</h2>
        <button className="btn" onClick={logout}>
          Log out
        </button>
      </section>
    );
  }

  return (
    <section className="card narrow">
      <h2>Sign in</h2>
      <form onSubmit={onSubmit}>
        <label>
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </label>
        <label>
          Password
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="muted small">
        Demo users: admin@robotspace.in / admin123 · supervisor@robotspace.in / super123 ·
        operator@robotspace.in / operator123
      </p>
    </section>
  );
}
