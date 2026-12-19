import { describe, expect, it } from 'vitest';
import { AVAILABLE_ROUTES, hrefFor, parseHash, readRoute } from './route';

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

it('keeps Focus unavailable unless an explicit route allowlist includes it', () => {
  expect(AVAILABLE_ROUTES).toEqual(['dashboard', 'history', 'study-tools']);
  expect(readRoute('#/focus')).toBe('dashboard');
  const fixtureRoutes = [...AVAILABLE_ROUTES, 'focus'] as const;
  expect(readRoute('#/focus', fixtureRoutes)).toBe('focus');
  expect(readRoute('#/home', fixtureRoutes)).toBe('home');
  expect(readRoute('#/about', fixtureRoutes)).toBe('about');
});

describe('hrefFor', () => {
  it('builds the canonical hash for a route', () => {
    expect(hrefFor('history')).toBe('#/history');
  });
});
