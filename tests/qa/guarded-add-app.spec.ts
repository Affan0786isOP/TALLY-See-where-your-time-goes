import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { hasConflict, type Session } from '../../src/domain/session';
import type { ComponentProps } from 'react';
import type { App } from '../../src/app/App';

type GuardedAdd = NonNullable<ComponentProps<typeof App>['guardedAddSession']>;
type Outcome = Awaited<ReturnType<GuardedAdd>>;
type Request = { page: Page; intent: Readonly<Session>; resolve: (value: Outcome) => void };

const TODAY = '2026-12-16';
const NEAR_CAP = {
  id: 'da9a651f-c2a5-4fd7-8d94-a5dad6a762ec', createdAt: 1,
  studyDate: TODAY, subject: 'Fictional baseline', minutes: 1439, confidence: 4,
} satisfies Session;
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

let server: ViteDevServer;
let cache: string;
let origin: string;

test.beforeAll(async () => {
  cache = await mkdtemp(join(tmpdir(), 'tally-guarded-add-vite-'));
  server = await createServer({
    root: ROOT,
    cacheDir: cache,
    server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false, watch: null },
    clearScreen: false,
  });
  await server.listen();
  const address = server.httpServer?.address() as AddressInfo | null;
  if (!address?.port) throw new Error('QA server did not obtain a loopback port.');
  origin = `http://127.0.0.1:${address.port}`;
});

test.afterAll(async () => {
  await server?.close();
  if (cache) await rm(cache, { recursive: true, force: true });
});

const modal = (page: Page) => page.getByRole('dialog', { name: 'Add session' });

async function fill(page: Page, subject: string, topic: string) {
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  const form = modal(page);
  await form.getByLabel('Subject').fill(subject);
  await form.getByLabel('Topic (optional)').fill(topic);
  await form.getByLabel('Minutes studied').fill('01');
  await form.getByRole('radio', { name: '4', exact: true }).check({ force: true });
  await expect(form.getByLabel('Study date')).toHaveValue(TODAY);
}

async function nativeDoubleSubmit(page: Page) {
  await modal(page).getByRole('button', { name: 'Save session' }).evaluate((control: HTMLButtonElement) => {
    const form = control.form;
    if (!form) throw new Error('Save control is not bound to the real App form.');
    form.requestSubmit(control);
    // Same task: before React can paint a disabled/busy UI.
    form.requestSubmit(control);
  });
}

function localState(page: Page) {
  return page.evaluate(() => ({
    primary: localStorage.getItem('tally.data'),
    backup: localStorage.getItem('tally.recovery'),
    defaultWriteCalls: window.qaGuardedLocalWrites,
  }));
}

async function installFakeAuthority(context: BrowserContext) {
  let records: Session[] = [NEAR_CAP];
  const pending: Request[] = [];
  const trace: Array<{ subject: string; status: Outcome['status']; minutes: number }> = [];
  await context.exposeBinding('qaGuardedLoad', () => structuredClone(records));
  await context.exposeBinding('qaGuardedAdd', ({ page }, intent: Readonly<Session>) =>
    new Promise<Outcome>(resolve => { pending.push({ page, intent, resolve }); }));
  return {
    pending, trace, read: () => structuredClone(records),
    decide(request: Request) {
      const proposal = [...records, request.intent];
      if (hasConflict(proposal)) {
        trace.push({ subject: request.intent.subject, status: 'refused', minutes: request.intent.minutes });
        request.resolve({ status: 'refused' });
      } else {
        records = proposal;
        trace.push({ subject: request.intent.subject, status: 'committed', minutes: request.intent.minutes });
        request.resolve({ status: 'committed', sessions: structuredClone(records) });
      }
    },
  };
}

test('actual App forms: two near-cap intents, one fake confirmation, untouched localStorage', async ({ page, context }) => {
  const fake = await installFakeAuthority(context);
  const peer = await context.newPage();
  const destination = origin + '/tests/qa/guarded-add-fixture.html#/dashboard';
  await Promise.all([page.goto(destination), peer.goto(destination)]);
  await fill(page, 'First confirmed', 'First notes');
  await fill(peer, '  Second draft  ', '  Keep this exact topic  ');

  await Promise.all([nativeDoubleSubmit(page), nativeDoubleSubmit(peer)]);
  await expect.poll(() => fake.pending.length).toBe(2);
  expect(fake.pending.filter(request => request.page === page)).toHaveLength(1);
  expect(fake.pending.filter(request => request.page === peer)).toHaveLength(1);
  const winner = fake.pending.find(request => request.page === page);
  const loser = fake.pending.find(request => request.page === peer);
  if (!winner || !loser) throw new Error('Expected one real form request from each tab.');
  expect(winner.intent).toMatchObject({ subject: 'First confirmed', minutes: 1, studyDate: TODAY, confidence: 4 });
  expect(loser.intent).toMatchObject({ subject: 'Second draft', topic: 'Keep this exact topic', minutes: 1, studyDate: TODAY });
  await expect(page.getByText('Saving session…', { exact: true })).toBeVisible();
  await expect(peer.getByText('Saving session…', { exact: true })).toBeVisible();
  await expect(page.getByText(/Session saved ·/)).toHaveCount(0);
  await expect(peer.getByText(/Session saved ·/)).toHaveCount(0);

  fake.decide(winner);
  fake.decide(loser);
  await expect(modal(page)).toBeHidden();
  await expect(page.getByText('Session saved · First confirmed · 1 min', { exact: true })).toBeVisible();
  await expect(modal(peer).getByRole('alert')).toHaveText(/could not be saved/);
  await expect(modal(peer).getByLabel('Subject')).toHaveValue('  Second draft  ');
  await expect(modal(peer).getByLabel('Topic (optional)')).toHaveValue('  Keep this exact topic  ');
  await expect(modal(peer).getByLabel('Minutes studied')).toHaveValue('01');
  await expect(modal(peer).getByLabel('Study date')).toHaveValue(TODAY);
  await expect(modal(peer).getByRole('radio', { name: '4', exact: true })).toBeChecked();
  await expect(peer.getByText(/Session saved ·/)).toHaveCount(0);
  expect(fake.trace).toEqual([
    { subject: 'First confirmed', status: 'committed', minutes: 1 },
    { subject: 'Second draft', status: 'refused', minutes: 1 },
  ]);
  expect(fake.pending).toHaveLength(2);
  expect(fake.read()).toEqual([NEAR_CAP, winner.intent]);

  // Reopening reads the external fixture's in-memory state. This is not durable browser storage.
  const observer = await context.newPage();
  await observer.goto(origin + '/tests/qa/guarded-add-fixture.html#/history');
  await expect(observer.locator('.history-subject').getByText('First confirmed', { exact: true })).toBeVisible();
  await expect(observer.locator('.history-subject').getByText('Fictional baseline', { exact: true })).toBeVisible();
  await expect(observer.locator('.history-subject').getByText('Second draft', { exact: true })).toHaveCount(0);
  for (const tab of [page, peer, observer]) {
    expect(await localState(tab)).toEqual({ primary: null, backup: null, defaultWriteCalls: [] });
  }
});
