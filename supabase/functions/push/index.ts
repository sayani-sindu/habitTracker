// Sends notifications. Runs on Supabase, not in the app. To deploy: paste this file into
// Edge Functions > Deploy a new function > Via Editor, and name the function `push`.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

/** Supabase provides both values. Newer projects may only have the second kind of key. */
function serverKey(): string {
  const old = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (old) return old;
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
  return keys.default ?? Object.values(keys)[0] ?? '';
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), { auth: { persistSession: false } });

/** Shown to Apple and Google as the sender. */
const CONTACT = 'https://daybook-habits.vercel.app';
/** The address comes from the app, so only real push services are ever called. */
const SERVICES = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Content-Type': 'application/json',
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });

type Keys = { public_key: string; private_key: string };

/** Made once, on first use, and kept where only this function can read it. */
async function pushKeys(): Promise<Keys> {
  const read = async () => {
    const { data, error } = await db.from('push_keys').select('public_key, private_key').maybeSingle();
    if (error) throw new Error(error.message);
    return data as Keys | null;
  };
  const saved = await read();
  if (saved) return saved;
  const made = webpush.generateVAPIDKeys();
  // If two requests get here together, the first one's keys are kept and both use them.
  const { error } = await db.from('push_keys')
    .upsert({ id: 1, public_key: made.publicKey, private_key: made.privateKey }, { onConflict: 'id', ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  return (await read())!;
}

type Message = { title: string; body: string };

async function send(userId: string, message: Message) {
  const keys = await pushKeys();
  const { data, error } = await db.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', userId).limit(20);
  if (error) throw new Error(error.message);
  const results = await Promise.all(data.map(async ({ endpoint, p256dh, auth }) => {
    if (!SERVICES.test(endpoint)) return 0;
    const request = webpush.generateRequestDetails({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), {
      vapidDetails: { subject: CONTACT, publicKey: keys.public_key, privateKey: keys.private_key },
      TTL: 3600,
      urgency: 'high',
    });
    const { status } = await fetch(request.endpoint, {
      method: 'POST', headers: request.headers as Record<string, string>, body: request.body, signal: AbortSignal.timeout(10_000),
    }).catch(() => ({ status: 0 }));
    // The app was removed or notifications were turned off, so this address will never work again.
    if (status === 404 || status === 410) {
      await db.from('push_subscriptions').delete().eq('user_id', userId).eq('endpoint', endpoint);
    }
    return status;
  }));
  return { sent: results.filter((s) => s >= 200 && s < 300).length, failed: results.filter((s) => s < 200 || s >= 300) };
}

/** Sends what the database queued. Taking rows removes them, so nothing is sent twice. */
async function sendDue(): Promise<void> {
  const { data, error } = await db.from('push_queue').delete().gt('id', 0).select('user_id, title');
  if (error) throw new Error(error.message);
  const people = Map.groupBy(data as { user_id: string; title: string }[], (row) => row.user_id);
  await Promise.all([...people].map(([userId, rows]) =>
    send(userId, { title: 'Reminder', body: rows.map((row) => row.title).join('\n') })));
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers });
  try {
    const { action } = (await request.json()) as { action?: string };
    // Called by the database's timer. Anyone else calling it only sends what is already due.
    if (action === 'due') {
      await sendDue();
      return reply(200, {});
    }
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
    const { data } = await db.auth.getUser(token);
    if (!data.user) return reply(401, { error: 'Log in first' });
    if (action === 'key') return reply(200, { key: (await pushKeys()).public_key });
    if (action === 'test') {
      return reply(200, await send(data.user.id, { title: 'Daybook', body: 'Notifications are working on this device.' }));
    }
    return reply(400, { error: 'Unknown action' });
  } catch (error) {
    console.error(error);
    return reply(500, { error: 'Something went wrong' });
  }
});
