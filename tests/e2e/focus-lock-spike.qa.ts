import { expect, test, type Page } from '@playwright/test';

const COUNTER = 'tally.s0.synthetic-counter';
const LOCK = 'tally.s0.synthetic-lock';
const WRITES = 500;
const REPEATS = 20;

test.describe('S0: same-origin storage under an exclusive Web Lock', () => {
  for (let trial = 1; trial <= REPEATS; trial++) {
    test(`two tabs preserve 1,000 increments (trial ${trial})`, async ({ context, page, browser }) => {
      const peer = await context.newPage();
      const participants = new Set<Page>();
      let release!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      await context.exposeBinding('arriveAtTallySpike', async ({ page: participant }) => {
        participants.add(participant);
        if (participants.has(page) && participants.has(peer)) release();
        await gate;
      });
      await Promise.all([page.goto('/#/home'), peer.goto('/#/home')]);
      expect(await Promise.all([page, peer].map((tab) => tab.evaluate(
        () => typeof navigator.locks?.request === 'function',
      ))), `Web Locks unavailable in ${browser.version()}; this is not a coordination pass.`)
        .toEqual([true, true]);
      await page.evaluate((key) => localStorage.setItem(key, '0'), COUNTER);

      const traces = await Promise.all([page, peer].map((tab) => tab.evaluate(
        async ({ counter, lock, writes }) => {
          const arrive = (window as typeof window & { arriveAtTallySpike: () => Promise<void> })
            .arriveAtTallySpike;
          await arrive();
          const trace: number[] = [];
          for (let i = 0; i < writes; i++) {
            trace.push(await navigator.locks.request(lock, { mode: 'exclusive' }, () => {
              const raw = localStorage.getItem(counter);
              if (raw === null || !/^\d+$/.test(raw)) throw new Error('Missing or invalid synthetic counter');
              const after = Number(raw) + 1;
              localStorage.setItem(counter, String(after));
              return after;
            }));
          }
          return trace;
        },
        { counter: COUNTER, lock: LOCK, writes: WRITES },
      )));
      expect(participants.size).toBe(2);
      expect(traces.map((trace) => trace.length)).toEqual([WRITES, WRITES]);
      await Promise.all([page.reload(), peer.reload()]);
      const persisted = await Promise.all([page, peer].map((tab) => tab.evaluate(
        (key) => localStorage.getItem(key), COUNTER,
      )));
      const counts = new Map<number, number>();
      for (const value of traces.flat()) counts.set(value, (counts.get(value) ?? 0) + 1);
      const expected = Array.from({ length: WRITES * 2 }, (_, i) => i + 1);
      const duplicateCount = WRITES * 2 - counts.size;
      const missingCount = expected.filter((value) => !counts.has(value)).length;
      const firstDuplicate = [...counts].find(([, count]) => count > 1)?.[0] ?? null;
      expect({ duplicateCount, missingCount, persisted }, `${browser.version()} trial ${trial}; first duplicate: ${firstDuplicate}`)
        .toEqual({ duplicateCount: 0, missingCount: 0, persisted: [String(WRITES * 2), String(WRITES * 2)] });
    });
  }
});
