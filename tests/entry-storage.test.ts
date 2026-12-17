import { expect, it } from 'vitest';
import { createLocalStorage } from '../src/storage/local';
import { entryCases } from './fixtures/entry';

// The History and chart rendering checks belong to their respective stages.
it('SEC-01/02/04 preserves literal entry text across a fresh storage adapter', () => {
  function literal(id: string) {
    const row = entryCases.find(item => item.id === id);
    if (!row) throw new Error('Missing fixture ' + id);
    return row.setup.replace(/^(Subject|Topic) /, '').replaceAll('`', '');
  }
  const session = {
    id: '30d61822-d199-495c-a48f-6857ba3c88ac',
    createdAt: 1797465600000, studyDate: '2026-12-16', minutes: 45, confidence: 3,
    subject: literal('SEC-01'), topic: literal('SEC-02'),
  };
  const storage = createLocalStorage();
  expect(storage.save({ ...storage.load(), sessions: [session] })).toBe(true);
  const reopened = createLocalStorage().load();
  expect(reopened.sessions).toEqual([session]);
  expect(reopened.notice).toBeNull();
});
