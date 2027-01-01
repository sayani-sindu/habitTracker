import type { User as AccountUser } from '@supabase/supabase-js';
import { ensureSamples } from './db';
import { turnOffPush } from './push';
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
    if (error.code === 'email_not_confirmed') return 'Confirm your email first. Open the link we sent you.';
    if (error.status === 429) return 'Too many tries. Wait a minute and try again.';
    return 'Could not log in. Check your connection and try again.';
  }
  return enter(data.user);
}

/** Opens an account on this device. */
async function enter(account: AccountUser): Promise<User | string> {
  const owner = await getOwner();
  if (owner && owner !== account.id) {
    await endSession();
    return 'This device has another account’s data. Log in with that account.';
  }
  if (!owner) await ensureSamples();
  await setOwner(account.id);
  const user = { id: account.id, email: account.email ?? '' };
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export const MIN_PASSWORD = 8;

/** Returns the user, the address that must be confirmed first, or a message to show. */
export async function register(email: string, password: string): Promise<User | { confirm: string } | string> {
  const address = email.trim();
  const { data, error } = await supabase.auth.signUp({
    email: address,
    password,
    options: { emailRedirectTo: `${window.location.origin}/login` },
  });
  if (error) {
    if (error.code === 'signup_disabled') return 'New accounts are closed at the moment.';
    if (error.code === 'user_already_exists') return 'This email already has an account. Log in instead.';
    if (error.code === 'weak_password') return 'Choose a stronger password.';
    if (error.code === 'email_address_invalid') return 'Check the email address.';
    if (error.status === 429) return 'Too many tries. Wait a while and try again.';
    return 'Could not create the account. Check your connection and try again.';
  }
  return data.session && data.user ? enter(data.user) : { confirm: address };
}

/** Logs out and removes this account's data from the device. */
export async function logOut(): Promise<void> {
  await turnOffPush().catch(() => undefined); // needs the login, so it comes first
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
