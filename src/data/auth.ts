import { clearDevice, getOwner, setOwner } from './sync';
import { AUTH_STORAGE_KEY, supabase } from './supabase';

export type User = { id: string; email: string };

/**
 * Who is logged in on this phone. Kept apart from the Supabase session, which cannot be renewed
 * offline: the app must still open without a connection.
 */
const USER_KEY = 'daybook:user';

export function savedUser(): User | null {
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY) ?? 'null') as Partial<User> | null;
    return user?.id && user.email ? { id: user.id, email: user.email } : null;
  } catch {
    return null;
  }
}

async function endSession(): Promise<void> {
  localStorage.removeItem(USER_KEY);
  await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
  localStorage.removeItem(AUTH_STORAGE_KEY); // in case signing out failed offline
}

/** Returns the user, or a message to show. */
export async function logIn(email: string, password: string): Promise<User | string> {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    if (error.code === 'invalid_credentials') return 'Email or password is wrong. Try again.';
    if (error.status === 429) return 'Too many tries. Wait a minute and try again.';
    return 'Could not log in. Check your connection and try again.';
  }
  const owner = await getOwner();
  if (owner && owner !== data.user.id) {
    await endSession();
    return 'This device has another account’s data. Log in with that account.';
  }
  await setOwner(data.user.id);
  const user = { id: data.user.id, email: data.user.email ?? email.trim() };
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

/** Logs out and removes this account's data from the device. */
export async function logOut(): Promise<void> {
  await endSession();
  await clearDevice();
}

/** The login is no longer valid, for example after a password change. Data stays on the device. */
export const forgetUser = () => localStorage.removeItem(USER_KEY);

export type SessionState = 'ok' | 'unavailable' | 'ended';

export async function checkSession(): Promise<SessionState> {
  const { data, error } = await supabase.auth.getSession();
  if (data.session) return 'ok';
  // A failed renewal keeps the saved session. If it is gone, the server refused it.
  return error && localStorage.getItem(AUTH_STORAGE_KEY) ? 'unavailable' : 'ended';
}
