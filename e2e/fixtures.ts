import { test as base } from '@playwright/test';
import { FakeServer } from './fakeServer';

export { expect, type Page } from '@playwright/test';

/** Starts each test logged in, unless it uses `test.use({ loggedIn: false })`. */
export const test = base.extend<{ loggedIn: boolean; server: FakeServer }>({
  loggedIn: [true, { option: true }],
  server: [
    async ({ context, loggedIn }, use) => {
      const server = new FakeServer();
      await server.attach(context, loggedIn);
      await use(server);
    },
    { auto: true },
  ],
});
