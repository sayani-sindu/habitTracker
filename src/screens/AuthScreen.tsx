import { CircleAlert, CircleCheck, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Brand } from '../components/Brand';
import { HabitWeek } from '../site/HabitWeek';
import { Link } from '../components/Link';
import { logIn, MIN_PASSWORD, register, type User } from '../data/auth';

type Props = { mode: 'login' | 'register'; onLogin: (user: User) => void };

/** The link in the confirmation email comes back here with its result after the #. */
function readEmailLink(): { text: string; ok: boolean } | null {
  const result = new URLSearchParams(window.location.hash.slice(1));
  if (result.has('error')) return { ok: false, text: 'That link has expired or was already used. Try logging in.' };
  if (result.has('access_token')) return { ok: true, text: 'Email confirmed. Log in to start.' };
  return null;
}

export function AuthScreen({ mode, onLogin }: Props) {
  const isNew = mode === 'register';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(readEmailLink);

  return (
    <div className="auth">
      <aside>
        <Link href="/" className="auth-home" aria-label="Daybook home"><Brand /></Link>
        <p className="auth-line">{isNew ? 'Your first page is waiting' : 'Pick up where you left off'}</p>
        <HabitWeek />
      </aside>
      <main>
        <h1>{isNew ? 'Create your account' : 'Welcome back'}</h1>
        <p className="hint">{isNew ? 'All you need is an email and a password.' : 'Log in to see your day.'}</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setMessage(null);
            setBusy(true);
            const result = await (isNew ? register : logIn)(email, password).catch(() => 'Something went wrong. Try again.');
            setBusy(false);
            if (typeof result === 'string') setMessage({ ok: false, text: result });
            else if ('confirm' in result) setMessage({ ok: true, text: `Check ${result.confirm} and open the link to confirm your account.` });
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
              minLength={isNew ? MIN_PASSWORD : undefined}
              aria-describedby={isNew ? 'password-hint' : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isNew ? 'new-password' : 'current-password'}
              autoCapitalize="none"
              autoCorrect="off"
            />
            <button
              type="button"
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
          {isNew ? <p className="hint password-hint" id="password-hint">At least {MIN_PASSWORD} characters</p> : null}
          {message ? (
            <p className="auth-message" data-ok={message.ok} role={message.ok ? 'status' : 'alert'}>
              {message.ok ? <CircleCheck size={17} aria-hidden /> : <CircleAlert size={17} aria-hidden />}
              {message.text}
            </p>
          ) : null}
          <button type="submit" className="primary" disabled={busy}>
            {isNew ? (busy ? 'Creating…' : 'Create account') : busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">
          {isNew ? 'Already have an account?' : 'New to Daybook?'}{' '}
          <Link href={isNew ? '/login' : '/register'}>{isNew ? 'Log in' : 'Register'}</Link>
        </p>
      </main>
    </div>
  );
}
