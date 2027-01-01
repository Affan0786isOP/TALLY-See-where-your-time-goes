import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import type { ProfileState } from '../../src/storage/profileModel';
import { followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function savedProfile(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<ProfileState>((resolve, reject) => {
        const read = db.transaction('candidate').objectStore('candidate').get('current');
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
    } finally {
      db.close();
    }
  });
}

// Hold the native candidate store transaction without writing a record until
// both real app commands have requested their transactions. This avoids
// foreground-pointer contention between two tabs, not the actual IDB race.
async function holdCandidateStore(context: BrowserContext) {
  const gate = await context.newPage();
  try {
    await gate.goto('/robots.txt');
    await gate.evaluate(() => new Promise<void>((ready, fail) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onerror = () => fail(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('candidate', 'readwrite');
        let release = false;
        const done = new Promise<void>((ok, bad) => {
          tx.oncomplete = () => { db.close(); ok(); };
          tx.onabort = () => { db.close(); bad(tx.error); };
        });
        Object.assign(window, { releaseRace: () => { release = true; return done; } });
        const next = () => {
          const req = tx.objectStore('candidate').count();
          req.onsuccess = () => { ready(); if (!release) next(); };
          req.onerror = () => fail(req.error);
        };
        next();
      };
    }));
    return gate;
  } catch (error) {
    await gate.close();
    throw error;
  }
}

async function submitRaceCommand(page: Page, name: string) {
  await button(page, name).evaluate(el => new Promise<void>((resolve, reject) => {
    const original = IDBDatabase.prototype.transaction;
    const timer = setTimeout(() => {
      IDBDatabase.prototype.transaction = original;
      reject(new Error('No candidate write transaction attempted'));
    }, 2000);
    IDBDatabase.prototype.transaction = function(storeNames, mode, options) {
      const tx = original.call(this, storeNames, mode, options);
      if (this.name === 'tally.profile.v2' && mode === 'readwrite' && tx.objectStoreNames.contains('candidate')) {
        clearTimeout(timer);
        IDBDatabase.prototype.transaction = original;
        resolve();
      }
      return tx;
    };
    (el as HTMLButtonElement).click();
  }));
}

test('FT-15 pause and finish from the same running revision save exactly one change', async ({
  playwright, browserName, baseURL,
}, testInfo) => {
  test.slow();
  const directory = await mkdtemp(join(tmpdir(), 'tally-focus-race-'));
  const { viewport, hasTouch, isMobile, timezoneId, reducedMotion, launchOptions } = testInfo.project.use;
  const launch = () => playwright[browserName].launchPersistentContext(directory, {
    ...launchOptions, baseURL, viewport, hasTouch, isMobile, timezoneId, reducedMotion,
  });
  const focusTime = new Date('2026-12-16T09:00:00+05:30');
  const raceTime = new Date(focusTime.getTime() + 95_000);
  let context: BrowserContext | undefined;

  try {
    context = await launch();
    const first = context.pages()[0] ?? await context.newPage();
    await first.clock.setFixedTime(focusTime);
    const original = await selectSample(first);
    await followTab(first, 'Focus');
    await button(first, 'Start').click();
    await expect(button(first, 'Pause')).toBeEnabled();
    const before = await savedProfile(first);
    expect(before.focus.run).not.toBeNull();
    expect(before.focus.pending).toHaveLength(0);

    // Both tabs load the same running revision after enough time for an eligible review.
    await first.clock.setFixedTime(raceTime);
    await first.reload();
    const second = await context.newPage();
    await second.clock.setFixedTime(raceTime);
    await second.goto('/#/focus');
    await expect(button(first, 'Pause')).toBeEnabled();
    await expect(button(second, 'Finish')).toBeEnabled();

    const gate = await holdCandidateStore(context);
    try {
      await Promise.all([submitRaceCommand(first, 'Pause'), submitRaceCommand(second, 'Finish')]);
    } finally {
      try { await gate.evaluate(() => (Reflect.get(window, 'releaseRace') as () => Promise<void>)()); }
      finally { await gate.close(); }
    }

    const pauseWon = button(first, 'Resume');
    const finishWon = button(second, 'Review');
    await expect.poll(async () => {
      const results = await Promise.all([pauseWon.isVisible(), finishWon.isVisible()]);
      return results.filter(Boolean).length;
    }).toBe(1);
    const paused = await pauseWon.isVisible();
    const loser = paused ? second : first;
    await expect(loser.getByRole('status').filter({ hasText: 'Change unconfirmed.' })).toBeVisible();
    const after = await savedProfile(first);
    expect(after.stamp).toEqual({ ...before.stamp, revision: before.stamp.revision + 1 });
    expect(after.receipts.at(-1)).toMatchObject({
      effect: 'advance-focus', before: before.stamp, after: after.stamp,
    });
    expect(after.data.sessions).toEqual(before.data.sessions);
    expect(after.credits ?? []).toHaveLength(0);
    if (paused) {
      expect(after.focus.run).toMatchObject({
        id: before.focus.run?.id, phase: { resumedAt: null },
      });
      expect(after.focus.run?.phase.accumulatedMs).toBeGreaterThanOrEqual(95_000);
      expect(after.focus.pending).toHaveLength(0);
    } else {
      expect(after.focus.run).toBeNull();
      expect(after.focus.pending).toHaveLength(1);
      expect(after.focus.pending[0]?.review.runId).toBe(before.focus.run?.id);
    }

    // The tab that lost the race recovers the winning state and does not replay its action.
    await loser.reload();
    await expect(button(loser, paused ? 'Resume' : 'Review')).toBeEnabled();
    expect(await savedProfile(loser)).toEqual(after);

    await context.close();
    context = undefined;
    context = await launch();
    const recovered = context.pages()[0] ?? await context.newPage();
    await recovered.clock.setFixedTime(raceTime);
    await recovered.goto('/#/focus');
    if (paused) {
      await expect(button(recovered, 'Resume')).toBeEnabled();
      await expect(button(recovered, 'Review')).toHaveCount(0);
    } else {
      await expect(button(recovered, 'Pending reviews (1)')).toBeVisible();
      await button(recovered, 'Review').click();
      const rounds = after.focus.pending[0]!.review.rounds;
      expect(rounds).toHaveLength(1);
      expect(rounds[0]!.activeMs).toBeGreaterThanOrEqual(95_000);
      const seconds = Math.floor(rounds[0]!.activeMs / 1000);
      await expect(recovered.getByText(`Included measured time: ${seconds} sec (2 min proposed)`)).toBeVisible();
      await expect(button(recovered, 'Save to History')).toHaveCount(0);
    }
    expect(await savedProfile(recovered)).toEqual(after);
    await followTab(recovered, 'History');
    await expect(recovered.getByRole('main').getByRole('listitem')).toHaveCount(3);
    expect(await recovered.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
  } finally {
    try {
      await context?.close();
    } finally {
      await rm(directory, { recursive: true, force: true, maxRetries: 3 });
    }
  }
});
