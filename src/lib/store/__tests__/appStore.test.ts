/** @jest-environment node */
import { migrate, type SqlDb } from '@/lib/db';
import { createTestDb, fixedClock } from '@/lib/db/testing/sqljsDb';

import { createAppStore } from '../appStore';

async function readyDb() {
  const db = await createTestDb();
  await migrate(db, fixedClock());
  return db;
}

describe('app store', () => {
  it('loads her data and becomes ready', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    expect(store.getState().status).toBe('idle');
    await store.getState().load();
    expect(store.getState().status).toBe('ready');
    expect(store.getState().settings?.lockEnabled).toBe(false);
  });

  it('keeps a setting after the app is closed and opened again', async () => {
    const db = await readyDb();
    const first = createAppStore({ openDb: async () => db, now: fixedClock() });
    await first.getState().load();
    await first.getState().setLanguage('en');
    await first.getState().setLockEnabled(true);

    // A new store on the same database is like opening the app again.
    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().profile?.language).toBe('en');
    expect(reopened.getState().settings?.lockEnabled).toBe(true);
  });

  it('shows a calm error when the database cannot open, and can try again', async () => {
    const db = await readyDb();
    let fail = true;
    const store = createAppStore({
      openDb: async () => {
        if (fail) throw new Error('disk problem');
        return db;
      },
    });
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'error', loadError: 'errors.loadFailed' });
    fail = false;
    await store.getState().load();
    expect(store.getState().status).toBe('ready');
  });

  it('keeps the old value and reports when a save fails', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    const broken: SqlDb = { ...db, run: async () => Promise.reject(new Error('full')) };
    const failing = createAppStore({ openDb: async () => broken, now: fixedClock() });
    failing.setState({ status: 'ready', profile: store.getState().profile, settings: store.getState().settings });
    await failing.getState().setLanguage('en');
    expect(failing.getState().saveError).toBe('errors.saveFailed');
    expect(failing.getState().profile?.language).toBeNull();
  });
});
