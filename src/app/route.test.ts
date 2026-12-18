import { describe, expect, it } from 'vitest';
import { hrefFor, parseHash } from './route';

describe('parseHash', () => {
  it.each([
    ['', 'dashboard'],
    ['#', 'dashboard'],
    ['#/', 'dashboard'],
    ['#/dashboard', 'dashboard'],
    ['#/history', 'history'],
  ])('resolves %j to %s', (hash, route) => {
    expect(parseHash(hash)).toBe(route);
  });

  it.each(['#/nope', '#/History', '#/history/', '#/history?x=1', '#history/extra'])(
    'resolves unknown hash %j to dashboard',
    (hash) => {
      expect(parseHash(hash)).toBe('dashboard');
    },
  );

  it('resolves study tools now that exams ship (NAV-07)', () => {
    expect(parseHash('#/study-tools')).toBe('study-tools');
  });

  it('falls back to dashboard when the caller does not list study tools (NAV-05)', () => {
    expect(parseHash('#/study-tools', ['dashboard', 'history'])).toBe('dashboard');
  });
});

describe('hrefFor', () => {
  it('builds the canonical hash for a route', () => {
    expect(hrefFor('history')).toBe('#/history');
  });
});
