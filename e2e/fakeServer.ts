import type { BrowserContext, Route } from '@playwright/test';

export const USER = { id: '11111111-1111-4111-8111-111111111111', email: 'you@example.com' };
export const PASSWORD = 'correct horse';

type Row = { id: string; updated_at: number; rev: number; [key: string]: unknown };

const session = () => ({
  access_token: 'token', refresh_token: 'refresh', token_type: 'bearer', expires_in: 3600,
  user: { ...USER, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2027-01-01T00:00:00Z' },
});

/** Stands in for Supabase, with the same rules as supabase/schema.sql. Can serve several devices. */
export class FakeServer {
  tables = new Map<string, Map<string, Row>>();
  rev = 0;
  /** False makes every request fail, as if the connection dropped. */
  up = true;
  sessionRevoked = false;
  /** Devices with notifications on. */
  devices: Record<string, string>[] = [];
  /** What registering does: open the account, ask for confirmation, or refuse. */
  signUp: 'open' | 'confirm' | 'closed' = 'open';

  rows = (table: string) => [...(this.tables.get(table)?.values() ?? [])];

  async attach(context: BrowserContext, loggedIn = true) {
    await context.route('http://supabase.test/**', (route) => this.answer(route));
    if (!loggedIn) return;
    await context.addInitScript(
      ({ user, auth }) => {
        if (localStorage.getItem('test:started')) return; // leave a later log out alone
        localStorage.setItem('test:started', '1');
        localStorage.setItem('daybook:user', JSON.stringify(user));
        localStorage.setItem('daybook:auth', JSON.stringify(auth));
      },
      { user: USER, auth: { ...session(), expires_at: 4_000_000_000 } },
    );
  }

  private async answer(route: Route) {
    if (!this.up) return route.abort('connectionfailed');
    const request = route.request();
    const url = new URL(request.url());
    const reply = (status: number, body?: unknown) =>
      route.fulfill({
        status,
        headers: {
          'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*',
          'content-type': 'application/json',
        },
        body: body === undefined ? '' : JSON.stringify(body),
      });
    if (request.method() === 'OPTIONS') return reply(200);

    if (url.pathname === '/auth/v1/token') {
      const wrong = url.searchParams.get('grant_type') === 'password'
        ? (request.postDataJSON() as { password: string }).password !== PASSWORD
        : this.sessionRevoked;
      return wrong ? reply(400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'no' }) : reply(200, session());
    }
    if (url.pathname === '/auth/v1/signup') {
      if (this.signUp === 'closed') return reply(422, { code: 'signup_disabled', error_code: 'signup_disabled', msg: 'no' });
      return reply(200, this.signUp === 'open' ? session() : session().user);
    }
    if (url.pathname.startsWith('/auth/')) return reply(204);

    if (url.pathname === '/functions/v1/push') {
      const { action } = request.postDataJSON() as { action: string };
      return action === 'key' ? reply(200, { key: 'BAAA' }) : reply(200, { sent: this.devices.length, failed: [] });
    }
    if (url.pathname === '/rest/v1/push_subscriptions') {
      this.devices = request.method() === 'DELETE' ? [] : [request.postDataJSON() as Record<string, string>];
      return reply(request.method() === 'DELETE' ? 204 : 201);
    }

    const name = url.pathname.replace('/rest/v1/', '');
    const table = this.tables.get(name) ?? new Map<string, Row>();
    this.tables.set(name, table);
    if (request.method() === 'GET') {
      const after = Number(url.searchParams.get('rev')!.replace('gt.', ''));
      return reply(200, this.rows(name).filter((r) => r.rev > after).sort((a, b) => a.rev - b.rev));
    }
    for (const row of request.postDataJSON() as Row[]) {
      const old = table.get(row.id);
      if (!old || row.updated_at > old.updated_at) table.set(row.id, { ...row, user_id: USER.id, rev: ++this.rev });
    }
    return reply(201);
  }
}
