import { supabase } from './supabase';

/**
 * `install`: an iPhone or iPad only allows notifications once Daybook is on the Home Screen.
 * `blocked`: refused before, which only the device's own settings can change.
 */
export type PushState = 'install' | 'unsupported' | 'blocked' | 'off' | 'on';

const timeLimit = () => AbortSignal.timeout(15_000);
// An iPad says it is a Mac, but Macs have no touch screen.
const isApplePhone = () => /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const currentSubscription = async () =>
  (await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription()) ?? null;

export async function getPushState(): Promise<PushState> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return isApplePhone() && !window.matchMedia('(display-mode: standalone)').matches ? 'install' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'blocked';
  return (await currentSubscription()) ? 'on' : 'off';
}

async function callServer<T>(action: 'key' | 'test'): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>('push', { body: { action }, signal: timeLimit() });
  if (error || !data) throw error ?? new Error('No answer');
  return data;
}

async function save(subscription: PushSubscription): Promise<void> {
  const { endpoint, keys } = subscription.toJSON();
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert(
      {
        endpoint,
        p256dh: keys?.p256dh,
        auth: keys?.auth,
        time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        seen_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,endpoint' },
    )
    .abortSignal(timeLimit());
  if (error) throw new Error(error.message);
}

const toBytes = (base64url: string) =>
  Uint8Array.from(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Must run straight from a tap, or the iPhone will not ask for permission. */
export async function turnOnPush(): Promise<PushState> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'blocked' : 'off';
  const { key } = await callServer<{ key: string }>('key');
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) throw new Error('No service worker');
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key) });
  try {
    await save(subscription);
  } catch (error) {
    await subscription.unsubscribe(); // so it does not look turned on
    throw error;
  }
  return 'on';
}

/** Works offline too: the address stops working, and the server removes it when it next tries. */
export async function turnOffPush(): Promise<void> {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
    .abortSignal(AbortSignal.timeout(5000)).then(undefined, () => undefined);
  await subscription.unsubscribe();
}

/** Keeps the saved address and time zone right, for example after travelling. */
export async function refreshPush(): Promise<void> {
  const subscription = await currentSubscription();
  if (subscription) await save(subscription);
}

/** Returns how many devices it was sent to. */
export async function sendTestPush(): Promise<number> {
  const { sent, failed } = await callServer<{ sent: number; failed: number[] }>('test');
  if (!sent && failed.length) throw new Error(`Push service answered ${failed.join(', ')}`);
  return sent;
}
