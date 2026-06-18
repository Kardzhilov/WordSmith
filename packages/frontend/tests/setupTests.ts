// Vitest setup: load DOM matchers, install fake-indexeddb, and start the MSW
// server used by service/component tests. See plan rev 2 Slice 0 step 4.
import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { setupServer } from 'msw/node';

// Empty by default — individual tests register handlers with `server.use(...)`.
export const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
