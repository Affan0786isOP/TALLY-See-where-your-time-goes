import type { BrowserContext, Page } from '@playwright/test';
import { expect, observeErrors, SEED, test } from '../e2e/fixtures';

const key = 'tally.data';
const today = '2026-12-19';
const now = new Date(today + 'T12:00:00+05:30');
const initialRow = {
  id: 'e145ee37-881d-4263-93f9-2af31ce54c87',
  createdAt: 1,
  studyDate: today,
  subject: 'Synthetic baseline',
  minutes: 1439,
  confidence: 4,
};
type Row = typeof initialRow;

const draft = (page: Page) => page.getByRole('dialog', { name: 'Add session' });
const saved = (page: Page, subject: string) =>
  page.getByRole('status').filter({ hasText: 'Session saved · ' + subject });
const refused = (page: Page) =>
  draft(page).getByRole('alert').filter({ hasText: /could not be saved|cannot exceed 1,440 minutes/i });

async function prepare(page: Page, subject: string) {
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  const form = draft(page);
  await form.getByLabel('Subject').fill(subject);
  await form.getByLabel('Minutes studied').fill('1');
  await form.getByRole('radio', { name: '3', exact: true }).check({ force: true });
  await expect(form.getByLabel('Study date')).toHaveValue(today);
  await expect(form.getByRole('button', { name: 'Save session' })).toBeEnabled();
}

// Both paths submit the application's actual form and validation handlers.
// Native requestSubmit avoids racing browser focus changes between tabs.
async function submit(page: Page) {
  await draft(page).getByRole('button', { name: 'Save session' }).evaluate((button: HTMLButtonElement) => {
    if (!button.form) throw new Error('The save control is not bound to a session form.');
    button.form.requestSubmit(button);
  });
}

async function outcome(page: Page, subject: string) {
  await expect.poll(async () => {
    const [ok, blocked] = await Promise.all([saved(page, subject).isVisible(), refused(page).isVisible()]);
    return ok !== blocked;
  }, { message: 'An actual save acknowledgement or an explicit refusal must be visible for ' + subject }).toBe(true);
  if (await saved(page, subject).isVisible()) {
    await expect(draft(page)).toBeHidden();
    return 'ack';
  }
  await expect(draft(page).getByLabel('Subject')).toHaveValue(subject);
  await expect(draft(page).getByLabel('Minutes studied')).toHaveValue('1');
  return 'refused';
}

async function snapshot(context: BrowserContext) {
  const observer = await context.newPage();
  try {
    // Public Home is read-only; a fresh page must not perform startup repair.
    await observer.goto('/#/home');
    return await observer.evaluate((storageKey) => {
      const raw = localStorage.getItem(storageKey);
      if (!raw) throw new Error('The seeded store disappeared.');
      return { data: JSON.parse(raw) as Omit<typeof SEED, 'sessions'> & { sessions: Row[] }, backup: localStorage.getItem('tally.recovery') };
    }, key);
  } finally {
    await observer.close();
  }
}

for (const capped of [false, true]) {
  for (const order of ['ordered', 'parallel'] as const) {
    test(`V3-01 ${capped ? 'near cap' : 'add/add'} through two actual forms (${order})`, async ({ page, context, problems }, testInfo) => {
      const seed = { ...SEED, sessions: capped ? [initialRow] : [] };
      await page.clock.setFixedTime(now);
      await page.addInitScript(({ storageKey, state }) => localStorage.setItem(storageKey, state),
        { storageKey: key, state: JSON.stringify(seed) });
      await page.goto('/#/dashboard');

      const peer = await context.newPage();
      await observeErrors(peer, problems);
      await peer.clock.setFixedTime(now);
      await peer.goto('/#/dashboard');

      const actors = [{ page, subject: 'Synthetic Alpha' }, { page: peer, subject: 'Synthetic Beta' }];
      if (testInfo.repeatEachIndex % 2) actors.reverse();
      for (const actor of actors) await prepare(actor.page, actor.subject);

      if (order === 'ordered') {
        await submit(actors[0]!.page);
        await expect(saved(actors[0]!.page, actors[0]!.subject)).toBeVisible();
        await submit(actors[1]!.page);
      } else {
        await Promise.all(actors.map((actor) => submit(actor.page)));
      }

      const outcomes = await Promise.all(actors.map(async (actor) => ({
        subject: actor.subject, outcome: await outcome(actor.page, actor.subject),
      })));
      const { data, backup } = await snapshot(context);
      const acknowledged = outcomes.filter(({ outcome }) => outcome === 'ack').map(({ subject }) => subject).sort();
      const durable = data.sessions.filter(({ id }) => id !== initialRow.id);
      const durableSubjects = durable.map(({ subject }) => subject).sort();
      const minutes = data.sessions.filter(({ studyDate }) => studyDate === today)
        .reduce((total, row) => total + row.minutes, 0);

      await testInfo.attach('synthetic-race-outcomes', {
        body: JSON.stringify({ outcomes, durableSubjects, minutes, backupPresent: backup !== null }),
        contentType: 'application/json',
      });
      const detail = JSON.stringify({ outcomes, durableSubjects, minutes });
      expect(durableSubjects, 'Every acknowledged write must be durable: ' + detail).toEqual(acknowledged);
      expect(acknowledged.length, 'At least one valid save must succeed: ' + detail).toBeGreaterThan(0);
      expect(new Set(data.sessions.map(({ id }) => id)).size).toBe(data.sessions.length);
      expect(durable.every((row) => row.minutes === 1 && row.studyDate === today && row.confidence === 3)).toBe(true);
      expect(data).toMatchObject({ goalMinutes: 600, theme: 'system', exams: [], timer: null });
      expect(backup).toBeNull();
      if (capped) {
        expect(acknowledged, 'The cap can acknowledge only one write: ' + detail).toHaveLength(1);
        expect(minutes).toBe(1440);
        expect(data.sessions.find(({ id }) => id === initialRow.id)).toEqual(initialRow);
      }
    });
  }
}
