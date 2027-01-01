import { CircleAlert, Eye, EyeOff, NotebookPen } from 'lucide-react';
import { useState } from 'react';
import { logIn, type User } from '../data/auth';

export function LoginScreen({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <main className="app login">
      <div className="app-icon"><NotebookPen size={30} aria-hidden /></div>
      <h1>Welcome back</h1>
      <p className="hint">Log in to see your day</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          setBusy(true);
          const result = await logIn(email, password).catch(() => 'Could not log in. Try again.');
          setBusy(false);
          if (typeof result === 'string') setError(result);
          else onLogin(result);
        }}
      >
        <label className="field">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
          />
        </label>
        <label className="field" htmlFor="password">Password</label>
        <div className="field password">
          <input
            id="password"
            type={visible ? 'text' : 'password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
          />
          <button
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
          </button>
        </div>
        {error ? (
          <p className="login-error" role="alert"><CircleAlert size={18} aria-hidden /> {error}</p>
        ) : null}
        <button type="submit" className="primary" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="hint">You stay logged in on this device</p>
    </main>
  );
}
